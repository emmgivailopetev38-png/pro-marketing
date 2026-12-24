/**
 * Онлайн отказът на потребителя от сключен договор (чл. 52а ЗЗП, в сила от 24.09.2026).
 * Две стъпки на страницата: „Откажете се от договора тук“ → „Потвърждавам отказа“. Второто вика
 * otkazhiPotrebitel: записът е веднага, потвърждението на имейл също. Причина не се иска.
 */
import "server-only";
import { nadLimit } from "@/lib/afiliat/limiti";
import { sendEmail } from "@/lib/email/resend";
import { createServiceClient } from "@/lib/supabase/service";
import type { TeamActor } from "@/lib/team/session";
import { dogovorPoId, dogovorPoToken, nomerNa, sabitia, sabitie, targovecZaKlienta, zapishiVKartona } from "./baza";
import { dataBg, denSofia, plusDni } from "./dati-rules";
import { pismoOtkaz, pismoZayavenOtkaz } from "./imeili";
import { FIRMA } from "./firma";
import { izvestiOtkazPotrebitel, izvestiReshenOtkaz, izvestiZayavenOtkaz } from "./izvestia";
import { sashtotoIme } from "./kachestvo-rules";
import { otkazPotrebitelSchema } from "./schema";
import { type Otkade, type Rez, logGreshka, ne } from "./sreda";
import { mozheOtkazHarti, posledenDenZaOtkaz } from "./status-rules";
import { STOINOSTI } from "./stoinosti";
import type { DogovorRed } from "./tipove";

/** Надписите са от закона, не се преразказват. */
export const BUTON_OTKAZ = { otvori: "Откажете се от договора тук", potvardi: "Потвърждавам отказа" } as const;

const PO_KASNO = "Отказът не се записа. Опитайте отново след минута или ни пишете на имейла от договора.";

export interface OtkazRezultat {
  /** ISO, моментът на записа */
  otkaz_at: string;
  /** тръгнало ли е потвърждението; ако не е, системата опитва пак */
  potvarden: boolean;
  /** изявлението е получено, но човек трябва да го свери: договорът още не е прекратен */
  chaka: boolean;
}

export async function otkazhiPotrebitel(vhod: unknown, a: Otkade): Promise<Rez<OtkazRezultat>> {
  const v = otkazPotrebitelSchema.safeParse(vhod);
  if (!v.success) {
    const poleta: Record<string, string> = {};
    for (const i of v.error.issues) poleta[String(i.path[0] ?? "")] ??= i.path[0] === "imeil" ? "Впишете верен имейл" : i.message;
    return ne("Попълнете отбелязаните полета.", poleta);
  }
  if (nadLimit(`dogovor-otkaz-p:${a.ip ?? "?"}`, 30, 10 * 60_000)) return ne("Твърде много опити. Опитайте отново след 10 минути.");
  try {
    const d = await dogovorPoToken(v.data.token);
    // без дата = подписан на хартия, която още не сме отбелязали: изявлението се приема, срокът го гледа човек
    if (!d || (!d.podpisan_at && d.status !== "otkaz_potrebitel" && !mozheOtkazHarti(d))) return ne("Няма сключен договор на този адрес.");
    const savpada = sashtotoIme(v.data.ime, d.klient_ime);
    const { data, error } = await createServiceClient().rpc("dogovor_otkaz_potrebitel", {
      p_dogovor: d.id,
      p_posleden_den: d.podpisan_at ? posledenDenZaOtkaz(d.podpisan_at) : null,
      p_savpada: savpada,
      p_ime: v.data.ime,
      p_imeil: v.data.imeil,
      p_ip: a.ip,
      p_ua: a.ua,
    });
    if (error) {
      logGreshka("отказ на потребител", d.id, error.message);
      return ne(PO_KASNO);
    }
    if (data === "kasno") return ne("Срокът за отказ без причина е изтекъл. Договорът може да се прекрати по реда, описан в него.");
    if (data !== "ok" && data !== "veche" && data !== "zayaven") return ne("Този договор не може да се откаже онлайн.");
    // второто натискане не е грешка: показва същото и праща потвърждението, ако не е тръгнало
    const potvarden = await dovarshiOtkaz(d.id);
    const nov = await dogovorPoId(d.id);
    const otkaz_at = nov?.otkaz_potrebitel_at ?? nov?.otkaz_zayaven_at;
    if (!nov || !otkaz_at) return ne(PO_KASNO);
    const vrashtane_do = dataBg(plusDni(denSofia(otkaz_at), STOINOSTI.vrashtane_dni));
    if (data === "ok") {
      await zapishiVKartona(nov, { vid: "dogovor_otkaz_potrebitel", title: `Отказ от договор № ${nomerNa(nov)} в 14-дневния срок`, koi: "sistema" });
      await izvestiOtkazPotrebitel(nov, { ime: v.data.ime, potvarden, vrashtane_do, na_hartia: nov.podpisal_ime === null });
    }
    if (data === "zayaven") {
      const zashto = !savpada
        ? `Вписаното име не съвпада с „${d.klient_ime}“ от договора.`
        : d.podpisan_at
          ? "По датата, вписана от търговеца, срокът е минал, а ти още не си я потвърдил от скана."
          : "Договорът още се води неподписан: клиентът казва, че го е подписал на хартия. Намери хартията и провери датата.";
      await izvestiZayavenOtkaz(nov, { ime: v.data.ime, imeil: v.data.imeil, zashto, potvarden, vrashtane_do });
    }
    return { ok: true, otkaz_at, potvarden, chaka: !nov.otkaz_potrebitel_at };
  } catch (e) {
    logGreshka("отказ на потребител", null, e);
    return ne(PO_KASNO);
  }
}

/** Решението на собственика по заявен отказ, или връщането на погрешно записан. */
export async function reshiOtkaz(actor: TeamActor, id: string, priema: boolean): Promise<Rez> {
  if (actor.kind !== "owner") return ne("Отказите ги решава само Ивайло.");
  const { data, error } = await createServiceClient().rpc("dogovor_otkaz_reshi", { p_dogovor: id, p_priema: priema, p_koi: actor.name });
  if (error) {
    logGreshka("решение по отказ", id, error.message);
    return ne("Не се записа. Опитай пак след минута.");
  }
  if (data !== "ok") return ne("Няма отказ, който чака решение. Презареди страницата.");
  const d = await dogovorPoId(id).catch(() => null);
  if (d) {
    await zapishiVKartona(d, { vid: priema ? "dogovor_otkaz_potrebitel" : "dogovor_otkaz_varnat", title: priema ? `Отказ от договор № ${nomerNa(d)}, приет от Ивайло` : `Отказът от договор № ${nomerNa(d)} е върнат, договорът важи`, koi: actor.name });
    await izvestiReshenOtkaz(d, priema);
  }
  if (priema) await dovarshiOtkaz(id);
  return { ok: true };
}

/**
 * Праща потвърждението, ако още не е пратено. true = тръгнало е до имейла от договора (сега или преди). Не хвърля.
 * Записан отказ: до имейла от договора и до посочения; двата са независими, грешка в единия не спира другия.
 * Само заявен: единствено до имейла от договора, защото линкът може да е у друг човек.
 */
export async function dovarshiOtkaz(id: string): Promise<boolean> {
  try {
    const d: DogovorRed | null = await dogovorPoId(id);
    const at = d?.otkaz_potrebitel_at ?? d?.otkaz_zayaven_at;
    if (!d || !at) return false;
    if (d.otkaz_potvarden_at) return true;
    const zapisan = !!d.otkaz_potrebitel_at;
    const zaglavie = d.tekst_gotov?.zaglavie ?? "";
    const vrazka = await targovecZaKlienta(d.owner_id);
    const p = zapisan
      ? pismoOtkaz({ nomer: nomerNa(d), ime: d.otkaz_potrebitel_ime ?? "", zaglavie, podpisan_at: d.podpisan_at, otkaz_at: at, vrazka })
      : pismoZayavenOtkaz({ nomer: nomerNa(d), ime: d.otkaz_zayaven_ime ?? "", zaglavie, zayaven_at: at, vrazka });
    const prati = async (to: string, koy: string): Promise<boolean> => {
      const r = await sendEmail({ to, ...p, ...(FIRMA.imeil ? { replyTo: FIRMA.imeil } : {}), tags: [{ name: "potok", value: "dogovor-otkaz" }], idempotencyKey: `dogovor-otkaz:${id}:${zapisan ? "zapisan" : "zayaven"}:${koy}:${Date.parse(at)}` });
      if (r.error) logGreshka(`потвърждение за отказ, ${koy}`, id, r.error);
      return !r.error;
    };
    const dal = zapisan ? (await sabitia(id).catch(() => [])).filter((x) => x.vid === "otkaz_potrebitel").at(-1)?.danni.imeil : null;
    const doDogovora = await prati(d.klient_imeil, "dogovor");
    const drug = typeof dal === "string" && dal !== d.klient_imeil;
    const doPosochen = drug && (await prati(dal, "posochen"));
    if (!doDogovora) return false;
    const { data, error } = await createServiceClient().from("dogovori").update({ otkaz_potvarden_at: new Date().toISOString() }).eq("id", id).is("otkaz_potvarden_at", null).select("id").maybeSingle();
    if (error) logGreshka("потвърждение за отказ", id, error.message);
    if (data) await sabitie({ dogovor_id: id, vid: "otkaz_potvarden", koi: "sistema", danni: { adresi: doPosochen ? 2 : 1, samo_poluchavane: !zapisan, ...(drug && !doPosochen ? { ne_trugna_do_posocheniya: true } : {}) } });
    return true;
  } catch (e) {
    logGreshka("потвърждение за отказ", id, e);
    return false;
  }
}

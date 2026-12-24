/**
 * Подписът на клиента (24.12.2026): код по имейл → подпис в една транзакция → копията.
 * Подписът е окончателен, щом базата каже „ok“. Всичко след него (dovarshi) се повтаря, докато стане.
 */
import "server-only";
import { nadLimit } from "@/lib/afiliat/limiti";
import { upsertDocument } from "@/lib/crm/repository";
import { type SendAttachment, sendEmail } from "@/lib/email/resend";
import { createServiceClient } from "@/lib/supabase/service";
import { dogovorPoId, dogovorPoToken, nomerNa, sabitia, sabitie, samoHarti, statusNa, targovecZaKlienta, zapishiVKartona } from "./baza";
import { sha256Tekst } from "./hesh";
import { pismoKod, pismoKopie } from "./imeili";
import { izvestiBezPdf, izvestiOtkazan, izvestiPodpisan, izvestiSpryan, pratiKopieNie } from "./izvestia";
import { KOD_VALIDEN_MIN, heshNaKod, klyuchZaKod, novKod, skritImeil } from "./kod-rules";
import { obrazec } from "./obrazci";
import { dovarshiOtkaz } from "./otkaz";
import { type Kachestvo, type KachestvoVhod, proveriPodpisvasht } from "./kachestvo-rules";
import { pdfIme, podpisanPdf, shaBuf } from "./pdf";
import { kodSchema, nePodpisvamSchema, podpisSchema } from "./schema";
import { kanonichenTekst, lipsvashtiSaglasia } from "./sglobi-rules";
import { FIRMA } from "./firma";
import { denSofia } from "./dati-rules";
import { signali } from "./signali";
import { type Otkade, type Rez, dogovorAdres, logGreshka, ne } from "./sreda";
import { mozheDa, posledenDenZaOtkaz } from "./status-rules";
import type { DogovorRed, PrietoSaglasie } from "./tipove";

/** Надписите на бутона. За потребителя е по чл. 49, ал. 2 ЗЗП: друг текст прави договора необвързващ. */
export const BUTON_PODPIS = { potrebitel: "Подписвам – поръчка със задължение за плащане", firma: "Подписвам договора" } as const;

const OBADETE = `се обадете на човека, който Ви изпрати договора, или на ${FIRMA.telefon}`;
const S_GLAVNA = `Обадете се на човека, който Ви изпрати договора, или на ${FIRMA.telefon}`;
const NA_HARTIA = `Този договор се подписва на хартия от всички управители. ${S_GLAVNA}.`;
const STARA = "Страницата е остаряла. Презаредете я и прочетете договора отново.";
const NE_CHAKA = "Договорът вече не чака подпис.";
const IZTEKAL = `Срокът за подписване е изтекъл. За нов линк ${OBADETE}.`;
const NEVALIDEN = `Договорът вече не може да се подпише от тази страница. ${S_GLAVNA} и ще получите актуалния.`;
const SPRYAN = `Кодът е въведен грешно твърде много пъти и подписването е спряно. ${S_GLAVNA} и ще го отворим отново.`;
const PO_KASNO = "Нещо се обърка при нас. Опитайте отново след минута.";
const MNOGO = "Твърде много опити. Опитайте отново след 10 минути.";

/** В паметта на инстанцията, само допълнение: истинският лимит е в базата. */
const mnogo = (vid: string, ip: string | null) => nadLimit(`dogovor-${vid}:${ip ?? "?"}`, 30, 10 * 60_000);

async function chakashtPodpis(token: string, sha: string): Promise<Rez<{ d: DogovorRed }>> {
  let d: DogovorRed | null;
  try {
    d = await dogovorPoToken(token);
  } catch (e) {
    logGreshka("четене", null, e);
    return ne(PO_KASNO);
  }
  if (!d || d.status === "chernova") return ne(NE_CHAKA);
  const status = statusNa(d);
  if (status === "iztekal") return ne(IZTEKAL);
  if (!mozheDa(status, "podpishi")) return ne(status === "podpisan" || status === "podpisan_harti" ? "Договорът вече е подписан." : NE_CHAKA);
  if (d.tekst_sha256 !== sha) return ne(STARA);
  try {
    if (await samoHarti(d)) return ne(NA_HARTIA);
  } catch (e) {
    logGreshka("начин на представляване", d.id, e);
    return ne(PO_KASNO);
  }
  return { ok: true, d };
}

/** Грешките от схемата по поле; без поле значи остаряла страница. */
function otShemata(issues: readonly { path: PropertyKey[]; message: string }[]): ReturnType<typeof ne> {
  const poleta: Record<string, string> = {};
  for (const i of issues) poleta[String(i.path[0] ?? "")] ??= i.message;
  return poleta.token || poleta.tekst_sha256 || poleta[""] ? ne(STARA) : ne("Попълнете отбелязаните полета.", poleta);
}

/** Кой подписва и какво е отметнал. Еднаква проверка при кода и при подписа; текстът е от замразения договор. */
function izyavlenie(
  d: DogovorRed,
  v: { ime: string; dlazhnost: string; saglasia: Record<string, boolean>; kachestvo?: KachestvoVhod | null },
): Rez<{ kachestvo: Kachestvo; saglasia: PrietoSaglasie[] }> {
  const g = d.tekst_gotov!;
  if (kanonichenTekst(g) !== d.tekst_kanonichen || sha256Tekst(d.tekst_kanonichen) !== d.tekst_sha256) {
    logGreshka("подпис", d.id, "текстът не съвпада с отпечатъка");
    return ne(`Договорът не може да се подпише. ${S_GLAVNA}.`);
  }
  const p = proveriPodpisvasht({ klient_vid: d.klient_vid, klient_ime: d.klient_ime, predstavlyavasht: String(d.danni.poleta.klient_predstavlyavasht ?? ""), dnes: denSofia() }, v);
  if (!p.ok) return ne("Проверете отбелязаните полета.", p.poleta);
  const lipsvat = lipsvashtiSaglasia(g.saglasia, v.saglasia);
  if (lipsvat.length) return ne("Без задължителните отметки договорът не може да се подпише.", Object.fromEntries(lipsvat.map((x) => [x.klyuch, "Задължително"])));
  return { ok: true, kachestvo: p.kachestvo, saglasia: g.saglasia.map((x) => ({ klyuch: x.klyuch, tekst: x.tekst, prieto: v.saglasia[x.klyuch] === true })) };
}

/**
 * „Прати ми код“. Първо се записва съгласието по чл. 13, ал. 4 ЗЕДЕУУ, после тръгва кодът. Той отива само на имейла от договора; друг адрес не се приема.
 */
export async function poiskaiKod(vhod: unknown, a: Otkade): Promise<Rez<{ imeil: string; minuti: number }>> {
  const v = kodSchema.safeParse(vhod);
  if (!v.success) return otShemata(v.error.issues);
  if (mnogo("kod", a.ip)) return ne(MNOGO);
  const r = await chakashtPodpis(v.data.token, v.data.tekst_sha256);
  if (!r.ok) return r;
  const { d } = r;
  const i = izyavlenie(d, v.data);
  if (!i.ok) return i;
  const klyuch = klyuchZaKod();
  if (!klyuch) {
    logGreshka("код", d.id, "няма ключ за кода (DOGOVOR_KOD_SECRET)");
    return ne(PO_KASNO);
  }
  const kod = novKod();
  const { data, error } = await createServiceClient().rpc("dogovor_nov_kod", {
    p_dogovor: d.id,
    p_kod_hash: heshNaKod({ klyuch, dogovorId: d.id, tekstSha256: d.tekst_sha256!, kod }),
    p_tekst_sha256: d.tekst_sha256,
    p_saglasie: { ime: v.data.ime, dlazhnost: v.data.dlazhnost, kachestvo: i.kachestvo, saglasia: i.saglasia },
    p_ip: a.ip,
    p_ua: a.ua,
  });
  if (error) {
    logGreshka("код", d.id, error.message);
    return ne(PO_KASNO);
  }
  if (data === "izchakai") return ne("Току-що Ви изпратихме код. Нов можете да поискате след една минута.");
  if (data === "limit") return ne(`Поискани са твърде много кодове. Опитайте отново по-късно или ${OBADETE}.`);
  if (data === "spryan") return ne(SPRYAN);
  if (data !== "ok") return ne(NEVALIDEN);
  const e = await sendEmail({ to: d.klient_imeil, ...pismoKod({ nomer: nomerNa(d), kod, tekst_sha256: d.tekst_sha256!, vrazka: await targovecZaKlienta(d.owner_id) }), tags: [{ name: "potok", value: "dogovor-kod" }] });
  if (e.error) {
    logGreshka("писмо с код", d.id, e.error);
    await sabitie({ dogovor_id: d.id, vid: "kod_ne_trugna", koi: "sistema" });
    return ne(`Кодът не можа да се изпрати. Опитайте отново след минута или ${OBADETE}.`);
  }
  await sabitie({ dogovor_id: d.id, vid: "kod_praten", koi: "sistema", danni: { pismo_id: e.id ?? null } });
  return { ok: true, imeil: skritImeil(d.klient_imeil), minuti: KOD_VALIDEN_MIN };
}

const OTGOVORI: Record<string, string> = {
  veche: "Договорът вече е подписан.",
  nevaliden: NEVALIDEN,
  spryan: SPRYAN,
  spryan_sega: SPRYAN,
  iztekal: IZTEKAL,
  drug_tekst: STARA,
  nyama_kod: "Кодът е изтекъл или вече не важи. Поискайте нов.",
  nyama_saglasie: "Името, длъжността или отметките са променени, след като поискахте кода. Поискайте нов код.",
  blokiran: "Кодът е въведен грешно твърде много пъти. Поискайте нов.",
  greshen: "Кодът не е верен. Проверете го и опитайте отново.",
};

/** Подписва. Текстът на отметките се взима от замразения договор, никога от браузъра. */
export async function podpishi(vhod: unknown, a: Otkade): Promise<Rez<{ id: string }>> {
  const v = podpisSchema.safeParse(vhod);
  if (!v.success) return otShemata(v.error.issues);
  if (mnogo("podpis", a.ip)) return ne(MNOGO);
  const r = await chakashtPodpis(v.data.token, v.data.tekst_sha256);
  if (!r.ok) return r;
  const { d } = r;
  // качеството вече е записано със съгласието; тук друг човек от вписания минава само ако то съвпадне в базата
  const i = izyavlenie(d, { ...v.data, kachestvo: { vid: "zakonen" } });
  if (!i.ok) return i;
  const klyuch = klyuchZaKod();
  if (!klyuch) return ne(PO_KASNO);
  const { data, error } = await createServiceClient().rpc("dogovor_podpishi", {
    p_dogovor: d.id,
    p_kod_hash: heshNaKod({ klyuch, dogovorId: d.id, tekstSha256: v.data.tekst_sha256, kod: v.data.kod }),
    p_tekst_sha256: d.tekst_sha256,
    p_ime: v.data.ime,
    p_dlazhnost: v.data.dlazhnost,
    p_saglasia: i.saglasia,
    p_ip: a.ip,
    p_ua: a.ua,
  });
  if (error) {
    logGreshka("подпис", d.id, error.message);
    return ne(PO_KASNO);
  }
  if (data === "spryan_sega") await izvestiSpryan(d);
  if (data !== "ok") {
    const t = OTGOVORI[String(data)] ?? PO_KASNO;
    return ne(t, ["nyama_kod", "nyama_saglasie", "blokiran", "greshen", "spryan", "spryan_sega"].includes(String(data)) ? { kod: t } : undefined);
  }
  return { ok: true, id: d.id };
}

/** „Отказвам“ или „Има грешка в данните“, преди подписа. */
export async function nePodpisvam(vhod: unknown, a: Otkade): Promise<Rez> {
  const v = nePodpisvamSchema.safeParse(vhod);
  if (!v.success) return ne(STARA);
  if (mnogo("otkaz", a.ip)) return ne(MNOGO);
  const d = await dogovorPoToken(v.data.token).catch((e) => (logGreshka("четене", null, e), null));
  if (!d || !mozheDa(statusNa(d), "otkazhi")) return ne(NE_CHAKA);
  const { prichina } = v.data;
  const { data, error } = await createServiceClient()
    .from("dogovori")
    .update({ status: "otkazan", otkazan_at: new Date().toISOString(), otkaz_prichina: prichina || null })
    .eq("id", d.id)
    .in("status", ["izpraten", "otvoren"])
    .select("id")
    .maybeSingle();
  if (error || !data) {
    if (error) logGreshka("отказ", d.id, error.message);
    return ne(error ? PO_KASNO : NE_CHAKA);
  }
  await sabitie({ dogovor_id: d.id, vid: "otkazan", koi: "klient", ip: a.ip, ua: a.ua, danni: prichina ? { prichina } : {} });
  await zapishiVKartona(d, { vid: "dogovor_otkazan", title: `Клиентът не подписа договор № ${nomerNa(d)}`, body: prichina || undefined, koi: "sistema" });
  await izvestiOtkazan(d, prichina);
  return { ok: true };
}

// ── След подписа ─────────────────────────────────────────────────────────────

/** Отбелязва стъпката само ако още не е; true = ние сме първите. */
async function otbelezhi(id: string, kolona: "izvesten_at" | "kopie_klient_at" | "kopie_nie_at" | "crm_zapisan_at"): Promise<boolean> {
  const { data, error } = await createServiceClient().from("dogovori").update({ [kolona]: new Date().toISOString() }).eq("id", id).is(kolona, null).select("id").maybeSingle();
  if (error) logGreshka(kolona, id, error.message);
  return !error && !!data;
}

/**
 * Известието, PDF в хранилището, копие до клиента, копие до нас, картонът. Известието е първо: паднал PDF
 * или поща не бива да скрие, че договорът е подписан. Всяка стъпка е отделна:
 * падне ли една, другите минават, а тя се повтаря при следващото извикване. Не хвърля.
 */
export async function dovarshi(id: string): Promise<{ gotovo: boolean }> {
  let d: DogovorRed | null;
  try {
    d = await dogovorPoId(id);
  } catch (e) {
    logGreshka("довършване", id, e);
    return { gotovo: false };
  }
  if (!d?.podpisal_ime || !d.podpisan_at) return { gotovo: false };
  const { podpisal_ime, podpisan_at } = d;
  const nov = !d.izvesten_at && (await otbelezhi(id, "izvesten_at"));
  if (nov) await izvestiPodpisan(d);
  let pdf: Buffer;
  try {
    pdf = await podpisanPdf(d);
  } catch (e) {
    logGreshka("PDF", id, e);
    if (nov) await izvestiBezPdf(d);
    return { gotovo: false };
  }
  const fail: SendAttachment = { filename: pdfIme(d), content: pdf.toString("base64"), contentType: "application/pdf" };
  const potrebitel = d.klient_vid === "fizichesko_lice";
  let gotovo = true;

  if (!d.kopie_klient_at) {
    const e = await sendEmail({
      to: d.klient_imeil,
      ...pismoKopie({ nomer: nomerNa(d), ime: podpisal_ime, podpisan_at, potrebitel, posledenDen: potrebitel ? posledenDenZaOtkaz(podpisan_at) : null, pdf_sha256: shaBuf(pdf), adres: dogovorAdres(d.token), vrazka: await targovecZaKlienta(d.owner_id) }),
      attachments: [fail],
      ...(FIRMA.imeil ? { replyTo: FIRMA.imeil } : {}),
      tags: [{ name: "potok", value: "dogovor-kopie" }],
      idempotencyKey: `dogovor-kopie-klient:${id}`,
    });
    if (e.error) {
      logGreshka("копие до клиента", id, e.error);
      gotovo = false;
    } else if (await otbelezhi(id, "kopie_klient_at")) await sabitie({ dogovor_id: id, vid: "kopie_prateno", koi: "sistema", danni: { do: "klient" } });
  }
  if (!d.kopie_nie_at) {
    const e = await pratiKopieNie(d, fail, await signali(d, await sabitia(id).catch(() => [])));
    if (e.error) {
      logGreshka("копие до нас", id, e.error);
      gotovo = false;
    } else if (await otbelezhi(id, "kopie_nie_at")) await sabitie({ dogovor_id: id, vid: "kopie_prateno", koi: "sistema", danni: { do: "nie" } });
  }
  if (!d.crm_zapisan_at) {
    try {
      const doc = await upsertDocument({
        contact_id: d.contact_id ?? undefined,
        doc_type: "contract",
        title: `Договор № ${nomerNa(d)}`,
        file_name: pdfIme(d),
        storage_path: `dogovori/${id}/podpisan.pdf`,
        mime_type: "application/pdf",
        size_bytes: pdf.length,
        source: "upload",
        dedupe_key: `dogovor:${id}`,
      });
      const kartonOk = await zapishiVKartona(d, { vid: "dogovor_podpisan", title: `Подписан договор № ${nomerNa(d)}`, body: `${obrazec(d.obrazec_vid).ime}. Подписал: ${podpisal_ime}`, koi: "sistema" });
      if (doc.error) logGreshka("документ", id, doc.error);
      if (doc.error || !kartonOk) gotovo = false;
      else await otbelezhi(id, "crm_zapisan_at");
    } catch (e) {
      logGreshka("документ", id, e);
      gotovo = false;
    }
  }
  return { gotovo };
}

/** Довършва прекъснатото: копия след подпис и потвърждения за отказ. Вика се от /ekip/dogovori и от cron-а. */
export async function dovarshiNezavarsheni(naivednazh = 3): Promise<number> {
  const sb = createServiceClient();
  const [a, b, v] = await Promise.all([
    sb.from("dogovori").select("id").not("podpisal_ime", "is", null).or("izvesten_at.is.null,pdf_path.is.null,kopie_klient_at.is.null,kopie_nie_at.is.null,crm_zapisan_at.is.null").order("podpisan_at").limit(naivednazh),
    sb.from("dogovori").select("id").eq("status", "otkaz_potrebitel").is("otkaz_potvarden_at", null).order("otkaz_potrebitel_at").limit(naivednazh),
    sb.from("dogovori").select("id").not("otkaz_zayaven_at", "is", null).is("otkaz_potvarden_at", null).order("otkaz_zayaven_at").limit(naivednazh),
  ]);
  const ids = (r: { data: unknown }) => ((r.data ?? []) as { id: string }[]).map((x) => x.id);
  const otkazi = [...new Set([...ids(b), ...ids(v)])];
  for (const id of otkazi) await dovarshiOtkaz(id);
  for (const id of ids(a)) await dovarshi(id);
  return ids(a).length + otkazi.length;
}

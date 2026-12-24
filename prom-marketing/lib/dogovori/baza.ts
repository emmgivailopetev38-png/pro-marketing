/**
 * Договорите в базата (24.12.2026). Правата се проверяват ТУК, при всяко действие на екипа.
 * Клиентът никога не получава реда от базата, а само DogovorZaKlient.
 */
import "server-only";
import { createHash } from "node:crypto";
import { recordActivity } from "@/lib/crm/repository";
import { uploadDocumentBlob } from "@/lib/crm/storage";
import { createServiceClient } from "@/lib/supabase/service";
import { listMembers } from "@/lib/team/repository";
import type { TeamActor } from "@/lib/team/session";
import { denSofia, eData, plusDni } from "./dati-rules";
import { NYAMA, UUID, kartonDostapen, mozheDaPishe, mozheDaVizhda, pravoDogovori, vidimiSobstvenici } from "./dostap";
import { proveriGranici } from "./granici-rules";
import { sha256Tekst } from "./hesh";
import { izvestiIzpratenOtSobstvenika, izvestiPodpisanHarti, izvestiPredaden } from "./izvestia";
import { eOrganizacia, imenaPredstavlyavashti } from "./kachestvo-rules";
import { skritImeil } from "./kod-rules";
import { obrazec } from "./obrazci";
import { odobrenieZaIzprashtane } from "./odobrenie";
import { ceniZaBazata, sglobiDogovor, type Kontekst } from "./podgotovka-rules";
import { chuzhdZnak, pochisti } from "./schema";
import { DogovorGreshka, kanonichenTekst } from "./sglobi-rules";
import { type Otkade, type Rez, dogovorAdres, logGreshka, ne } from "./sreda";
import { type DogovorDeistvie, type EfektivenStatus, dogovorNomer, eDogovorToken, efektivenStatus, mozheDa, mozheOtkazHarti, mozheOtkazPotrebitel, posledenDenZaOtkaz, vizhdaTekst } from "./status-rules";
import { LINK_VALIDEN_DNI } from "./stoinosti";
import { kakvoSledva } from "./zapochvane";
import { novDogovorToken } from "./token";
import { DOGOVOR_VIDOVE, type DogovorRed, type DogovorVid, type Danni, type GotovDogovor, type GotovoSaglasie, type KlientVid, type Spisaci, type Stoinost } from "./tipove";

const OPITAI_PAK = "Не се записа. Опитай пак след минута.";
export const LINK_NAI_MNOGO_DNI = 60;
const shaFail = (b: Buffer) => createHash("sha256").update(b).digest("hex");

export const nomerNa = (d: Pick<DogovorRed, "nomer" | "created_at">) => dogovorNomer(d.nomer, d.created_at);
export const statusNa = (d: Pick<DogovorRed, "status" | "valid_until">): EfektivenStatus => efektivenStatus(d.status, d.valid_until);

// ── Четене ───────────────────────────────────────────────────────────────────

/** Без проверка на правата: само за сървърния код. За екран има dogovorZaEkipa(). */
export async function dogovorPoId(id: string): Promise<DogovorRed | null> {
  if (!UUID.test(id)) return null;
  const { data, error } = await createServiceClient().from("dogovori").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  return (data as DogovorRed | null) ?? null;
}
/** Без проверка на правата: само за сървърния код. За страницата има dogovorZaKlienta(). */
export async function dogovorPoToken(token: string): Promise<DogovorRed | null> {
  if (!eDogovorToken(token)) return null;
  const { data, error } = await createServiceClient().from("dogovori").select("*").eq("token", token).maybeSingle();
  if (error) throw new Error(error.message);
  return (data as DogovorRed | null) ?? null;
}

export async function dogovorZaEkipa(actor: TeamActor, id: string): Promise<Rez<{ d: DogovorRed; mozhe_da_pishe: boolean }>> {
  const g = pravoDogovori(actor);
  if (g) return ne(g);
  const d = await dogovorPoId(id);
  if (!d || !(await mozheDaVizhda(actor, d))) return ne(NYAMA);
  return { ok: true, d, mozhe_da_pishe: mozheDaPishe(actor, d) };
}

const KOLONI_SPISAK =
  "id, nomer, token, obrazec_vid, klient_vid, klient_ime, status, owner_id, contact_id, zamestva_id, cena_neto, cena_kraina, cena_mesechno, valid_until, izpraten_at, otvoren_at, podpisan_at, chaka_sobstvenik_at, otkaz_zayaven_at, odobrenie_id, created_at, updated_at";
export type DogovorVSpisak = Pick<
  DogovorRed,
  | "id" | "nomer" | "token" | "obrazec_vid" | "klient_vid" | "klient_ime" | "status" | "owner_id" | "contact_id" | "zamestva_id" | "cena_neto" | "cena_kraina"
  | "cena_mesechno" | "valid_until" | "izpraten_at" | "otvoren_at" | "podpisan_at" | "chaka_sobstvenik_at" | "otkaz_zayaven_at" | "odobrenie_id" | "created_at" | "updated_at"
>;

/** Последните 500, които този човек вижда. Без права: празен списък. */
export async function spisak(actor: TeamActor, f: { contact_id?: string } = {}): Promise<DogovorVSpisak[]> {
  if (pravoDogovori(actor)) return [];
  let q = createServiceClient().from("dogovori").select(KOLONI_SPISAK).order("created_at", { ascending: false }).limit(500);
  const ids = await vidimiSobstvenici(actor);
  if (ids) q = q.in("owner_id", ids);
  if (f.contact_id) q = q.eq("contact_id", f.contact_id);
  const { data, error } = await q;
  if (error) throw new Error(error.message);
  return (data ?? []) as unknown as DogovorVSpisak[];
}

/** За сутрешното писмо: договорите на този човек без подпис, чийто линк изтича до 2 дни или изтече вчера. */
export async function broiIztichashti(owner_id: string): Promise<number> {
  const dnes = denSofia();
  const { data, error } = await createServiceClient().from("dogovori").select("id").eq("owner_id", owner_id).in("status", ["izpraten", "otvoren"]).gte("valid_until", plusDni(dnes, -1)).lte("valid_until", plusDni(dnes, 2));
  if (error) throw new Error(error.message);
  return data?.length ?? 0;
}

/** Кои от тези чернови са попълнени докрай. Не хвърля: без отговор се показва „Довърши“. */
export async function gotoviChernovi(ids: string[]): Promise<Set<string>> {
  if (!ids.length) return new Set();
  const { data, error } = await createServiceClient().from("dogovori").select("id, obrazec_vid, danni").in("id", ids);
  if (error) logGreshka("готови чернови", null, error.message);
  const redove = (data ?? []) as Pick<DogovorRed, "id" | "obrazec_vid" | "danni">[];
  return new Set(redove.filter((d) => !Object.keys(pochisti(obrazec(d.obrazec_vid), d.danni).greshki).length).map((d) => d.id));
}

// ── Следата ──────────────────────────────────────────────────────────────────

export interface Sabitie {
  id: number;
  vid: string;
  koi: string;
  ip: string | null;
  user_agent: string | null;
  danni: Record<string, unknown>;
  at: string;
}
/** Само добавяне. Не хвърля: действието вече е станало. false = не се записа. */
export async function sabitie(a: { dogovor_id: string; vid: string; koi: string; danni?: Record<string, unknown> } & Partial<Otkade>): Promise<boolean> {
  const { error } = await createServiceClient()
    .from("dogovor_sabitia")
    .insert({ dogovor_id: a.dogovor_id, vid: a.vid, koi: a.koi, ip: a.ip ?? null, user_agent: a.ua?.slice(0, 400) ?? null, danni: a.danni ?? {} });
  if (error) logGreshka(`събитие ${a.vid}`, a.dogovor_id, error.message);
  return !error;
}
export async function sabitia(dogovorId: string): Promise<Sabitie[]> {
  const { data, error } = await createServiceClient().from("dogovor_sabitia").select("id, vid, koi, ip, user_agent, danni, at").eq("dogovor_id", dogovorId).order("at").order("id");
  if (error) throw new Error(error.message);
  return (data ?? []) as Sabitie[];
}

/**
 * Управителите представляват само заедно: един код не ги обвързва, затова договорът се подписва на хартия.
 * Източникът е проверката в регистъра, записана при изпращането.
 */
export function eSamoHarti(s: Pick<Sabitie, "vid" | "danni">[]): boolean {
  const r = s.filter((x) => x.vid === "izpraten").at(-1)?.danni.registar as { nachin?: string } | null | undefined;
  return r?.nachin === "zaedno";
}
/** Хвърля при паднала база: „може онлайн“ и „не знам“ са различни неща. */
export async function samoHarti(d: Pick<DogovorRed, "id" | "klient_vid">): Promise<boolean> {
  return d.klient_vid !== "fizichesko_lice" && eSamoHarti(await sabitia(d.id));
}

/** Ред в хронологията на картона. Без картон няма къде. */
export async function zapishiVKartona(d: Pick<DogovorRed, "id" | "contact_id" | "nomer" | "created_at" | "obrazec_vid">, a: { vid: string; title: string; body?: string; koi: string }): Promise<boolean> {
  if (!d.contact_id) return true;
  try {
    const r = await recordActivity({
      contact_id: d.contact_id,
      activity_type: a.vid,
      title: a.title,
      body: a.body ?? obrazec(d.obrazec_vid).ime,
      metadata: { dogovor_id: d.id },
      dedupe_key: `${a.vid}:${d.id}`,
      created_by: a.koi,
    });
    if (r.error) logGreshka(`картон ${a.vid}`, d.id, r.error);
    return !r.error;
  } catch (e) {
    logGreshka(`картон ${a.vid}`, d.id, e);
    return false;
  }
}

// ── Черновата ────────────────────────────────────────────────────────────────

export interface VhodChernova {
  vid: DogovorVid;
  poleta: Record<string, Stoinost>;
  spisaci?: Spisaci;
  contact_id?: string | null;
  offer_id?: string | null;
}

/** Правата + дали статусът го позволява. */
async function zaPisane(actor: TeamActor, id: string, deistvie: DogovorDeistvie): Promise<Rez<{ d: DogovorRed }>> {
  const g = pravoDogovori(actor);
  if (g) return ne(g);
  const d = await dogovorPoId(id).catch((e) => (logGreshka("четене", id, e), null));
  if (!d || !(await mozheDaVizhda(actor, d))) return ne(NYAMA);
  if (!mozheDaPishe(actor, d)) return ne("Този договор го води друг човек.");
  if (!mozheDa(statusNa(d), deistvie)) return ne(deistvie === "redaktirai" || deistvie === "izprati" ? "Договорът вече е изпратен. За промяна го замени с нов." : "Това вече не може да се направи с този договор.");
  return { ok: true, d };
}

async function vrazkiGreshka(actor: TeamActor, v: VhodChernova): Promise<string | null> {
  if (v.contact_id && !(await kartonDostapen(actor, v.contact_id))) return "Няма такъв картон.";
  if (!v.offer_id) return null;
  if (!v.contact_id || !UUID.test(v.offer_id)) return "Офертата е към друг картон.";
  const { data } = await createServiceClient().from("offers").select("id").eq("id", v.offer_id).eq("contact_id", v.contact_id).maybeSingle();
  return data ? null : "Офертата е към друг картон.";
}

/**
 * Записва чернова (без id: нова). Празните задължителни полета минават, грешните не.
 * При промяна видът на договора не се сменя: полетата са други.
 */
export async function zapaziChernova(actor: TeamActor, vhod: VhodChernova, id?: string | null): Promise<Rez<{ id: string }>> {
  const g = pravoDogovori(actor);
  if (g) return ne(g);
  if (!(DOGOVOR_VIDOVE as readonly string[]).includes(vhod.vid)) return ne("Избери вид договор.");
  let star: DogovorRed | null = null;
  if (id) {
    const r = await zaPisane(actor, id, "redaktirai");
    if (!r.ok) return r;
    if (r.d.obrazec_vid !== vhod.vid) return ne("За друг вид договор направи нова чернова.");
    star = r.d;
  }
  const vr = await vrazkiGreshka(actor, vhod);
  if (vr) return ne(vr);
  const o = obrazec(vhod.vid);
  const { danni, greshki } = pochisti(o, vhod, { chernova: true });
  if (Object.keys(greshki).length) return ne("Оправи отбелязаните полета.", greshki);
  const p = danni.poleta;
  const klient_vid = p.klient_vid as KlientVid | undefined;
  if (!klient_vid || !o.klienti.includes(klient_vid)) return ne("Избери какъв е клиентът.", { klient_vid: "Избери от списъка" });
  const red = {
    obrazec_versia: o.versia,
    klient_vid,
    klient_ime: String(p.klient_ime ?? ""),
    klient_imeil: String(p.klient_imeil ?? ""),
    danni,
    contact_id: vhod.contact_id ?? null,
    offer_id: vhod.offer_id ?? null,
    ...ceniZaBazata(o, p),
  };
  const sb = createServiceClient();
  const { data, error } = star
    ? await sb.from("dogovori").update(red).eq("id", star.id).eq("status", "chernova").select("id").maybeSingle()
    : await sb
        .from("dogovori")
        .insert({ ...red, obrazec_vid: vhod.vid, token: novDogovorToken(), owner_id: actor.member?.id ?? null, sazdal: actor.name })
        .select("id")
        .single();
  if (error || !data) {
    if (error) logGreshka("чернова", star?.id ?? null, error.message);
    return ne(error ? OPITAI_PAK : "Договорът вече е изпратен.");
  }
  const novId = String((data as { id: string }).id);
  // махнатата уговорка остава в следата: обещаното трябва да е вписано
  const predi = String(star?.danni.poleta.dop_ugovorki ?? "").trim();
  const mahnata_ugovorka = predi && !String(p.dop_ugovorki ?? "").trim() ? predi : null;
  await sabitie({ dogovor_id: novId, vid: star ? "redaktiran" : "sazdaden", koi: actor.name, danni: mahnata_ugovorka ? { mahnata_ugovorka } : {} });
  return { ok: true, id: novId };
}

const kontekst = (d: Pick<DogovorRed, "nomer" | "created_at" | "token">, targovec: string | null): Kontekst => ({ nomer: nomerNa(d), data: denSofia(), targovec, adres: dogovorAdres(d.token) });

/** Прегледът на черновата: същият текст, който ще се изпрати. Недовършената излиза с точки. */
export function pregledChernova(actor: TeamActor, d: DogovorRed): { g: GotovDogovor; pulna: boolean; greshki: Record<string, string> } {
  const o = obrazec(d.obrazec_vid);
  const { danni, greshki } = pochisti(o, d.danni);
  const k = kontekst(d, actor.member?.full_name ?? null);
  if (!Object.keys(greshki).length) {
    try {
      return { g: sglobiDogovor(o, danni, k), pulna: true, greshki };
    } catch (e) {
      if (!(e instanceof DogovorGreshka)) throw e;
      for (const p of e.poleta) greshki[p] = "Попълни полето";
    }
  }
  return { g: sglobiDogovor(o, danni, { ...k, blanka: true }), pulna: false, greshki };
}

// ── Изпращането: тук се подписва нашата страна ───────────────────────────────

/** Откъде търговецът има адреса за кода и по какво праща линка. */
export const KANALI = ["Viber", "WhatsApp", "имейл", "телефон", "лично"] as const;
export type Kanal = (typeof KANALI)[number];
export interface ProverkaPredi {
  /** Търговският регистър или БУЛСТАТ: кога е гледано и как се представлява клиентът */
  registar?: { data: string; nachin: "podelno" | "zaedno" } | null;
  /** иска се, когато имейлът не е този от картона */
  adres?: { data: string; kanal: Kanal } | null;
  /** по какво ще прати линка */
  kanal_link?: Kanal | null;
}
export const ZAEDNO = "Управителите представляват само заедно: договорът се подписва на хартия и го изпраща Ивайло. Натисни „Предай на Ивайло“.";

/** Имейлът за кода срещу този в картона. Каквото не съвпада, търговецът потвърждава откъде го има. */
export async function sverkaImeil(d: Pick<DogovorRed, "contact_id" | "klient_imeil">): Promise<"savpada" | "razlichen" | "nyama"> {
  if (!d.contact_id) return "nyama";
  const { data } = await createServiceClient().from("contacts").select("email").eq("id", d.contact_id).maybeSingle();
  const e = (data as { email?: string | null } | null)?.email?.trim().toLowerCase();
  return !e ? "nyama" : e === d.klient_imeil ? "savpada" : "razlichen";
}

/** Договорите, в които началото е дата в текста: изпратен с минала дата, той лъже от първия ден. */
const NACHALO_NAPRED: readonly DogovorVid[] = ["akademia_fl", "mesechni", "obuchenie_firma"];

/** Изборът „само заедно“ и вписаните имена вървят заедно: по имената се правят титулът и графите за подпис. */
export const VPISHI_VSICHKI = "Впиши трите имена на всички, които представляват заедно, разделени със запетая. Например: Иван Петров Примеров, Петър Иванов Пробен.";
const VPISANI_NYAKOLKO = "Вписан е повече от един представляващ. Ако може да подпише и сам, остави само него. Ако представляват само заедно, избери „само заедно с друг“.";
function greshkaImena(d: Danni, zaedno: boolean): string | null {
  if (!eOrganizacia(d.klient_vid as KlientVid)) return null;
  const nyakolko = imenaPredstavlyavashti(String(d.klient_predstavlyavasht ?? "")).length > 1;
  return zaedno === nyakolko ? null : zaedno ? VPISHI_VSICHKI : VPISANI_NYAKOLKO;
}

const dnesIliPredi = (x: unknown) => eData(x) && x <= denSofia();

/**
 * Замразява текста и отваря линка. Не праща нищо: търговецът копира `adres` и го праща сам.
 */
export async function izprati(actor: TeamActor, id: string, a: { validen_dni?: number; proverka?: ProverkaPredi; /** updated_at на черновата, която човекът е прочел */ versia?: string } & Otkade): Promise<Rez<{ adres: string; valid_until: string; nomer: string }>> {
  const r = await zaPisane(actor, id, "izprati");
  if (!r.ok) return r;
  const { d } = r;
  if (a.versia !== undefined && a.versia !== d.updated_at) return ne("Черновата е променена, откакто я отвори. Презареди страницата и я прегледай пак.");
  const dni = a.validen_dni ?? LINK_VALIDEN_DNI;
  if (!Number.isInteger(dni) || dni < 1 || dni > LINK_NAI_MNOGO_DNI) return ne(`Линкът важи от 1 до ${LINK_NAI_MNOGO_DNI} дни.`);

  const o = obrazec(d.obrazec_vid);
  const { danni, greshki } = pochisti(o, d.danni);
  if (Object.keys(greshki).length) return ne("Договорът още не е попълнен.", greshki);
  if (NACHALO_NAPRED.includes(d.obrazec_vid) && typeof danni.poleta.nachalo === "string" && danni.poleta.nachalo < denSofia())
    return ne("Началото е минало. Избери нова дата.", { nachalo: "Датата е минала" });
  const granica = proveriGranici(d.obrazec_vid, danni.poleta, actor.kind === "owner", danni.spisaci);
  if (granica) return ne(granica);
  const od = await odobrenieZaIzprashtane(actor, d.obrazec_vid);
  if (!od.ok) return od;
  const { registar, adres, kanal_link } = a.proverka ?? {};
  const vid = danni.poleta.klient_vid as KlientVid;
  if (vid !== "fizichesko_lice") {
    if (registar?.nachin === "zaedno" && actor.kind !== "owner") return ne(ZAEDNO, { registar: ZAEDNO });
    if (!registar || !["podelno", "zaedno"].includes(registar.nachin) || !dnesIliPredi(registar.data)) return ne("Провери кой представлява клиента в регистъра и отбележи датата.", { registar: "Отбележи проверката" });
    const imena = greshkaImena(danni.poleta, registar.nachin === "zaedno");
    if (imena) return ne(imena, { klient_predstavlyavasht: imena });
  }
  const imeil = await sverkaImeil({ contact_id: d.contact_id, klient_imeil: String(danni.poleta.klient_imeil) });
  if (imeil !== "savpada" && (!adres || !KANALI.includes(adres.kanal) || !dnesIliPredi(adres.data)))
    return ne(imeil === "razlichen" ? "Имейлът в договора е друг от този в картона. Отбележи кога и как клиентът ти го е дал." : "Отбележи кога и как клиентът ти е дал имейла си.", { adres: "Отбележи откъде е адресът" });
  const predstavlyavasht = String((eOrganizacia(vid) ? danni.poleta.klient_predstavlyavasht : danni.poleta.klient_ime) ?? "");

  const targovec = actor.member?.full_name.trim() ?? null;
  let g: GotovDogovor;
  try {
    g = sglobiDogovor(o, danni, kontekst(d, targovec));
  } catch (e) {
    if (!(e instanceof DogovorGreshka)) throw e;
    logGreshka("сглобяване", id, e);
    return ne("Договорът не се сглоби. Провери полетата.", Object.fromEntries(e.poleta.map((p) => [p, "Попълни полето"])));
  }
  const tekst = kanonichenTekst(g);
  const znak = chuzhdZnak(tekst);
  if (znak) return ne(`Махни знака „${znak}“, не излиза в PDF-а.`);
  const tekst_sha256 = sha256Tekst(tekst);
  const valid_until = plusDni(denSofia(), dni);
  const { data, error } = await createServiceClient()
    .from("dogovori")
    .update({
      status: "izpraten",
      obrazec_versia: o.versia,
      klient_vid: danni.poleta.klient_vid,
      klient_ime: String(danni.poleta.klient_ime),
      klient_imeil: String(danni.poleta.klient_imeil),
      danni,
      ...ceniZaBazata(o, danni.poleta),
      tekst_gotov: g,
      tekst_kanonichen: tekst,
      tekst_sha256,
      odobrenie_id: od.odobrenie.id,
      valid_until,
      izpraten_at: new Date().toISOString(),
      chaka_sobstvenik_at: null,
    })
    .eq("id", id)
    .eq("status", "chernova")
    // някой е пипнал черновата междувременно: да се прегледа пак
    .eq("updated_at", d.updated_at)
    .select("id")
    .maybeSingle();
  if (error || !data) {
    if (error) logGreshka("изпращане", id, error.message);
    return ne(error ? OPITAI_PAK : "Договорът е променен или вече е изпратен. Презареди страницата.");
  }
  const sleda = { dogovor_id: id, vid: "izpraten", koi: actor.name, ip: a.ip, ua: a.ua, danni: { prez: targovec, chlen_id: actor.member?.id ?? null, tekst_sha256, versia: o.versia, valid_until,
      registar: vid === "fizichesko_lice" ? null : { data: registar!.data, nachin: registar!.nachin, ime: predstavlyavasht, proveril: actor.name },
      imeil: { sverka: imeil, ...(imeil === "savpada" ? {} : { data: adres!.data, kanal: adres!.kanal }) },
      kanal_link: kanal_link && KANALI.includes(kanal_link) ? kanal_link : null,
    },
  };
  // без следа за проверките линк не се показва: втори опит, после договорът спира и данните се пренасят с „направи нов“
  if (!(await sabitie(sleda)) && !(await sabitie(sleda))) {
    await smeni(id, ["izpraten"], { status: "anuliran" }, "изпращане без следа");
    return ne("Договорът не се изпрати, защото проверките не се записаха. Отвори го и натисни „Анулирай и направи нов“, данните са запазени.");
  }
  await zapishiVKartona(d, { vid: "dogovor_izpraten", title: `Договор № ${nomerNa(d)} е готов за подпис`, koi: actor.name });
  if (actor.kind === "owner") await izvestiIzpratenOtSobstvenika({ ...d, klient_ime: String(danni.poleta.klient_ime) }, vid !== "fizichesko_lice" && registar?.nachin === "zaedno");
  return { ok: true, adres: dogovorAdres(d.token), valid_until, nomer: nomerNa(d) };
}

/** Удължава линка от днес с N дни. Текстът не се пипа. */
export async function udalzhi(actor: TeamActor, id: string, dni: number = LINK_VALIDEN_DNI): Promise<Rez<{ valid_until: string }>> {
  if (!Number.isInteger(dni) || dni < 1 || dni > LINK_NAI_MNOGO_DNI) return ne(`Линкът важи от 1 до ${LINK_NAI_MNOGO_DNI} дни.`);
  const r = await zaPisane(actor, id, "udalzhi");
  if (!r.ok) return r;
  // и удължаването е изпращане: само по действащо одобрение, със същия текст и от човек в упълномощаването
  const od = await odobrenieZaIzprashtane(actor, r.d.obrazec_vid);
  if (!od.ok) return od;
  if (!(await sashtotoOdobrenie(r.d.odobrenie_id, od.odobrenie.obrazec_sha256))) return ne("Образецът е сменен, откакто договорът е изпратен. Натисни „Анулирай и направи нов“, данните се пренасят.");
  // извън границите го изпраща само собственикът, значи и само той го удължава
  const granica = proveriGranici(r.d.obrazec_vid, r.d.danni.poleta, actor.kind === "owner", r.d.danni.spisaci);
  if (granica) return ne(granica);
  const valid_until = plusDni(denSofia(), dni);
  if (!(await smeni(id, ["izpraten", "otvoren"], { valid_until }, "удължаване"))) return ne("Договорът вече не чака подпис. Презареди страницата.");
  await sabitie({ dogovor_id: id, vid: "udalzhen", koi: actor.name, danni: { valid_until } });
  return { ok: true, valid_until };
}

/** По кое одобрение е изпратен договорът: същият ли е хешът като на действащото. */
async function sashtotoOdobrenie(odobrenie_id: string | null, sha: string): Promise<boolean> {
  if (!odobrenie_id) return false;
  const { data, error } = await createServiceClient().from("dogovor_odobrenia").select("obrazec_sha256").eq("id", odobrenie_id).maybeSingle();
  if (error) logGreshka("одобрение на договора", null, error.message);
  return (data as { obrazec_sha256?: string } | null)?.obrazec_sha256 === sha;
}

/** Причина, която не личи от полетата: търговецът я е видял в регистъра. */
export const PRICHINI_PREDAVANE = { zaedno: "Управителите представляват само заедно, договорът се подписва на хартия." } as const;

/** „Предай на Ивайло“: черновата остава на търговеца, а Ивайло я вижда като чакаща него. */
export async function predai(actor: TeamActor, id: string, prichina?: keyof typeof PRICHINI_PREDAVANE): Promise<Rez> {
  const r = await zaPisane(actor, id, "redaktirai");
  if (!r.ok) return r;
  if (actor.kind === "owner") return ne("Договорът вече е при теб.");
  const { danni } = pochisti(obrazec(r.d.obrazec_vid), r.d.danni, { chernova: true });
  const imena = prichina === "zaedno" ? greshkaImena(danni.poleta, true) : null;
  if (imena) return ne(imena, { klient_predstavlyavasht: imena });
  const zashto = [proveriGranici(r.d.obrazec_vid, danni.poleta, false, danni.spisaci), prichina && PRICHINI_PREDAVANE[prichina]].filter(Boolean).join(" ") || "Търговецът иска ти да го изпратиш.";
  if (!(await smeni(id, ["chernova"], { chaka_sobstvenik_at: new Date().toISOString() }, "предаване"))) return ne(OPITAI_PAK);
  await sabitie({ dogovor_id: id, vid: "predaden", koi: actor.name, danni: { zashto } });
  await izvestiPredaden(r.d, { koi: actor.name, zashto });
  return { ok: true };
}

/** Един update, вързан за очаквания статус: при надпревара печели първият. */
async function smeni(id: string, ot: string[], polya: Record<string, unknown>, stapka: string): Promise<boolean> {
  const { data, error } = await createServiceClient().from("dogovori").update(polya).eq("id", id).in("status", ot).select("id").maybeSingle();
  if (error) logGreshka(stapka, id, error.message);
  return !error && !!data;
}

export async function anulirai(actor: TeamActor, id: string, prichina = ""): Promise<Rez> {
  const r = await zaPisane(actor, id, "anulirai");
  if (!r.ok) return r;
  if (!(await smeni(id, ["chernova", "izpraten", "otvoren"], { status: "anuliran" }, "анулиране"))) return ne("Договорът вече не може да се анулира. Презареди страницата.");
  await sabitie({ dogovor_id: id, vid: "anuliran", koi: actor.name, danni: prichina.trim() ? { prichina: prichina.trim().slice(0, 1000) } : {} });
  if (r.d.status !== "chernova") await zapishiVKartona(r.d, { vid: "dogovor_anuliran", title: `Договор № ${nomerNa(r.d)} е анулиран`, koi: actor.name });
  return { ok: true };
}

/** „Анулирай и направи нов“: нова чернова със същите данни; старият линк казва „заменен“. */
export async function zameni(actor: TeamActor, id: string): Promise<Rez<{ id: string }>> {
  const g = pravoDogovori(actor);
  if (g) return ne(g);
  const d = await dogovorPoId(id).catch(() => null);
  if (!d || !(await mozheDaVizhda(actor, d))) return ne(NYAMA);
  if (!mozheDaPishe(actor, d)) return ne("Този договор го води друг човек.");
  if (!["izpraten", "otvoren", "otkazan", "anuliran"].includes(d.status)) return ne("Заменя се само изпратен договор, който още не е подписан.");
  const { data, error } = await createServiceClient()
    .from("dogovori")
    .insert({
      token: novDogovorToken(),
      obrazec_vid: d.obrazec_vid,
      obrazec_versia: obrazec(d.obrazec_vid).versia,
      klient_vid: d.klient_vid,
      klient_ime: d.klient_ime,
      klient_imeil: d.klient_imeil,
      danni: d.danni,
      cena_neto: d.cena_neto,
      dds_procent: d.dds_procent,
      cena_kraina: d.cena_kraina,
      cena_mesechno: d.cena_mesechno,
      contact_id: d.contact_id,
      offer_id: d.offer_id,
      owner_id: d.owner_id,
      sazdal: actor.name,
      zamestva_id: d.id,
    })
    .select("id")
    .single();
  if (error || !data) {
    logGreshka("замяна", id, error?.message);
    return ne(OPITAI_PAK);
  }
  const nov = String((data as { id: string }).id);
  await sabitie({ dogovor_id: nov, vid: "sazdaden", koi: actor.name, danni: { zamestva: d.id } });
  if (d.status === "izpraten" || d.status === "otvoren") {
    const a = await anulirai(actor, id, "заменен с нов");
    if (!a.ok) {
      // клиентът е подписал в същия миг: новата чернова не трябва
      await smeni(nov, ["chernova"], { status: "anuliran" }, "замяна");
      return a;
    }
  }
  return { ok: true, id: nov };
}

export interface HartiVhod {
  data: string;
  belezhka?: string;
  podpisal_klient: string;
  podpisal_nie: string;
  /** само за Академията: отбелязано ли е започване в срока за отказ */
  zapochni_vednaga?: boolean;
}
/** Под тавана на Vercel за тялото на заявката (4,5 MB). */
export const SKAN_MAX = 4 * 1024 * 1024;

/** Видът по първите байтове, не по името: PDF, JPG или PNG. */
export function vidSkan(b: Buffer): { ext: string; mime: string } | null {
  if (b.subarray(0, 5).toString("latin1") === "%PDF-") return { ext: "pdf", mime: "application/pdf" };
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { ext: "jpg", mime: "image/jpeg" };
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return { ext: "png", mime: "image/png" };
  return null;
}

/** Търговецът отбелязва подпис на хартия: само по вече изпратен (замразен) текст и само със скан. Без него договорът чака. */
export async function otbelezhiHarti(actor: TeamActor, id: string, a: HartiVhod, skan: Buffer | null): Promise<Rez> {
  const r = await zaPisane(actor, id, "harti");
  if (!r.ok) return r;
  const { d } = r;
  if (!eData(a.data) || a.data > denSofia()) return ne("Впиши датата на хартията. Не може да е в бъдещето.", { data: "Невалидна дата" });
  if (d.izpraten_at && a.data < denSofia(d.izpraten_at)) return ne("Датата е преди текстът да е готов за подпис.", { data: "По-ранна от договора" });
  const podpisal_klient = a.podpisal_klient.trim().slice(0, 200);
  const podpisal_nie = a.podpisal_nie.trim().slice(0, 200);
  if (podpisal_klient.length < 5) return ne("Впиши кой е подписал за клиента.", { podpisal_klient: "Две имена" });
  if (podpisal_nie.length < 5) return ne("Впиши кой е подписал за нас.", { podpisal_nie: "Две имена" });
  const akademia = d.obrazec_vid === "akademia_fl";
  if (akademia && typeof a.zapochni_vednaga !== "boolean") return ne("Отбележи дали клиентът е поискал започване в срока за отказ.", { zapochni_vednaga: "Избери да или не" });
  if (!skan?.length) return ne("Качи скан или снимка на подписания договор. Без него се води, че чака скан.", { skan: "Чака скан" });
  if (skan.length > SKAN_MAX) return ne("Файлът е над 4 MB. Качи по-малък.", { skan: "Над 4 MB" });
  const f = vidSkan(skan);
  if (!f) return ne("Качи PDF, JPG или PNG.", { skan: "Непознат файл" });
  const harti_skan_sha256 = shaFail(skan);
  const harti_skan_path = `dogovori/${id}/hartia-${harti_skan_sha256.slice(0, 16)}.${f.ext}`;
  const kach = await uploadDocumentBlob({ key: harti_skan_path, buf: skan, mimeType: f.mime });
  // същият файл от предишен опит вече е там под същото име
  if (kach.error && !/exist|duplicate|има го/i.test(kach.error)) {
    logGreshka("скан", id, kach.error);
    return ne("Сканът не се качи. Опитай пак.", { skan: "Не се качи" });
  }
  const polya = {
    harti_podpisal_klient: podpisal_klient,
    harti_podpisal_nie: podpisal_nie,
    harti_skan_path,
    harti_skan_sha256,
    harti_zapochni_vednaga: akademia ? a.zapochni_vednaga! : null,
    // датата на потребителски договор я потвърждава собственикът
    harti_potvardena_at: akademia && actor.kind === "owner" ? new Date().toISOString() : null,
    status: "podpisan_harti",
    harti_data: a.data,
    harti_belezhka: a.belezhka?.trim().slice(0, 1000) || null,
    // по обед на същия ден: срокът за отказ тече от датата на хартията
    podpisan_at: `${a.data}T10:00:00Z`,
  };
  if (!(await smeni(id, ["izpraten", "otvoren"], polya, "хартия"))) return ne("Договорът вече не чака подпис. Презареди страницата.");
  await sabitie({ dogovor_id: id, vid: "podpisan_harti", koi: actor.name, danni: { data: a.data, podpisal_klient, podpisal_nie, skan_sha256: harti_skan_sha256, zapochni_vednaga: polya.harti_zapochni_vednaga } });
  await zapishiVKartona(d, { vid: "dogovor_podpisan", title: `Договор № ${nomerNa(d)} е подписан на хартия`, koi: actor.name });
  await izvestiPodpisanHarti({ ...d, podpisan_at: polya.podpisan_at, harti_zapochni_vednaga: polya.harti_zapochni_vednaga }, actor.name);
  return { ok: true };
}

/** Собственикът потвърждава от скана датата на потребителския договор: от нея тече срокът за отказ. Веднъж. */
export async function potvardiHarti(actor: TeamActor, id: string, data: string): Promise<Rez> {
  if (actor.kind !== "owner") return ne("Датата я потвърждава само Ивайло.");
  const d = await dogovorPoId(id).catch(() => null);
  if (!d || d.status !== "podpisan_harti" || d.obrazec_vid !== "akademia_fl" || d.harti_potvardena_at) return ne("Няма дата за потвърждаване.");
  if (!dnesIliPredi(data) || (d.izpraten_at && data < denSofia(d.izpraten_at))) return ne("Датата не може да е в бъдещето или преди договора.", { data: "Невалидна дата" });
  if (!(await smeni(id, ["podpisan_harti"], { harti_data: data, podpisan_at: `${data}T10:00:00Z`, harti_potvardena_at: new Date().toISOString() }, "дата на хартия"))) return ne(OPITAI_PAK);
  await sabitie({ dogovor_id: id, vid: "harti_potvardena", koi: actor.name, danni: { data, predi: d.harti_data } });
  return { ok: true };
}

// ── Страницата на клиента ────────────────────────────────────────────────────

export interface DogovorZaKlient {
  nomer: string;
  vid: DogovorVid;
  status: EfektivenStatus;
  /** заменен с нов договор */
  zamenen: boolean;
  /** само докато чака подпис или е сключен; иначе null */
  tekst: GotovDogovor | null;
  tekst_sha256: string | null;
  saglasia: GotovoSaglasie[];
  /** управителите представляват само заедно: без форма за онлайн подпис */
  samo_harti: boolean;
  valid_until: string | null;
  /** „i***@firma.bg“ */
  imeil: string;
  potrebitel: boolean;
  /** подписва представител: иска се длъжност */
  organizacia: boolean;
  /** за попълване наготово */
  predlozhi: { ime: string; dlazhnost: string };
  podpisan_at: string | null;
  podpisal_ime: string | null;
  /** с кого е говорил; null = Ивайло или бивш колега: тогава стои само общият телефон */
  targovec: { ime: string; telefon: string } | null;
  /** стъпките след подписа; празно, докато не е подписан */
  sledva: string[];
  /** „Откажете се от договора тук“ (чл. 52а ЗЗП) */
  otkaz: { mozhe: boolean; /** подписал е на хартия, която още не сме отбелязали */ harti: boolean; posleden_den: string | null; napraven_at: string | null; /** получено изявление, което още се сверява */ zayaven_at: string | null };
}

/** Не хвърля: без търговец стои общият телефон. */
export async function targovecZaKlienta(owner_id: string | null): Promise<DogovorZaKlient["targovec"]> {
  if (!owner_id) return null;
  const m = await listMembers().then((x) => x.find((y) => y.id === owner_id && y.active)).catch(() => undefined);
  const telefon = m?.phone?.replace(/[^\d+ ]/g, "").trim();
  return m && telefon ? { ime: m.full_name, telefon } : null;
}

export async function dogovorZaKlienta(token: string): Promise<DogovorZaKlient | null> {
  const d = await dogovorPoToken(token);
  if (!d || d.status === "chernova" || !d.tekst_gotov) return null;
  const status = statusNa(d);
  const vizhda = vizhdaTekst(d);
  let zamenen = false;
  if (status === "anuliran" || status === "otkazan") {
    const { data } = await createServiceClient().from("dogovori").select("id").eq("zamestva_id", d.id).limit(1);
    zamenen = !!data?.length;
  }
  const p = d.danni.poleta;
  const organizacia = eOrganizacia(d.klient_vid);
  const potrebitel = d.klient_vid === "fizichesko_lice";
  return {
    nomer: nomerNa(d),
    vid: d.obrazec_vid,
    status,
    zamenen,
    tekst: vizhda ? d.tekst_gotov : null,
    tekst_sha256: vizhda ? d.tekst_sha256 : null,
    saglasia: vizhda ? d.tekst_gotov.saglasia : [],
    samo_harti: status === "izpraten" || status === "otvoren" ? await samoHarti(d) : false,
    valid_until: d.valid_until,
    imeil: skritImeil(d.klient_imeil),
    potrebitel,
    organizacia,
    predlozhi: vizhda ? { ime: String((organizacia ? p.klient_predstavlyavasht : potrebitel ? p.klient_ime : "") ?? ""), dlazhnost: organizacia ? String(p.klient_dlazhnost ?? "") : "" } : { ime: "", dlazhnost: "" },
    podpisan_at: d.podpisan_at,
    podpisal_ime: d.podpisal_ime,
    targovec: await targovecZaKlienta(d.owner_id),
    sledva: vizhda && (status === "podpisan" || status === "podpisan_harti") ? kakvoSledva(d) : [],
    otkaz: {
      mozhe: mozheOtkazPotrebitel(d),
      harti: mozheOtkazHarti(d),
      posleden_den: d.obrazec_vid === "akademia_fl" && d.podpisan_at ? posledenDenZaOtkaz(d.podpisan_at) : null,
      napraven_at: d.otkaz_potrebitel_at,
      zayaven_at: d.otkaz_potrebitel_at ? null : d.otkaz_zayaven_at,
    },
  };
}

/** Каноничният текст, върху който е изчислен отпечатъкът: всеки може да го сравни. Само докато клиентът вижда договора. */
export async function kanonichenZaKlienta(token: string): Promise<{ tekst: string; nomer: string } | null> {
  const d = await dogovorPoToken(token);
  if (!d?.tekst_kanonichen || !vizhdaTekst(d)) return null;
  return { tekst: d.tekst_kanonichen, nomer: nomerNa(d) };
}

/** Маякът от страницата. Ботовете се спират преди това с eBot(). true = първо отваряне. */
export async function otvori(token: string, a: Otkade): Promise<boolean> {
  const d = await dogovorPoToken(token).catch(() => null);
  if (!d || d.status !== "izpraten") return false;
  const { data, error } = await createServiceClient().rpc("dogovor_otvori", { p_dogovor: d.id, p_ip: a.ip, p_ua: a.ua });
  if (error) logGreshka("отваряне", d.id, error.message);
  return data === true;
}

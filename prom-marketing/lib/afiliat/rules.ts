import { DNI_ZAKRILA, komisiona, procentZaSdelka } from "@/lib/site/targovci";

/* Правилата на афилиейт програмата (22.12.2026): комисионна, статус, кой е приет и какво
   вижда афилиейтът. Чисти функции, без база; тестовете са в rules.test.ts. */

export const DDS = 0.2;
export const MAX_ZAPISI_NA_DEN = 30;
export const MIN_PAROLA = 8;
/** Толкова грешни пароли подред спират входа за VHOD_BLOK_MIN минути (броячът е в базата). */
export const MAX_GRESHNI_VHODA = 10;
export const VHOD_BLOK_MIN = 15;
const KOD_RE = /^[a-z0-9]{6,10}$/;
/** Без l/1, 0/o: кодът се диктува и преписва. */
const KOD_AZBUKA = "abcdefghijkmnpqrstuvwxyz23456789";
export const KOD_DALZHINA = 7;

export type Sastoyanie = "priet" | "dublikat";
export type Kak = "forma" | "link";

export function validenKod(kod: string | null | undefined): kod is string {
  return !!kod && KOD_RE.test(kod);
}

/** Кодът на линка от случайни байтове (подават се отвън, за да се тества). */
export function kodOtBaitove(baitove: Uint8Array): string {
  let k = "";
  for (let i = 0; i < KOD_DALZHINA; i++) k += KOD_AZBUKA[baitove[i] % KOD_AZBUKA.length];
  return k;
}

const cent = (n: number) => Math.round(n * 100) / 100;

/**
 * Базата за комисионната, без ДДС. Ръчната база (от админа) е вече без ДДС. Сумата в
 * картона (`deal_value_eur`) се вписва от екипа С ДДС (полето в /ekip го пише изрично),
 * а обещанието към афилиейта е 10 % от сумата БЕЗ ДДС. Затова тук се маха ДДС, както в
 * dealSplit (lib/team/manager-rules.ts).
 */
export function bazaZaKomisiona(k: { baza_eur: number | null; deal_value_eur: number | null }): number | null {
  if (k.baza_eur != null && Number.isFinite(k.baza_eur)) return cent(k.baza_eur);
  if (k.deal_value_eur != null && k.deal_value_eur > 0) return cent(k.deal_value_eur / (1 + DDS));
  return null;
}

export interface SdelkaVhod {
  id: string;
  sastoyanie: Sastoyanie;
  stage: string | null;
  /** кога е спечелен (ISO); резервно, датата на препоръката */
  spechelen_na: string | null;
  baza_eur: number | null;
  procent: number | null;
  deal_value_eur: number | null;
  /** докога клиентът е на афилиейта (YYYY-MM-DD) */
  zakrila_do?: string | null;
}

export interface Komisiona {
  nomer: number;
  baza: number | null;
  procent: number;
  /** null = сумата се уточнява */
  suma: number | null;
  /** спечелен след 90-те дни: Ивайло решава и вписва базата на ръка */
  sledZakrila?: boolean;
}

/** Спечелен ли е след срока на закрилата? Ръчната база значи, че Ивайло вече е решил. */
export function sledZakrilata(s: Pick<SdelkaVhod, "baza_eur" | "spechelen_na" | "zakrila_do">): boolean {
  if (s.baza_eur != null || !s.zakrila_do || !s.spechelen_na) return false;
  return s.spechelen_na.slice(0, 10) > s.zakrila_do;
}

/** Комисионната за всяка затворена сделка на един афилиейт, номерирани по дата на спечелване. */
export function komisioni(sdelki: readonly SdelkaVhod[]): Map<string, Komisiona> {
  const won = sdelki
    .filter((s) => s.sastoyanie === "priet" && s.stage === "won")
    .sort((a, b) => (Date.parse(a.spechelen_na ?? "") || 0) - (Date.parse(b.spechelen_na ?? "") || 0) || a.id.localeCompare(b.id));
  const out = new Map<string, Komisiona>();
  won.forEach((s, i) => {
    const nomer = i + 1;
    const procent = s.procent ?? procentZaSdelka(nomer);
    const baza = bazaZaKomisiona(s);
    // Условията: клиентът е на афилиейта 90 дни. По-късна сделка не се начислява сама.
    if (sledZakrilata(s)) out.set(s.id, { nomer, baza, procent, suma: null, sledZakrila: true });
    else out.set(s.id, { nomer, baza, procent, suma: baza == null ? null : komisiona(baza, procent) });
  });
  return out;
}

export interface Dvizhenie {
  vid: "izplashtane" | "nachislenie";
  suma_eur: number;
}

export interface Smetka {
  nachisleno: number;
  izplateno: number;
  zaIzplashtane: number;
  /** затворени сделки без сума още */
  utochnyavat: number;
}

export function smetkaNa(kom: Iterable<Komisiona>, dv: readonly Dvizhenie[]): Smetka {
  let nachisleno = 0;
  let utochnyavat = 0;
  for (const k of kom) {
    if (k.suma == null) utochnyavat++;
    else nachisleno += k.suma;
  }
  let izplateno = 0;
  for (const d of dv) {
    if (d.vid === "nachislenie") nachisleno += Number(d.suma_eur);
    else izplateno += Number(d.suma_eur);
  }
  nachisleno = cent(nachisleno);
  izplateno = cent(izplateno);
  return { nachisleno, izplateno, zaIzplashtane: Math.max(0, cent(nachisleno - izplateno)), utochnyavat };
}

export type StatusVid = "dublikat" | "zatvoren" | "otkaz" | "oferta" | "sreshta" | "mina_sreshta" | "govorihme" | "chaka";

export interface StatusVhod {
  sastoyanie: Sastoyanie;
  stage: string | null;
  followup_status: string | null;
  /** първата предстояща среща (ISO) */
  predstoyashta: string | null;
  /** имало ли е проведена среща */
  minala: boolean;
}

const S_OFERTA = new Set(["offer_sent", "negotiating"]);
const F_OFERTA = new Set(["sent_offer", "sent_proforma", "ready_to_close"]);
const S_GOVORIHME = new Set(["contacted", "discovery", "presentation_sent"]);
const F_GOVORIHME = new Set(["sent_presentation", "called_waiting_feedback", "interested"]);

export function statusNa(v: StatusVhod): StatusVid {
  if (v.sastoyanie === "dublikat") return "dublikat";
  if (v.stage === "won") return "zatvoren";
  if (v.stage === "lost" || v.followup_status === "not_interested") return "otkaz";
  if (S_OFERTA.has(v.stage ?? "") || F_OFERTA.has(v.followup_status ?? "")) return "oferta";
  if (v.predstoyashta) return "sreshta";
  if (v.minala) return "mina_sreshta";
  if (S_GOVORIHME.has(v.stage ?? "") || F_GOVORIHME.has(v.followup_status ?? "")) return "govorihme";
  return "chaka";
}

export function statusTekst(vid: StatusVid, predstoyashta?: string | null): string {
  switch (vid) {
    case "dublikat":
      return "⏳ Вече е при нас, Ивайло преглежда";
    case "zatvoren":
      return "🏆 Затворен";
    case "otkaz":
      return "❌ Отказа се";
    case "oferta":
      return "📄 Има оферта";
    case "sreshta":
      return predstoyashta ? `📅 Записана среща ${dataSofia(predstoyashta)}` : "📅 Записана среща";
    case "mina_sreshta":
      return "🤝 Мина среща";
    case "govorihme":
      return "🗣 Говорихме с него";
    default:
      return "📞 Ще му се обадим";
  }
}

/** „22.12“ в София. */
export function dataSofia(iso: string): string {
  return new Intl.DateTimeFormat("bg-BG", { timeZone: "Europe/Sofia", day: "2-digit", month: "2-digit" })
    .format(new Date(iso))
    .replace(/\s*г\.?$/, "")
    .replace(/\.$/, "");
}

/** Днешната дата в София като YYYY-MM-DD. */
export function dnesSofia(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Sofia", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

export function plusDni(iso: string, dni: number): string {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dni);
  return d.toISOString().slice(0, 10);
}

/** До кога клиентът е на афилиейта: 90 дни от записа. */
export function zakrilaDo(now = new Date()): string {
  return plusDni(dnesSofia(now), DNI_ZAKRILA);
}

/** Датата на разговора от формата: валидна, без бъдеще, иначе днес. */
export function govoriliNa(raw: string | null | undefined, now = new Date()): string {
  const dnes = dnesSofia(now);
  const v = (raw ?? "").trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || Number.isNaN(Date.parse(v)) || v > dnes) return dnes;
  return v;
}

export type ReshenieLink = "priet" | "dublikat" | "nishto";

/** Какво става с човек, който е попълнил форма, след като е дошъл през линк. */
export function reshiLink(v: {
  afiliatVklyuchen: boolean;
  afiliatPhoneKey: string;
  kontaktPhoneKey: string | null;
  /** картонът е роден от тази форма, а не заварен */
  novKarton: boolean;
  /** вече има запис в afiliat_klienti за този картон */
  imaZapis: boolean;
}): ReshenieLink {
  if (!v.afiliatVklyuchen || v.imaZapis) return "nishto";
  if (v.kontaktPhoneKey && v.kontaktPhoneKey === v.afiliatPhoneKey) return "nishto";
  return v.novKarton ? "priet" : "dublikat";
}

/** „Иван Петров“ → „Иван П.“ */
export function kratkoIme(ime: string | null | undefined): string {
  const d = (ime ?? "").trim().split(/\s+/).filter(Boolean);
  if (d.length === 0 || /@|\d{4,}/.test(d[0])) return "Клиент";
  return d.length === 1 ? d[0] : `${d[0]} ${d[d.length - 1][0].toUpperCase()}.`;
}

/** Личните данни, които афилиейтът може да види: вписаните от него, а през линк само „Иван П.“. */
export function vidimiDanni(k: {
  kak: Kak;
  person: string;
  company: string | null;
  phone: string | null;
  city: string | null;
  industry: string | null;
  belezhka: string | null;
}): { ime: string; firma: string | null; telefon: string | null; grad: string | null; deynost: string | null; belezhka: string | null } {
  if (k.kak === "link") return { ime: kratkoIme(k.person), firma: null, telefon: null, grad: null, deynost: null, belezhka: null };
  return { ime: k.person, firma: k.company, telefon: k.phone, grad: k.city, deynost: k.industry, belezhka: k.belezhka };
}

export const REDAT_ZA_PARITE =
  "Комисионната е 10 % от сумата без ДДС (12 % от 5-ата ти затворена сделка) и се изплаща, след като клиентът плати. Плати ли на части, получаваш я на части.";

/**
 * Робот или предварителен преглед на линк (Viber, WhatsApp, Messenger…), който не бива да
 * брои клик и да взима бисквитка. По-тесен от eBot: вградените браузъри на LinkedIn,
 * Pinterest, Slack, Discord и Skype са хора и трябва да получат бисквитката.
 */
const ROBOT_RE = /bot|crawl|spider|preview|facebookexternalhit|facebot|whatsapp|embedly|vkshare|google-?(inspection|read-aloud)|headless|curl|wget|python-requests|node-fetch|axios/i;

export function eRobot(userAgent: string | null | undefined): boolean {
  if (!userAgent) return true;
  return ROBOT_RE.test(userAgent);
}

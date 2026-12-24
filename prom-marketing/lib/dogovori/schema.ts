/**
 * Проверката на входа (24.12.2026). Формата се проверява по полетата на самия образец: непознато
 * поле се отказва, скритото отпада, а грешките са по ключ, за да светнат под точното поле.
 * Без node:crypto: ползва се и в браузъра.
 */
import { z } from "zod";
import { denSofia, eData } from "./dati-rules";
import { pariCenta, vCentove } from "./pari-rules";
import { obshtoZaPlashtane } from "./podgotovka-rules";
import { prazna, vyarno } from "./sglobi-rules";
import { akademiaPrograma } from "./stoinosti";
import { VAVEDENI_SPISACI, type Danni, type DogovorDanni, type Obrazec, type Pole, type SpisakRed, type Spisaci, type Stoinost } from "./tipove";

// ── Номерата ─────────────────────────────────────────────────────────────────

function kontrolna(c: number[], t1: number[], t2: number[]): number {
  const s = (t: number[]) => t.reduce((x, w, i) => x + w * c[i], 0) % 11;
  const a = s(t1);
  return a < 10 ? a : s(t2) % 10;
}
/** ЕИК/БУЛСТАТ с контролна цифра: 9 знака, или 13 за клон. ЕГН (10) не минава. */
export function validenEik(s: string): boolean {
  if (!/^(\d{9}|\d{13})$/.test(s) || /^0+$/.test(s)) return false;
  const c = [...s].map(Number);
  if (kontrolna(c, [1, 2, 3, 4, 5, 6, 7, 8], [3, 4, 5, 6, 7, 8, 9, 10]) !== c[8]) return false;
  return s.length === 9 || kontrolna(c.slice(8), [2, 7, 3, 5], [4, 9, 5, 7]) === c[12];
}
/** Българският е BG + ЕИК; BG + 10 цифри носи ЕГН и не се вписва. Чуждият: само формата, истинската проверка е във VIES. */
export function validenDdsNomer(s: string): boolean {
  if (s.startsWith("BG")) return /^BG\d{9}$/.test(s) && validenEik(s.slice(2));
  return /^[A-Z]{2}[A-Z0-9+*]{2,12}$/.test(s) && /\d/.test(s);
}
/** Има ли в свободен текст истинско ЕГН (10 цифри, възможна дата и вярна контролна). */
export function imaEgn(s: string): boolean {
  return (s.match(/(?<!\d)\d{10}(?!\d)/g) ?? []).some((x) => {
    const c = [...x].map(Number);
    const mm = +x.slice(2, 4);
    const [g, m] = mm > 40 ? [2000, mm - 40] : mm > 20 ? [1800, mm - 20] : [1900, mm];
    if (!eData(`${g + +x.slice(0, 2)}-${String(m).padStart(2, "0")}-${x.slice(4, 6)}`)) return false;
    return ([2, 4, 8, 5, 10, 9, 7, 3, 6].reduce((a, w, i) => a + w * c[i], 0) % 11) % 10 === c[9];
  });
}

// ── Текстът ──────────────────────────────────────────────────────────────────

/** Знаците, които шрифтът на PDF-а (NotoSans) има. Проверени с fontkit на 24.12.2026. */
const IZVAN_SHRIFTA = /[^\n\u0020-\u007e\u00a0-\u017f\u0400-\u045f\u0490\u0491„“”‚‘’–—…•№€]/u;
/** Първият знак, който няма да излезе в PDF-а (емоджи, стрелка, отметка), или null. */
export const chuzhdZnak = (s: string): string | null => s.normalize("NFC").match(IZVAN_SHRIFTA)?.[0] ?? null;

function chistTekst(s: string, mnogoRedove: boolean): string {
  const redove = s.normalize("NFC").replace(/\r\n?/g, "\n").split("\n").map((r) => r.replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2060\ufeff]/g, " ").replace(/\s+/g, " ").trim()).filter(Boolean);
  return redove.join(mnogoRedove ? "\n" : " ");
}
function tekstGreshka(s: string, max: number): string | null {
  if (s.length > max) return `Най-много ${max} знака, а са ${s.length}`;
  const z = chuzhdZnak(s);
  if (z) return `Махни знака „${z}“, не излиза в PDF-а`;
  if (imaEgn(s)) return "Прилича на ЕГН. В договорите ЕГН не се вписва";
  return null;
}

// ── Полетата ─────────────────────────────────────────────────────────────────

const IMEIL = z.string().email();

/** Една стойност → изчистената или грешка. */
function pole(p: Pole, v: Stoinost): { v: Stoinost } | { greshka: string } {
  const s = typeof v === "string" ? v.trim() : v;
  const izvan = (n: number) => (p.min !== undefined && n < p.min ? `Най-малко ${p.min}` : p.max !== undefined && n > p.max ? `Най-много ${p.max}` : null);
  const ili = (g: string | null, x: Stoinost) => (g ? { greshka: g } : { v: x });
  switch (p.tip) {
    case "da_ne":
      return typeof s === "boolean" ? { v: s } : { greshka: "Избери да или не" };
    case "izbor":
      return p.izbor?.some((x) => x.v === String(s)) ? { v: String(s) } : { greshka: "Избери от списъка" };
    case "pari": {
      const c = vCentove(s);
      return c === null ? { greshka: "Впиши сума, например 1500 или 1500,50" } : ili(izvan(c / 100), c / 100);
    }
    case "chislo": {
      const n = typeof s === "number" ? s : /^\d+$/.test(String(s)) ? Number(s) : NaN;
      return Number.isSafeInteger(n) ? ili(izvan(n), n) : { greshka: "Впиши цяло число" };
    }
    case "data":
      return eData(s) ? { v: s } : { greshka: "Невалидна дата" };
    case "eik": {
      const x = String(s).replace(/\s/g, "");
      if (/^\d{10}$/.test(x)) return { greshka: "10 цифри е ЕГН. Впиши ЕИК или БУЛСТАТ с 9 или 13 цифри" };
      return ili(validenEik(x) ? null : "Невалиден ЕИК или БУЛСТАТ, провери цифрите", x);
    }
    case "dds_nomer": {
      const x = String(s).toUpperCase().replace(/[\s.-]/g, "");
      if (/^BG\d{10}$/.test(x)) return { greshka: "Този номер съдържа ЕГН. Остави полето празно, дава се само за фактурата" };
      return ili(validenDdsNomer(x) ? null : "Невалиден ДДС номер, започва с кода на държавата", x);
    }
    case "imeil": {
      const x = String(s).toLowerCase();
      return ili(IMEIL.safeParse(x).success && x.length <= (p.max ?? 160) ? null : "Невалиден имейл", x);
    }
    case "telefon": {
      const x = chistTekst(String(s), false);
      return ili(/^\+?[\d\s()/-]+$/.test(x) && x.replace(/\D/g, "").length >= 6 && x.length <= 30 ? null : "Невалиден телефон", x);
    }
    default: {
      const x = chistTekst(String(s), p.tip === "dalag_tekst");
      return ili(tekstGreshka(x, p.max ?? (p.tip === "dalag_tekst" ? 2000 : 200)), x);
    }
  }
}

/** Кодът на държавата в ДДС номера по VIES. Гърция е EL, а XI (Северна Ирландия) е само за стоки. */
const DDS_ES = new Set("AT BE BG CY CZ DE DK EE EL ES FI FR HR HU IE IT LT LU LV MT NL PL PT RO SE SI SK".split(" "));

/** Проверките между полетата, които важат и за собственика. */
function vrazki(o: Obrazec, d: Danni): Record<string, string> {
  const g: Record<string, string> = {};
  const plateno = vCentove(d.plateno_predi);
  if (plateno) {
    const obshto = obshtoZaPlashtane(o, d);
    if (obshto !== null && plateno > obshto) g.plateno_predi = `Не може да е повече от цялата цена с ДДС, ${pariCenta(obshto)}`;
    if (typeof d.plateno_predi_data === "string" && d.plateno_predi_data > denSofia()) g.plateno_predi_data = "Датата е в бъдещето. Вписва се само вече получено плащане";
  }
  const p = akademiaPrograma(d.programa);
  if (p) {
    if (d.garancia === "parvi_klient" && !p.garancia) g.garancia = "Тази гаранция е само за „Пари с AI“";
    if (!prazna(d.depozit) && (vCentove(d.depozit) ?? 0) >= p.cena * 100) g.depozit = "Депозитът трябва да е по-малък от цената";
    if (d.nachin_plashtane === "vnoski" && Number(d.broi_vnoski) > p.meseci) g.broi_vnoski = `Най-много ${p.meseci}, колкото са месеците на програмата`;
  }
  if (typeof d.klient_dds_nomer === "string") {
    const bg = d.klient_dds_nomer.startsWith("BG");
    if (d.klient_vid === "firma_es" && bg) g.klient_dds_nomer = "Фирма с български ДДС номер се вписва като българска";
    else if (d.klient_vid === "firma_es" && d.klient_dds_nomer.startsWith("GR")) g.klient_dds_nomer = "Гръцкият ДДС номер започва с EL, а не с GR";
    else if (d.klient_vid === "firma_es" && !DDS_ES.has(d.klient_dds_nomer.slice(0, 2))) g.klient_dds_nomer = "Номерът не е от държава в ЕС. За фирма извън ЕС избери друг вид клиент";
    if (typeof d.klient_eik === "string" && (!bg || d.klient_dds_nomer.slice(2) !== d.klient_eik.slice(0, 9))) g.klient_dds_nomer = "ДДС номерът не съвпада с ЕИК";
  }
  if (typeof d.vies_data === "string" && d.vies_data > denSofia()) g.vies_data = "Датата е в бъдещето";
  if (d.klient_vid === "firma_izvan_es" && typeof d.shema_plashtane === "string" && d.shema_plashtane !== "predvaritelno") g.shema_plashtane = "Извън ЕС: само 100 % предварително";
  return g;
}

/** Потребителят има закрила, която бизнес образците нямат: за него друг текст, а не същият с друго име. */
export const NYAMA_ZA_FL = "За физическо лице без ЕИК или БУЛСТАТ няма типов договор за тази услуга. Договорът се подготвя отделно от Ивайло.";

export interface Izchisteno {
  danni: DogovorDanni;
  /** ключ на поле или списък → какво да се оправи */
  greshki: Record<string, string>;
}

/** Изчиства и проверява. `chernova: true` пропуска празните задължителни полета, но не и грешните. */
export function pochisti(o: Obrazec, vhod: { poleta: Record<string, Stoinost>; spisaci?: Spisaci }, op: { chernova?: boolean } = {}): Izchisteno {
  const greshki: Record<string, string> = {};
  const d: Danni = {};
  const poznati = new Map(o.poleta.map((p) => [p.klyuch, p]));
  for (const k of Object.keys(vhod.poleta)) if (!poznati.has(k)) greshki[k] = "Непознато поле";

  // първо стойностите, после кое изобщо важи: условието може да сочи към поле по-надолу
  const losho: Record<string, string> = {};
  for (const p of o.poleta) {
    const v = vhod.poleta[p.klyuch];
    if (prazna(v)) continue;
    const r = pole(p, v);
    if ("v" in r) d[p.klyuch] = r.v;
    else if (p.klyuch === "klient_vid" && v === "fizichesko_lice") losho.klient_vid = NYAMA_ZA_FL;
    else losho[p.klyuch] = r.greshka;
  }
  for (let promyana = true; promyana; ) {
    promyana = false;
    for (const p of o.poleta) if (d[p.klyuch] !== undefined && !vyarno(p.ako, d)) promyana = delete d[p.klyuch];
  }
  for (const p of o.poleta) {
    if (!vyarno(p.ako, d)) continue;
    if (losho[p.klyuch]) greshki[p.klyuch] = losho[p.klyuch];
    else if (p.tip === "da_ne") d[p.klyuch] ??= false;
    else if (prazna(d[p.klyuch]) && !op.chernova && (typeof p.zadalzhitelno === "object" ? vyarno(p.zadalzhitelno, d) : p.zadalzhitelno)) greshki[p.klyuch] = "Попълни полето";
  }
  for (const [k, v] of Object.entries(vrazki(o, d))) greshki[k] ??= v;

  const spisaci: Spisaci = {};
  for (const k of VAVEDENI_SPISACI) {
    const redove = vhod.spisaci?.[k];
    const sp = o.spisaci.find((x) => x.klyuch === k);
    if (!sp) {
      if (redove?.length) greshki[k] = "Непознат списък";
      continue;
    }
    if (!vyarno(sp.ako, d)) continue;
    const chisti: SpisakRed[] = (redove ?? []).map((r) => ({ kakvo: chistTekst(r.kakvo, false), opisanie: chistTekst(r.opisanie, false) })).filter((r) => r.kakvo || r.opisanie);
    spisaci[k] = chisti;
    if (chisti.length > sp.max) greshki[k] = `Най-много ${sp.max} реда`;
    else if (!op.chernova && chisti.length < sp.min) greshki[k] = sp.min === 1 ? "Добави поне един ред" : `Добави поне ${sp.min} реда`;
    chisti.forEach((r, i) => {
      const g = r.kakvo ? (tekstGreshka(r.kakvo, 200) ?? tekstGreshka(r.opisanie, 600)) : "Липсва името";
      if (g) greshki[k] ??= `Ред ${i + 1}: ${g}`;
    });
  }
  return { danni: { poleta: d, spisaci }, greshki };
}

const redSchema = z.object({ kakvo: z.string().max(1000), opisanie: z.string().max(2000).default("") }).strict();
const vhodSchema = z
  .object({
    poleta: z.record(z.string().max(60), z.union([z.string().max(5000), z.number(), z.boolean(), z.null()])),
    spisaci: z.object({ obhvat: z.array(redSchema).max(60).optional(), kriterii: z.array(redSchema).max(60).optional() }).strict().default({}),
  })
  .strict();

/** Същото като zod схема за server action: успех → изчистените DogovorDanni, грешка → issue с path [ключа]. */
export function formaSchema(o: Obrazec, op: { chernova?: boolean } = {}) {
  return vhodSchema.transform((v, ctx): DogovorDanni => {
    const r = pochisti(o, v, op);
    for (const [k, message] of Object.entries(r.greshki)) ctx.addIssue({ code: "custom", path: [k], message });
    return r.danni;
  });
}

// ── Публичната страница ──────────────────────────────────────────────────────

const ime = z
  .string()
  .transform((s) => chistTekst(s, false))
  .pipe(z.string().min(5, "Впишете името си, както е в договора").max(120).refine((s) => !/[<>]/.test(s) && !chuzhdZnak(s) && /\p{L}.*\s.*\p{L}/u.test(s), "Впишете име и фамилия"));
const sha = z.string().regex(/^[0-9a-f]{64}$/);
const token = z.string().regex(/^[a-z2-9]{24,40}$/);

const dlazhnost = z
  .string()
  .default("")
  .transform((s) => chistTekst(s, false))
  .pipe(z.string().max(120).refine((s) => !/[<>]/.test(s) && !chuzhdZnak(s), "Непозволен знак"));
const saglasia = z.record(z.string().max(60), z.boolean());

/** Кодът се дава само срещу съгласието (чл. 13, ал. 4 ЗЕДЕУУ): името и отметките идват заедно с искането. */
export const kodSchema = z
  .object({ token, tekst_sha256: sha, ime, dlazhnost, saglasia, kachestvo: z.object({ vid: z.string().max(20), data: z.string().max(10).optional() }).strict().nullish() })
  .strict();

export const podpisSchema = z
  .object({
    token,
    tekst_sha256: sha,
    ime,
    dlazhnost,
    saglasia,
    kod: z
      .string()
      .transform((s) => s.replace(/[\s\u00a0-]/g, ""))
      .pipe(z.string().regex(/^\d{6}$/, "Кодът е от 6 цифри")),
  })
  .strict();

/** Клиентът не подписва („Има грешка в данните“, „Отказвам“). */
export const nePodpisvamSchema = z.object({ token, prichina: z.string().trim().max(1000).default("") }).strict();

/** Отказ на потребителя по чл. 52а ЗЗП: само име и имейл за потвърждението. Причина не се иска. */
export const otkazPotrebitelSchema = z.object({ token, ime, imeil: z.string().trim().toLowerCase().pipe(z.string().email().max(160)) }).strict();

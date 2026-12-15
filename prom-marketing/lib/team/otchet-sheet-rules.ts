/**
 * Синхронът „Отчет EOD“ ↔ таблицата на Рей (11.12.2026).
 * Таблицата: Google Sheet „EOD Tracker - Sezer, George and Teodor“, листовете „Setter EOD“ и „Closer EOD“.
 *
 * Ивайло: „да е 100% синхронизирана таблицата със CRM-а, оптимизирана и автоматизирана“ —
 * екипът да не пише два пъти. Google Apps Script-ът (scripts/eod-sinhron/Code.gs) на всеки
 * 15 минути праща листовете на CRM-а (POST /api/ekip/otchet-sheet) и прилага плана, който
 * CRM-ът връща. Цялото решаване е тук — чисто, без база, тествано; скриптът само чете и пише.
 *
 * Правилата:
 *  • Колоните се търсят по ИМЕТО на заглавието (ред 1), никога по позиция — Рей мести и добавя колони.
 *  • Клетка с формула не се пипа; колона с ARRAYFORMULA (или друга разливаща се формула) — цялата.
 *  • Числата (набирания, свързани, follow-up, записани; срещи, дошли, затворени, DQ): каквото
 *    човекът е написал в таблицата, това е (Ивайло, 15.12.2026: „каквото си пишат хората, това е“).
 *    Числото от бутоните влиза само в ПРАЗНА клетка или в клетка, в която още стои написаното от
 *    синхрона. Писаното на ръка се помни (`chisla`); ако стар синхрон го е презаписал, се връща.
 *    В „Дневник“ излиза числото на човека, а под него „от бутоните: N“.
 *  • Дописаното (съобщения, cash, revenue, оценка, възражения, трудности, бележки) е двупосочно,
 *    по полета, с памет на последното виждане (`h`), на последното съвпадение (`c`) и на
 *    написаното от синхрона (`n`):
 *      – променено в таблицата след последното внасяне → таблицата печели (влиза в CRM-а);
 *      – празна клетка (и „N/A“, „-“) никога не трие стойност в CRM-а;
 *      – CRM → таблицата: в празна клетка винаги; в непразна — само ако в нея е точно написаното
 *        от синхрона, или ако писаното на ръка е вече внесено, непипано оттогава, а CRM-ът е
 *        променен след последното им съвпадение (никое писано на ръка не се губи).
 *  • Всичко е идемпотентно: второ пускане не прави нов ред и не пише нищо.
 */
import type { DashChovek } from "./dashboard-types";
import {
  NULA_CLOSER,
  NULA_SETTER,
  PARI_MAX,
  SAOBSHTENIA_MAX,
  TEKST_MAX,
  addDays,
  eRabotenDen,
  imaRabotaC,
  imaRabotaS,
  parseSuma,
  validDay,
  type AvtoPeriod,
  type CloserAvto,
  type EodVid,
  type EodZapis,
  type SetterAvto,
  type TablicaChisla,
} from "./otchet-rules";

// ── Таблицата ───────────────────────────────────────────────────────────────

export const SHEET_ID = "1zuptDYgeCeL3-KFS7r48aU30HDmqsu-8Oy3hLyFY-cs";
/** „Данните започват на 11.12.2026 (без попълване назад)“ — листът „Settings“ на Рей. */
export const SHEET_START = "2026-12-11";
/** Колко дни назад синхронът пише в таблицата (внасянето от таблицата е за всеки ден от началото). */
export const SHEET_DNI = 35;
export const SHEET_LIST: Record<EodVid, string> = { setter: "Setter EOD", closer: "Closer EOD" };
/** created_by на отчет, създаден от таблицата. */
export const SHEET_AVTOR = "📄 Таблицата на Рей";

export type ChisloPole = keyof TablicaChisla;
export type ChovekPole = "messages" | "cash" | "revenue" | "rating" | "objections" | "struggles" | "notes";
export type Pole = "den" | "ime" | ChisloPole | ChovekPole | "showUp" | "kachestveni";

/** Числата от бутоните по вид — в този ред. */
export const CHISLA_NA: Record<EodVid, readonly ChisloPole[]> = {
  setter: ["nabirania", "vdignali", "followUp", "zapisani"],
  closer: ["sreshti", "dojdoha", "zatvoreni", "dq"],
};

/** Дописаното от човека по вид (съобщенията са само на сетъра, както във формата). */
export const CHOVEK_NA: Record<EodVid, readonly ChovekPole[]> = {
  setter: ["messages", "cash", "revenue", "rating", "objections", "struggles", "notes"],
  closer: ["cash", "revenue", "rating", "objections", "struggles", "notes"],
};

const TEKSTOVI: ReadonlySet<ChovekPole> = new Set(["objections", "struggles", "notes"]);

interface KolonaDef {
  pole: Pole;
  /** нормализираното заглавие точно */
  tochno?: readonly string[];
  /** или започва с (дума по дума) */
  nachalo?: readonly string[];
}

const KRAI: readonly KolonaDef[] = [
  { pole: "cash", tochno: ["cash collected", "cash"] },
  { pole: "revenue", tochno: ["revenue generated", "revenue"] },
  { pole: "rating", nachalo: ["daily rating", "rating"] },
  { pole: "objections", nachalo: ["objections", "възражения"] },
  { pole: "struggles", nachalo: ["struggles", "трудности"] },
  { pole: "notes", tochno: ["notes", "note", "бележки"] },
];

/** Заглавията на Рей → полетата (вкл. латинските му варианти). */
export const KOLONI: Record<EodVid, readonly KolonaDef[]> = {
  setter: [
    { pole: "den", tochno: ["date", "дата"] },
    { pole: "ime", tochno: ["name", "име"] },
    { pole: "nabirania", tochno: ["dials"] },
    { pole: "vdignali", tochno: ["people contacted", "contacted"] },
    { pole: "messages", tochno: ["messages sent", "messages"] },
    { pole: "followUp", tochno: ["follow ups", "followups", "follow up"] },
    { pole: "zapisani", tochno: ["calls booked"] },
    ...KRAI,
  ],
  closer: [
    { pole: "den", tochno: ["date", "дата"] },
    { pole: "ime", tochno: ["name", "име"] },
    { pole: "sreshti", tochno: ["calls booked"] },
    { pole: "dojdoha", tochno: ["showed up", "show ups", "shows"] },
    { pole: "zatvoreni", tochno: ["closed sets", "closed", "closes"] },
    ...KRAI,
    { pole: "showUp", nachalo: ["show up rate"] },
    { pole: "dq", tochno: ["dqs", "dq"] },
    { pole: "kachestveni", nachalo: ["qualified calls", "qualified"] },
  ],
};

/** „DQ's“ → „dqs“, „Daily Rating (1-10)“ → „daily rating 1 10“, „Follow-ups“ → „follow ups“. */
export function normZaglavie(s: unknown): string {
  return String(s ?? "")
    .toLocaleLowerCase("bg-BG")
    .replace(/[’'`]/g, "")
    .replace(/[^a-z0-9а-я]+/g, " ")
    .trim();
}

export type KartaKoloni = Partial<Record<Pole, number>>;

/** Заглавният ред → коя колона (от 0) е кое поле. Повторено заглавие → първото печели. */
export function kartaNaKolonite(zaglavia: readonly unknown[], vid: EodVid): { kol: KartaKoloni; dvoini: string[] } {
  const kol: KartaKoloni = {};
  const dvoini: string[] = [];
  zaglavia.forEach((z, i) => {
    const h = normZaglavie(z);
    if (!h) return;
    const def = KOLONI[vid].find((d) => d.tochno?.includes(h) || d.nachalo?.some((p) => h === p || h.startsWith(`${p} `)));
    if (!def) return;
    if (kol[def.pole] === undefined) kol[def.pole] = i;
    else dvoini.push(String(z));
  });
  return { kol, dvoini };
}

/** Формула, която разлива резултат надолу/встрани — колоната ѝ не се пипа цялата. */
const RAZLIVA = /\b(ARRAYFORMULA|FILTER|QUERY|SORTN?|UNIQUE|SEQUENCE|MAP|BYROW|BYCOL|MAKEARRAY|SCAN|IMPORTRANGE|SPLIT|FLATTEN|MMULT|TRANSPOSE|VSTACK|HSTACK|CHOOSECOLS|CHOOSEROWS|TOCOL|TOROW|WRAPROWS|WRAPCOLS|LAMBDA)\s*\(|\{/i;

/** Колоните (от 0), в които синхронът не пише изобщо: формула в заглавието или разливаща се формула в данните. */
export function kolonaSFormuli(zaglaviaF: readonly string[] | undefined, redove: ReadonlyArray<{ f: readonly string[] }>): Set<number> {
  const out = new Set<number>();
  (zaglaviaF ?? []).forEach((f, i) => {
    if (String(f ?? "").trim()) out.add(i);
  });
  for (const r of redove) {
    r.f.forEach((f, i) => {
      if (f && RAZLIVA.test(String(f))) out.add(i);
    });
  }
  return out;
}

// ── Имената: „George Mandazhiev“ ↔ „Джордж Мандаджиев“ ──────────────────────

const BG: Record<string, string> = {
  а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ж: "zh", з: "z", и: "i", й: "y", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p",
  р: "r", с: "s", т: "t", у: "u", ф: "f", х: "h", ц: "ts", ч: "ch", ш: "sh", щ: "sht", ъ: "a", ь: "y", ю: "yu", я: "ya", ѝ: "i",
  ё: "yo", ы: "y", э: "e",
};

/** Кирилица → латиница (обтекаемата система, като в паспорта). */
export function latinica(s: string): string {
  return [...String(s ?? "").toLocaleLowerCase("bg-BG")].map((ch) => BG[ch] ?? ch).join("");
}

/**
 * Свива изписванията до едно: „Mandazhiev“ = „Мандаджиев“ = „mandajiev“, „Ivaylo“ = „Ивайло“.
 * Само за сравняване — не се показва никъде.
 */
export function sgani(s: string): string {
  return latinica(s)
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/dzh|dj|zh|j/g, "j")
    .replace(/kh/g, "h")
    .replace(/tz|ts/g, "c")
    .replace(/ph/g, "f")
    .replace(/th/g, "t")
    .replace(/w/g, "v")
    .replace(/y/g, "i")
    .replace(/ck|q/g, "k")
    .replace(/x/g, "ks")
    .replace(/([a-z])\1+/g, "$1");
}

function tokeni(s: string): string[] {
  return sgani(s).split(/[^a-z0-9]+/).filter(Boolean);
}

/** Едно и също първо име, различно изписано (изричната таблица; добавяй тук). */
export const PSEVDONIMI: readonly (readonly string[])[] = [
  ["георги", "george", "джордж", "жоро", "жорка", "гошо", "georgy", "giorgi", "jorge"],
  ["теодор", "theodore", "тео", "teo", "theo"],
  ["ивайло", "ivaylo", "иво", "ivo"],
  ["сезер", "sezer"],
  ["ресан", "resan", "рей", "rey", "ray"],
  ["александър", "aleksandar", "alexander", "алекс", "alex", "сашо", "саша"],
  ["димитър", "dimitar", "dimitri", "митко", "митьо"],
  ["стефан", "stefan", "stephen", "steven", "стефчо"],
  ["иван", "ivan", "ваньо"],
  ["елена", "elena", "лена", "lena"],
  ["даниел", "daniel", "дани", "dani"],
  ["тодор", "todor", "тошо"],
  ["николай", "nikolay", "nikolai", "ники", "niki"],
];

const GRUPA = new Map<string, number>();
PSEVDONIMI.forEach((g, i) => g.forEach((ime) => GRUPA.set(sgani(ime), i)));

function grupa(tok: string): string {
  const g = GRUPA.get(tok);
  return g === undefined ? `t:${tok}` : `g:${g}`;
}

export type Sapostaviane = { key: string } | { greshka: "prazno" | "nepoznato" | "dvusmisleno" };

/**
 * Името от таблицата → човекът в CRM-а. Първото име трябва да е същото (или от една група
 * псевдоними); фамилиите — ако ги има и от двете страни — също. Само с първо име (CRM „Теодор“)
 * се приема единствено човек с ролята на листа (сетър / клоузър). Двама еднакво подходящи → нищо.
 */
export function sapostaviIme(ime: string, hora: readonly DashChovek[], vid: EodVid): Sapostaviane {
  const s = tokeni(ime);
  if (s.length === 0) return { greshka: "prazno" };
  const sF = grupa(s[0]);
  const sR = s.slice(1);
  const sila = (c: DashChovek): number => {
    let best = 0;
    for (const t of [tokeni(c.name), tokeni(c.key.replace(/[-_]+/g, " "))]) {
      if (t.length === 0 || grupa(t[0]) !== sF) continue;
      const cR = t.slice(1);
      if (sR.length > 0 && cR.length > 0) {
        if (sR.some((x) => cR.includes(x))) best = Math.max(best, 2);
      } else best = Math.max(best, 1);
    }
    return best;
  };
  const rolya = vid === "setter" ? "setter" : "sales";
  const sc = hora.map((c) => ({ c, s: sila(c) })).filter((x) => x.s > 0);
  const palni = sc.filter((x) => x.s === 2);
  const parvi = sc.filter((x) => x.s === 1 && x.c.role === rolya);
  for (const l of [palni.filter((x) => x.c.role === rolya), palni, parvi.filter((x) => x.c.active), parvi]) {
    if (l.length === 1) return { key: l[0].c.key };
    if (l.length > 1) return { greshka: "dvusmisleno" };
  }
  return { greshka: "nepoznato" };
}

/**
 * Имената от „Settings“ на Рей (там е падащият списък на колоната Name — пише се само име оттам)
 * → кой човек в CRM-а е всяко. Връща човек → името, както е в листа.
 */
export function imenaOtSettings(imena: readonly string[], hora: readonly DashChovek[], vid: EodVid): Map<string, string> {
  const out = new Map<string, string>();
  for (const ime of imena) {
    const t = String(ime ?? "").trim();
    if (!t) continue;
    const m = sapostaviIme(t, hora, vid);
    if ("key" in m && !out.has(m.key)) out.set(m.key, t);
  }
  return out;
}

// ── Клетките ────────────────────────────────────────────────────────────────

/** Стойност от getValues(): датите скриптът праща като { d: "YYYY-MM-DD" } (по часовата зона на таблицата). */
export type SheetStoinost = string | number | boolean | null | { d: string };

export interface SheetRedVhod {
  /** номерът на реда в листа (от 1; заглавието е 1) */
  red: number;
  /** getValues */
  v: readonly SheetStoinost[];
  /** getDisplayValues */
  d: readonly string[];
  /** getFormulas */
  f: readonly string[];
}

export interface SheetListVhod {
  zaglavia: readonly string[];
  zaglaviaF?: readonly string[];
  redove: readonly SheetRedVhod[];
  maxRed?: number;
}

/** „N/A“, „-“, „—“, „none“, „няма“ — празно. */
const NA = /^(n\s*\/?\s*a|n\.a\.?|none|nil|-+|—|–|\/|\.|x|няма|нищо|н\/а)$/i;

export function eNA(s: string): boolean {
  const t = s.trim();
  return !t || NA.test(t);
}

function tekstNa(v: SheetStoinost | undefined, d: string | undefined): string {
  if (typeof v === "string") return v;
  return String(d ?? "");
}

export interface Chislo {
  n: number | null;
  /** клетката има нещо, което не е число */
  greshka?: boolean;
}

/** Брой (набирания, срещи, съобщения…): цяло число ≥ 0; „N/A“/празно → null. */
export function parseBroi(v: SheetStoinost | undefined, d?: string): Chislo {
  if (typeof v === "number") {
    if (!Number.isFinite(v) || v < 0 || v > SAOBSHTENIA_MAX || Math.abs(v - Math.round(v)) > 1e-9) return { n: null, greshka: true };
    return { n: Math.round(v) };
  }
  const s = tekstNa(v, d).replace(/[\s ]/g, "");
  if (eNA(s)) return { n: null };
  if (!/^\d+$/.test(s)) return { n: null, greshka: true };
  const n = Number(s);
  return n <= SAOBSHTENIA_MAX ? { n } : { n: null, greshka: true };
}

/** Пари: „$0“, „0 €“, „1 200“, „$1,200.50“, число → сумата; „N/A“/празно → null. Валутата не се сменя. */
export function parsePari(v: SheetStoinost | undefined, d?: string): Chislo {
  if (typeof v === "number") {
    if (!Number.isFinite(v) || v < 0 || v > PARI_MAX) return { n: null, greshka: true };
    return { n: Math.round(v * 100) / 100 };
  }
  const s = tekstNa(v, d).trim();
  if (eNA(s)) return { n: null };
  const bez = s.replace(/us\$|\$|usd|€|eur|bgn|лв\.?|евро/gi, "").trim();
  if (eNA(bez)) return { n: null };
  const n = parseSuma(bez);
  if (n === null) return { n: null };
  if (Number.isNaN(n) || n < 0 || n > PARI_MAX) return { n: null, greshka: true };
  return { n: Math.round(n * 100) / 100 };
}

/** Оценка на деня 1–10: „7“, „7/10“, 7.5 → 8; извън 1–10 → грешка. */
export function parseOcenka(v: SheetStoinost | undefined, d?: string): Chislo {
  let x: number;
  if (typeof v === "number") x = v;
  else {
    const s = tekstNa(v, d).trim();
    if (eNA(s)) return { n: null };
    const m = s.match(/^(\d{1,2}(?:[.,]\d+)?)\s*(?:\/\s*10)?$/);
    if (!m) return { n: null, greshka: true };
    x = Number(m[1].replace(",", "."));
  }
  const r = Math.round(x);
  return Number.isFinite(x) && r >= 1 && r <= 10 ? { n: r } : { n: null, greshka: true };
}

/** Текст: „N/A“, „-“ → null; новите редове се пазят; до 2 000 знака (като формата). */
export function parseTekst(v: SheetStoinost | undefined, d?: string): string | null {
  const s = tekstNa(v, d).replace(/\r\n?/g, "\n").trim();
  if (eNA(s)) return null;
  return s.slice(0, TEKST_MAX);
}

// ── Датите ──────────────────────────────────────────────────────────────────

export type DataRezultat = { ok: true; den: string; tekst: boolean; popravena: boolean } | { ok: false; prichina: string };

const SERIAL_NULA = Date.UTC(1899, 11, 30);
const pad = (n: number | string) => String(n).padStart(2, "0");

/** „11.12.26“, „11.12.2026“, „2026-12-11“, „11/12/2026“ (ден първи, освен ако вторият е > 12), „11.12“ → ден. */
export function tekstKamDen(s: string, dnes: string): string | null {
  const t = s
    .trim()
    .replace(/\s*г\.?$/i, "")
    .replace(/\s+\d{1,2}:\d{2}(:\d{2})?$/, "")
    .trim();
  let m = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (m) return validDay(`${m[1]}-${pad(m[2])}-${pad(m[3])}`);
  m = t.match(/^(\d{1,2})([./-])(\d{1,2})\2(\d{2}|\d{4})\.?$/);
  if (m) {
    let den = Number(m[1]);
    let mes = Number(m[3]);
    if (m[2] === "/" && mes > 12 && den <= 12) [den, mes] = [mes, den];
    const g = m[4].length === 2 ? 2000 + Number(m[4]) : Number(m[4]);
    return validDay(`${g}-${pad(mes)}-${pad(den)}`);
  }
  m = t.match(/^(\d{1,2})\.(\d{1,2})\.?$/);
  if (m) return validDay(`${dnes.slice(0, 4)}-${pad(m[2])}-${pad(m[1])}`);
  return null;
}

/** Долната граница на прозореца за поправка на годината. */
function dolnaGranica(dnes: string): string {
  const d = addDays(dnes, -SHEET_DNI);
  return d > SHEET_START ? d : SHEET_START;
}

/**
 * Клетката „Date“ → денят. Дата в бъдещето (11.12.27 вместо 11.12.26) се поправя САМО ако
 * същият ден и месец в тази или миналата година влиза в прозореца [днес − 35 дни, днес];
 * иначе редът се пропуска с предупреждение. Преди 11.12.2026 (началото на таблицата) — пропуска се.
 * `tekst` = клетката е текст, не дата — отчетите на Рей (SUMIFS по дата) не я броят.
 */
export function parseSheetData(v: SheetStoinost | undefined, d: string | undefined, dnes: string): DataRezultat {
  let den: string | null = null;
  let tekst = false;
  if (v && typeof v === "object") den = validDay(v.d);
  else if (typeof v === "number" && v > 36526 && v < 73051) den = new Date(SERIAL_NULA + Math.floor(v) * 86_400_000).toISOString().slice(0, 10);
  else {
    const s = tekstNa(v ?? null, d).trim();
    if (!s) return { ok: false, prichina: "празна дата" };
    den = tekstKamDen(s, dnes);
    tekst = true;
  }
  if (!den) return { ok: false, prichina: "непозната дата" };
  if (den > dnes) {
    const md = den.slice(4);
    const g = Number(dnes.slice(0, 4));
    for (const y of [g, g - 1]) {
      const c = validDay(`${y}${md}`);
      if (c && c <= dnes && c >= dolnaGranica(dnes)) return { ok: true, den: c, tekst, popravena: true };
    }
    return { ok: false, prichina: "дата в бъдещето" };
  }
  if (den < SHEET_START) return { ok: false, prichina: "дата преди началото на таблицата (11.12.2026)" };
  return { ok: true, den, tekst, popravena: false };
}

/** „2026-12-11“ → „11.12.2026“ (форматът на колоната Date на Рей: dd.mm.yyyy). */
export function denZaRey(den: string): string {
  return `${den.slice(8, 10)}.${den.slice(5, 7)}.${den.slice(0, 4)}`;
}

// ── Хешът ───────────────────────────────────────────────────────────────────

/** Кратък стабилен отпечатък (два FNV-1a по 32 бита) — само за „същото ли е като преди“. */
export function hesh(v: unknown): string {
  const s = JSON.stringify(v === undefined ? null : v);
  let a = 0x811c9dc5;
  let b = 0xcbf29ce4;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    a = Math.imul(a ^ c, 0x01000193);
    b = Math.imul(b ^ c, 0x01000193) ^ (b >>> 15);
  }
  return (a >>> 0).toString(16).padStart(8, "0") + (b >>> 0).toString(16).padStart(8, "0");
}

export type ChovekStoinost = number | string | null;

/** Числата — до стотинка; текстовете — точно. */
export function ednakvi(a: ChovekStoinost | undefined, b: ChovekStoinost | undefined): boolean {
  const x = a ?? null;
  const y = b ?? null;
  if (x === null || y === null) return x === y;
  if (typeof x === "number" && typeof y === "number") return Math.abs(x - y) < 0.005;
  return String(x) === String(y);
}

// ── Прочитането на листа ────────────────────────────────────────────────────

export interface SheetRed {
  vid: EodVid;
  red: number;
  den: string;
  chovekKey: string;
  /** клетката Date е текст („11.12.26“) — отчетите на Рей не я броят */
  dataTekst: boolean;
  /** годината е поправена (11.12.27 → 11.12.2026) */
  dataPopravena: boolean;
  /** числата, както са в таблицата (null = празно/не е число) — само колоните, които ги има */
  chisla: Partial<Record<ChisloPole, number | null>>;
  /** дописаното, нормализирано (null = празно/„N/A“/невалидно) */
  poleta: Partial<Record<ChovekPole, ChovekStoinost>>;
  /** какво се вижда в клетката (за „празна ли е“ и за проверката преди писане) */
  displej: Partial<Record<Pole, string>>;
  /** в клетката има формула */
  formula: Partial<Record<Pole, boolean>>;
  /** отпечатъкът на реда (числа + дописано) — бързата проверка „променен ли е“ */
  hesh: string;
}

/** Ред само с име (без дата и без нищо друго) — „шаблонът“ на Рей; ползва се за първия нов ред на човека. */
export interface SheetShablon {
  red: number;
  chovekKey: string | null;
  displej: Partial<Record<Pole, string>>;
}

export interface SheetList {
  vid: EodVid;
  /** false — листът липсва или няма колони Date/Name: нищо не се внася и не се пише */
  ok: boolean;
  kol: KartaKoloni;
  /** колоните (от 0) с формули на Рей — не се пипат */
  blokirani: number[];
  redove: SheetRed[];
  shabloni: SheetShablon[];
  /** последният ред с нещо в него (1 = само заглавието) */
  posleden: number;
  preduprezhdenia: string[];
}

function prazenList(vid: EodVid, prichina: string): SheetList {
  return { vid, ok: false, kol: {}, blokirani: [], redove: [], shabloni: [], posleden: 1, preduprezhdenia: [`${SHEET_LIST[vid]}: ${prichina}`] };
}

/**
 * Листът, както го праща скриптът → редовете, по заглавията. Ред без дата, с непознато име или
 * повторение на вече видян ден+човек се пропуска с предупреждение (с номера на реда, без текстове).
 */
export function procetiList(vhod: SheetListVhod | null | undefined, vid: EodVid, hora: readonly DashChovek[], dnes: string): SheetList {
  if (!vhod) return prazenList(vid, "листът липсва");
  const { kol, dvoini } = kartaNaKolonite(vhod.zaglavia, vid);
  if (kol.den === undefined || kol.ime === undefined) return prazenList(vid, "няма колона Date или Name в ред 1");
  const ime = SHEET_LIST[vid];
  const pred: string[] = dvoini.map((z) => `${ime}: заглавието „${z}“ се повтаря — чете се първото`);
  const blok = kolonaSFormuli(vhod.zaglaviaF, vhod.redove);
  const poleta = Object.entries(kol) as Array<[Pole, number]>;
  const redove: SheetRed[] = [];
  const shabloni: SheetShablon[] = [];
  const vidyani = new Map<string, number>();
  let posleden = 1;

  for (const r of [...vhod.redove].sort((a, b) => a.red - b.red)) {
    const displej: Partial<Record<Pole, string>> = {};
    const formula: Partial<Record<Pole, boolean>> = {};
    for (const [p, i] of poleta) {
      displej[p] = String(r.d[i] ?? "");
      formula[p] = !!String(r.f[i] ?? "").trim();
    }
    // „Използван“ = нещо в колона без формули на Рей (празните редове под ARRAYFORMULA не броят).
    const izpolzvan = r.d.some((x, i) => !blok.has(i) && String(x ?? "").trim() !== "") || r.f.some((x, i) => !blok.has(i) && String(x ?? "").trim() !== "");
    if (!izpolzvan) continue;
    posleden = Math.max(posleden, r.red);

    const dI = kol.den;
    const nI = kol.ime;
    const dataPrazna = !String(r.d[dI] ?? "").trim() && (r.v[dI] === null || r.v[dI] === undefined || r.v[dI] === "");
    const imeT = String(r.d[nI] ?? "").trim();
    if (dataPrazna) {
      const drugo = poleta.some(([p, i]) => p !== "ime" && !blok.has(i) && String(r.d[i] ?? "").trim() !== "");
      if (!drugo && imeT) {
        const m = sapostaviIme(imeT, hora, vid);
        shabloni.push({ red: r.red, chovekKey: "key" in m ? m.key : null, displej });
      } else if (drugo) pred.push(`${ime} ред ${r.red}: без дата — пропуснат`);
      continue;
    }
    const data = parseSheetData(r.v[dI], r.d[dI], dnes);
    if (!data.ok) {
      pred.push(`${ime} ред ${r.red}: ${data.prichina} („${String(r.d[dI] ?? "").slice(0, 20)}“) — пропуснат`);
      continue;
    }
    if (data.popravena) pred.push(`${ime} ред ${r.red}: датата „${String(r.d[dI] ?? "").slice(0, 20)}“ е поправена на ${denZaRey(data.den)}`);
    if (!imeT) {
      pred.push(`${ime} ред ${r.red}: без име — пропуснат`);
      continue;
    }
    const m = sapostaviIme(imeT, hora, vid);
    if (!("key" in m)) {
      pred.push(`${ime} ред ${r.red}: ${m.greshka === "dvusmisleno" ? "името пасва на повече от един човек" : "името не е от екипа в CRM-а"} — пропуснат`);
      continue;
    }
    const k = `${data.den}|${m.key}`;
    const predi = vidyani.get(k);
    if (predi !== undefined) {
      pred.push(`${ime} ред ${r.red}: същият ден и човек като ред ${predi} — пропуснат`);
      continue;
    }
    vidyani.set(k, r.red);

    const chisla: SheetRed["chisla"] = {};
    for (const f of CHISLA_NA[vid]) {
      const i = kol[f];
      if (i === undefined) continue;
      const c = parseBroi(r.v[i], r.d[i]);
      if (c.greshka) pred.push(`${ime} ред ${r.red}: „${String(vhod.zaglavia[i] ?? "")}“ не е цяло число`);
      chisla[f] = c.n;
    }
    const dop: SheetRed["poleta"] = {};
    for (const f of CHOVEK_NA[vid]) {
      const i = kol[f];
      if (i === undefined) continue;
      if (TEKSTOVI.has(f)) {
        dop[f] = parseTekst(r.v[i], r.d[i]);
        continue;
      }
      const c = f === "messages" ? parseBroi(r.v[i], r.d[i]) : f === "rating" ? parseOcenka(r.v[i], r.d[i]) : parsePari(r.v[i], r.d[i]);
      if (c.greshka) pred.push(`${ime} ред ${r.red}: „${String(vhod.zaglavia[i] ?? "")}“ не се разбира — не се внася`);
      dop[f] = c.n;
    }
    redove.push({
      vid,
      red: r.red,
      den: data.den,
      chovekKey: m.key,
      dataTekst: data.tekst,
      dataPopravena: data.popravena,
      chisla,
      poleta: dop,
      displej,
      formula,
      hesh: hesh({ chisla, poleta: dop }),
    });
  }
  return { vid, ok: true, kol, blokirani: [...blok].sort((a, b) => a - b), redove, shabloni, posleden, preduprezhdenia: pred };
}

// ── Паметта на синхрона (ekip_eod_sheet) ────────────────────────────────────

export interface SheetSastoyanie {
  vid: EodVid;
  den: string;
  chovekKey: string;
  red: number | null;
  ime: string | null;
  /** отпечатъкът на реда при последното внасяне */
  sheetHash: string | null;
  /** всяко поле, както е видяно в таблицата при последното внасяне */
  h: Partial<Record<ChovekPole, string>>;
  /** стойността в CRM-а, когато полето за последно е било същото като в таблицата */
  c: Partial<Record<ChovekPole, string>>;
  /** каквото синхронът е написал в таблицата (за да не се внесе обратно като писано на ръка) */
  n: Partial<Record<Pole, string>>;
  /** числата, писани на ръка в таблицата */
  chisla: TablicaChisla;
}

export const kluch = (vid: EodVid, den: string, chovekKey: string) => `${vid}|${den}|${chovekKey}`;

/** Стойността на дописаното поле в CRM-а. */
export function crmPole(z: EodZapis | null | undefined, f: ChovekPole): ChovekStoinost {
  if (!z) return null;
  switch (f) {
    case "messages":
      return z.messagesSent;
    case "cash":
      return z.cash;
    case "revenue":
      return z.revenue;
    case "rating":
      return z.rating;
    case "objections":
      return z.objections;
    case "struggles":
      return z.struggles;
    case "notes":
      return z.notes ?? null;
  }
}

export interface Vnos {
  /** какво да се запише в отчета в CRM-а (само променените полета) */
  promeni: Partial<Record<ChovekPole, number | string>>;
  h: SheetSastoyanie["h"];
  chisla: TablicaChisla;
}

/**
 * Внасянето на един ред от таблицата. Поле влиза в CRM-а само ако в таблицата е променено след
 * последното внасяне, не е написаното от синхрона, не е празно и се различава от CRM-а.
 */
export function vnesiRed(r: SheetRed, zapis: EodZapis | null | undefined, base: SheetSastoyanie | null | undefined): Vnos {
  const h: Vnos["h"] = { ...(base?.h ?? {}) };
  const chisla: TablicaChisla = { ...(base?.chisla ?? {}) };
  const promeni: Vnos["promeni"] = {};
  const sashtiyat = !!base && base.sheetHash === r.hesh;
  for (const f of Object.keys(r.poleta) as ChovekPole[]) {
    const s = r.poleta[f] ?? null;
    const hs = hesh(s);
    const nepipano = !!base && (sashtiyat || hs === base.h[f] || hs === base.n[f]);
    if (!nepipano && s !== null && !ednakvi(s, crmPole(zapis, f))) promeni[f] = s;
    h[f] = hs;
  }
  if (!sashtiyat) {
    for (const f of Object.keys(r.chisla) as ChisloPole[]) {
      const n = r.chisla[f];
      if (n === null || n === undefined) continue;
      if (base && base.n[f] === hesh(n)) continue; // това е написаното от синхрона
      chisla[f] = n;
    }
  }
  return { promeni, h, chisla };
}

/** Записът след внасянето (за смятането на плана в същото пускане). */
export function sPromenite(zapis: EodZapis | null | undefined, r: { vid: EodVid; den: string; chovekKey: string; memberId?: string | null }, p: Vnos["promeni"]): EodZapis {
  const z: EodZapis = zapis
    ? { ...zapis }
    : { chovekKey: r.chovekKey, memberId: r.memberId ?? null, den: r.den, vid: r.vid, messagesSent: null, cash: null, revenue: null, rating: null, objections: null, struggles: null, createdBy: SHEET_AVTOR, updatedAt: null, notes: null, otTablicata: null };
  if (p.messages !== undefined) z.messagesSent = Number(p.messages);
  if (p.cash !== undefined) z.cash = Number(p.cash);
  if (p.revenue !== undefined) z.revenue = Number(p.revenue);
  if (p.rating !== undefined) z.rating = Number(p.rating);
  if (p.objections !== undefined) z.objections = String(p.objections);
  if (p.struggles !== undefined) z.struggles = String(p.struggles);
  if (p.notes !== undefined) z.notes = String(p.notes);
  return z;
}

/** Колоните в ekip_eod за всяко дописано поле. */
export const KOLONA_V_BAZATA: Record<ChovekPole, string> = {
  messages: "messages_sent",
  cash: "cash_collected",
  revenue: "revenue_generated",
  rating: "rating",
  objections: "objections",
  struggles: "struggles",
  notes: "notes",
};

// ── Какво казва CRM-ът (редовете за писане) ─────────────────────────────────

export interface CrmRed {
  vid: EodVid;
  den: string;
  chovekKey: string;
  /** името, както е в листа на Рей; null = човекът го няма в „Settings“ */
  ime: string | null;
  chisla: Partial<Record<ChisloPole, number>>;
  poleta: Partial<Record<ChovekPole, ChovekStoinost>>;
}

export function chislaOtAvto(vid: EodVid, a: SetterAvto | CloserAvto): Partial<Record<ChisloPole, number>> {
  const x = a as unknown as Record<string, number>;
  const out: Partial<Record<ChisloPole, number>> = {};
  for (const f of CHISLA_NA[vid]) out[f] = x[f] ?? 0;
  return out;
}

/**
 * Редовете, които CRM-ът иска да има в таблицата: ден × сетър/клоузър (ролята в CRM-а), с
 * числата от бутоните (същото смятане като „Дневник“ — avtoZaPeriod ден по ден) и дописаното.
 * Ред има: в ден с работа или отчет; в работен ден (пн–пт) преди днес — от първия ден с работа
 * в прозореца нататък, и с нули; и за всеки ден, за който редът вече го има в таблицата.
 * Днешният ред се появява чак когато има работа или отчет.
 */
export function crmRedove(a: {
  poDni: ReadonlyArray<{ den: string; avto: AvtoPeriod }>;
  zapisi: readonly EodZapis[];
  hora: readonly DashChovek[];
  dnes: string;
  imena: Record<EodVid, ReadonlyMap<string, string>>;
  vTablicata?: ReadonlySet<string>;
}): Record<EodVid, CrmRed[]> {
  const zap = new Map(a.zapisi.map((z) => [kluch(z.vid, z.den, z.chovekKey), z]));
  const dni = [...a.poDni].sort((x, y) => x.den.localeCompare(y.den));
  const out: Record<EodVid, CrmRed[]> = { setter: [], closer: [] };
  for (const vid of ["setter", "closer"] as const) {
    const rolya = vid === "setter" ? "setter" : "sales";
    const hora = a.hora.filter((c) => c.role === rolya);
    const avtoNa = (den: { avto: AvtoPeriod }, key: string): SetterAvto | CloserAvto =>
      vid === "setter" ? den.avto.setteri.find((r) => r.chovek.key === key)?.avto ?? NULA_SETTER : den.avto.closeri.find((r) => r.chovek.key === key)?.avto ?? NULA_CLOSER;
    const rabota = (av: SetterAvto | CloserAvto) => (vid === "setter" ? imaRabotaS(av as SetterAvto) : imaRabotaC(av as CloserAvto));
    for (const c of hora) {
      let parvi: string | null = null;
      for (const d of dni) {
        if (rabota(avtoNa(d, c.key)) || zap.has(kluch(vid, d.den, c.key))) {
          parvi = d.den;
          break;
        }
      }
      for (const d of dni) {
        const av = avtoNa(d, c.key);
        const k = kluch(vid, d.den, c.key);
        const z = zap.get(k) ?? null;
        const nuli = c.active && parvi !== null && d.den >= parvi && d.den < a.dnes && eRabotenDen(d.den);
        if (!(rabota(av) || z || a.vTablicata?.has(k) || nuli)) continue;
        const poleta: CrmRed["poleta"] = {};
        for (const f of CHOVEK_NA[vid]) poleta[f] = crmPole(z, f);
        out[vid].push({ vid, den: d.den, chovekKey: c.key, ime: a.imena[vid].get(c.key) ?? null, chisla: chislaOtAvto(vid, av), poleta });
      }
    }
    out[vid].sort((x, y) => x.den.localeCompare(y.den) || (x.ime ?? x.chovekKey).localeCompare(y.ime ?? y.chovekKey));
  }
  return out;
}

/** Колоните на Рей за GET (без формулите му: Show Up Rate и Qualified Calls ги смята листът). */
export const KOLONI_ZA_REY: Record<EodVid, ReadonlyArray<[Pole, string]>> = {
  setter: [
    ["den", "Date"],
    ["ime", "Name"],
    ["nabirania", "Dials"],
    ["vdignali", "People Contacted"],
    ["messages", "Messages Sent"],
    ["followUp", "Follow Ups"],
    ["zapisani", "Calls Booked"],
    ["cash", "Cash Collected"],
    ["revenue", "Revenue Generated"],
    ["rating", "Daily Rating (1-10)"],
    ["objections", "Objections Preventing Sets"],
    ["struggles", "Struggles/Help Needed"],
  ],
  closer: [
    ["den", "Date"],
    ["ime", "Name"],
    ["sreshti", "Calls Booked"],
    ["dojdoha", "Showed up"],
    ["zatvoreni", "Closed Sets"],
    ["cash", "Cash Collected"],
    ["revenue", "Revenue Generated"],
    ["rating", "Daily Rating (1-10)"],
    ["objections", "Objections Preventing Close"],
    ["struggles", "Struggles/Help Needed"],
    ["notes", "Notes"],
    ["dq", "DQ's"],
  ],
};

/** Един ред на CRM-а по колоните на Рей (за GET и за ръчна проверка). */
export function redZaRey(r: CrmRed, imeCrm: string): Record<string, string | number | null> {
  const out: Record<string, string | number | null> = {};
  for (const [p, zaglavie] of KOLONI_ZA_REY[r.vid]) {
    if (p === "den") out[zaglavie] = denZaRey(r.den);
    else if (p === "ime") out[zaglavie] = r.ime ?? imeCrm;
    else if ((CHISLA_NA[r.vid] as readonly string[]).includes(p)) out[zaglavie] = r.chisla[p as ChisloPole] ?? 0;
    else out[zaglavie] = r.poleta[p as ChovekPole] ?? null;
  }
  return out;
}

// ── Планът: какво да се пише в таблицата ────────────────────────────────────

export type PlanStoinost = string | number | { d: string };

export interface PlanKletka {
  red: number;
  /** колоната, от 1 (както в getRange) */
  kol: number;
  stoinost: PlanStoinost;
  /** какво трябва да се вижда в клетката точно преди писането; друго → някой я е пипнал, пропуска се */
  staro: string;
  pole: Pole;
}

export interface PlanNovRed {
  red: number;
  den: string;
  chovekKey: string;
  kletki: PlanKletka[];
}

export interface ListPlan {
  kletki: PlanKletka[];
  novi: PlanNovRed[];
}

export interface PlanRezultat {
  plan: ListPlan;
  /** ключ → поле → хеш на написаното (става `n` в паметта, ако скриптът може да пише) */
  napisano: Map<string, Partial<Record<Pole, string>>>;
  /** ключ → поле → хеш на стойността, когато таблицата и CRM-ът са еднакви (става `c`) */
  vSinhron: Map<string, Partial<Record<ChovekPole, string>>>;
  /** ключ → номерът на новия ред */
  noviRedove: Map<string, number>;
  preduprezhdenia: string[];
}

/** Текст, който започва с =, +, - или @, Google Sheets го чете като формула → апостроф отпред (не се вижда). */
export function bezopasenTekst(s: string): string {
  return /^[=+\-@]/.test(s) ? `'${s}` : s;
}

function zaKletka(f: ChovekPole, v: number | string): PlanStoinost {
  return TEKSTOVI.has(f) ? bezopasenTekst(String(v)) : v;
}

/**
 * Решава какво да се пише в един лист. `base` е паметта ПРЕДИ това пускане, `crm` — редовете
 * на CRM-а СЛЕД внасянето. Никога: клетка с формула, колона с формули на Рей, триене на ред,
 * празна стойност върху попълнена клетка.
 */
export function planZaLista(list: SheetList, crm: readonly CrmRed[], base: ReadonlyMap<string, SheetSastoyanie>, opcii: { popraviDati: boolean }): PlanRezultat {
  const rez: PlanRezultat = { plan: { kletki: [], novi: [] }, napisano: new Map(), vSinhron: new Map(), noviRedove: new Map(), preduprezhdenia: [] };
  if (!list.ok) return rez;
  const vid = list.vid;
  const blok = new Set(list.blokirani);
  const kol = list.kol;
  const mozhe = (p: Pole): number | null => {
    const i = kol[p];
    return i === undefined || blok.has(i) ? null : i + 1;
  };
  const zapomni = <T extends string>(m: Map<string, Partial<Record<T, string>>>, k: string, p: T, h: string) => {
    const x: Partial<Record<T, string>> = m.get(k) ?? {};
    x[p] = h;
    m.set(k, x);
  };
  const vTablicata = new Map(list.redove.map((r) => [kluch(vid, r.den, r.chovekKey), r]));
  const shabloni = [...list.shabloni];
  let posleden = list.posleden;

  for (const c of crm) {
    if (c.vid !== vid) continue;
    const k = kluch(vid, c.den, c.chovekKey);
    const r = vTablicata.get(k);

    if (r) {
      // ── Редът го има: поправя датата, допълва числата (само празното и своето) и дописаното.
      const kd = mozhe("den");
      if (opcii.popraviDati && kd && !r.formula.den && (r.dataTekst || r.dataPopravena)) {
        rez.plan.kletki.push({ red: r.red, kol: kd, stoinost: { d: c.den }, staro: r.displej.den ?? "", pole: "den" });
      }
      const b = base.get(k);
      for (const f of CHISLA_NA[vid]) {
        const kc = mozhe(f);
        if (!kc || r.formula[f]) continue;
        const sega = r.chisla[f] ?? null;
        const prazna = !(r.displej[f] ?? "").trim();
        // В клетката още стои точно написаното от синхрона → никой не я е пипал.
        const nashe = !prazna && sega !== null && !!b && b.n[f] === hesh(sega);
        // Писано на ръка → това е. Синхронът не го пипа.
        if (!prazna && !nashe) continue;
        // Човекът е писал число, а стар синхрон го е презаписал → връща се неговото.
        const rachno = b?.chisla[f];
        const iska = typeof rachno === "number" ? rachno : c.chisla[f] ?? 0;
        if (!prazna && sega === iska) continue;
        rez.plan.kletki.push({ red: r.red, kol: kc, stoinost: iska, staro: r.displej[f] ?? "", pole: f });
        zapomni(rez.napisano, k, f, hesh(iska));
      }
      for (const f of CHOVEK_NA[vid]) {
        const kc = mozhe(f);
        if (!kc || r.formula[f]) continue;
        const cv = c.poleta[f] ?? null;
        if (cv === null) continue; // CRM-ът няма какво да каже — таблицата не се трие
        const s = r.poleta[f] ?? null;
        if (ednakvi(s, cv)) {
          zapomni(rez.vSinhron, k, f, hesh(cv));
          continue;
        }
        const prazna = !(r.displej[f] ?? "").trim();
        const hs = hesh(s);
        // В клетката е точно написаното от синхрона → никой не я е пипал; CRM-ът е друг → следва CRM-а.
        const nashe = !!b && hs === b.n[f];
        // Писано на ръка, внесено и непипано оттогава, а CRM-ът е променен след последното им съвпадение.
        const nepipana = !!b && hs === b.h[f];
        const crmPromenen = !!b && b.c[f] !== undefined && hesh(cv) !== b.c[f];
        if (!(prazna || nashe || (nepipana && crmPromenen))) continue;
        rez.plan.kletki.push({ red: r.red, kol: kc, stoinost: zaKletka(f, cv), staro: r.displej[f] ?? "", pole: f });
        zapomni(rez.napisano, k, f, hesh(cv));
      }
      continue;
    }

    // ── Редът го няма: нов ред най-долу (или редът-шаблон с името на човека).
    if (!c.ime) {
      rez.preduprezhdenia.push(`${SHEET_LIST[vid]}: ${c.chovekKey} го няма в „Settings“ на Рей — редът за ${denZaRey(c.den)} не се добавя`);
      continue;
    }
    const kd = mozhe("den");
    const ki = mozhe("ime");
    if (!kd || !ki) {
      rez.preduprezhdenia.push(`${SHEET_LIST[vid]}: колоната Date или Name е с формула — нов ред не се добавя`);
      continue;
    }
    const shI = shabloni.findIndex((s) => s.chovekKey === c.chovekKey);
    const sh = shI >= 0 ? shabloni.splice(shI, 1)[0] : null;
    const red = sh ? sh.red : ++posleden;
    const staro = (p: Pole) => (sh ? sh.displej[p] ?? "" : "");
    const kletki: PlanKletka[] = [{ red, kol: kd, stoinost: { d: c.den }, staro: staro("den"), pole: "den" }];
    if (!sh || (sh.displej.ime ?? "").trim() !== c.ime) kletki.push({ red, kol: ki, stoinost: c.ime, staro: staro("ime"), pole: "ime" });
    for (const f of CHISLA_NA[vid]) {
      const kc = mozhe(f);
      if (!kc) continue;
      const v = c.chisla[f] ?? 0;
      kletki.push({ red, kol: kc, stoinost: v, staro: staro(f), pole: f });
      zapomni(rez.napisano, k, f, hesh(v));
    }
    for (const f of CHOVEK_NA[vid]) {
      const kc = mozhe(f);
      const v = c.poleta[f] ?? null;
      if (!kc || v === null) continue;
      kletki.push({ red, kol: kc, stoinost: zaKletka(f, v), staro: staro(f), pole: f });
      zapomni(rez.napisano, k, f, hesh(v));
    }
    rez.plan.novi.push({ red, den: c.den, chovekKey: c.chovekKey, kletki });
    rez.noviRedove.set(k, red);
  }
  return rez;
}

/**
 * Новата памет за един ключ: `h` и `chisla` от внасянето, `c` — където таблицата и CRM-ът са
 * еднакви, `n` — написаното (само ако скриптът наистина може да пише).
 */
export function novoSastoyanie(a: {
  vid: EodVid;
  den: string;
  chovekKey: string;
  base: SheetSastoyanie | null | undefined;
  red: SheetRed | null | undefined;
  vnos: Vnos | null | undefined;
  /** внасянето в базата се провали → паметта за `h` остава старата, за да се опита пак */
  vnosProvalen?: boolean;
  plan: PlanRezultat;
  mozhePishe: boolean;
  ime: string | null;
}): SheetSastoyanie {
  const k = kluch(a.vid, a.den, a.chovekKey);
  const b = a.base;
  const vnos = a.vnosProvalen ? null : a.vnos;
  const noviRed = a.plan.noviRedove.get(k);
  return {
    vid: a.vid,
    den: a.den,
    chovekKey: a.chovekKey,
    red: a.red?.red ?? (a.mozhePishe && noviRed !== undefined ? noviRed : b?.red ?? null),
    ime: a.ime ?? b?.ime ?? null,
    sheetHash: a.vnosProvalen ? b?.sheetHash ?? null : a.red?.hesh ?? b?.sheetHash ?? null,
    h: vnos?.h ?? b?.h ?? {},
    c: { ...(b?.c ?? {}), ...(a.plan.vSinhron.get(k) ?? {}) },
    n: a.mozhePishe ? { ...(b?.n ?? {}), ...(a.plan.napisano.get(k) ?? {}) } : b?.n ?? {},
    chisla: vnos?.chisla ?? b?.chisla ?? {},
  };
}

/** Има ли нещо за записване в паметта (за да не се пише същото на всеки 15 минути). */
export function sastoyanieRazlichno(a: SheetSastoyanie, b: SheetSastoyanie | null | undefined): boolean {
  if (!b) return true;
  const ed = (x: unknown, y: unknown) => JSON.stringify(x) === JSON.stringify(y);
  return a.red !== b.red || a.ime !== b.ime || a.sheetHash !== b.sheetHash || !ed(a.h, b.h) || !ed(a.c, b.c) || !ed(a.n, b.n) || !ed(a.chisla, b.chisla);
}

/** Ред от ekip_eod_sheet → паметта. */
export function sastoyanieOtReda(r: Record<string, unknown>): SheetSastoyanie | null {
  const vid = r.vid === "setter" || r.vid === "closer" ? r.vid : null;
  const den = validDay(typeof r.den === "string" ? r.den.slice(0, 10) : null);
  const key = typeof r.chovek_key === "string" ? r.chovek_key : "";
  if (!vid || !den || !key) return null;
  const obj = <T>(v: unknown): T => (v && typeof v === "object" && !Array.isArray(v) ? (v as T) : ({} as T));
  return {
    vid,
    den,
    chovekKey: key,
    red: typeof r.red === "number" ? r.red : null,
    ime: typeof r.ime === "string" ? r.ime : null,
    sheetHash: typeof r.sheet_hash === "string" ? r.sheet_hash : null,
    h: obj(r.h),
    c: obj(r.c),
    n: obj(r.n),
    chisla: obj(r.chisla),
  };
}

/** Паметта → ред за ekip_eod_sheet. */
export function sastoyanieZaBazata(s: SheetSastoyanie, now: Date): Record<string, unknown> {
  return {
    vid: s.vid,
    den: s.den,
    chovek_key: s.chovekKey,
    red: s.red,
    ime: s.ime,
    sheet_hash: s.sheetHash,
    h: s.h,
    c: s.c,
    n: s.n,
    chisla: s.chisla,
    updated_at: now.toISOString(),
  };
}

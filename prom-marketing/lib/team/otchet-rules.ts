/**
 * „Отчет EOD“ (/ekip/otchet, 11.12.2026) — таблицата на Рей („EOD Tracker“), вкарана в CRM-а.
 *
 * Хибрид: числата, които CRM-ът знае от бутоните (набирания, вдигнали, follow-up, записани,
 * срещи, дошли, DQ, сделки), идват сами — смятат се от СЪЩАТА функция като „Табло“
 * (buildDashboard), затова за същия човек и период са същите. Човекът дописва само това,
 * което CRM-ът не може да знае: съобщения, cash, revenue, оценка на деня, възражения, трудности
 * (таблица ekip_eod, lib/team/otchet.ts).
 *
 * Тук са само чистите правила, без база и без "server-only": формулите на Рей, категориите,
 * седмица/месец по София, присъдите, кой какво вижда и пише, проверката на формата, TSV-то.
 *
 * ⚠️ Формулите са на Рей, дословно, и знаменателите им са други от „Табло“:
 *   show-up = дошли ÷ срещи по график (в „Табло“: дошли ÷ (дошли + не дошли));
 *   close rate = затворени ÷ качествени (в „Табло“: сделки ÷ дошли). Това е нарочно.
 */
import { dayKey } from "@/lib/contacts/followup";
import { sofiaLocalToIso } from "./time";
import { shiftMonth } from "./po-dni-rules";
import { buildDashboard, dashPeriod, type DashVhod } from "./dashboard-rules";
import type { DashChovek, DashCloserRed, DashSetterRed } from "./dashboard-types";
import { isKonsultant, type TeamRole } from "./types";
import { KATEGORII_TRUDNOSTI, KATEGORII_VAZRAZHENIA, NEKATEGORIZIRANI, type OtchetKategoria } from "./otchet-kategorii";

// ── Изгледите ───────────────────────────────────────────────────────────────

export const OTCHET_VIDOVE = ["den", "sedmica", "mesec", "dnevnik"] as const;
export type OtchetVid = (typeof OTCHET_VIDOVE)[number];

export const OTCHET_VID_LABEL: Record<OtchetVid, string> = {
  den: "Моят ден",
  sedmica: "Седмица",
  mesec: "Месец",
  dnevnik: "Дневник",
};

/** В какво качество е отчетът: сетър (звъни) или клоузър (води срещи). */
export const EOD_VIDOVE = ["setter", "closer"] as const;
export type EodVid = (typeof EOD_VIDOVE)[number];

export const EOD_VID_LABEL: Record<EodVid, string> = { setter: "сетър", closer: "клоузър" };

/** Кой гледа. key = същият ключ като DashChovek.key (собственикът е „ivailo“). */
export type OtchetGledasht = { kind: "owner"; key: string } | { kind: "member"; key: string; role: TeamRole; org?: string | null };

/** Собственикът и мениджърите (без консултанта): виждат всичко, пишат на всеки. */
export function eShef(g: OtchetGledasht): boolean {
  if (g.kind === "owner") return true;
  return g.role === "manager" && !isKonsultant(g);
}

/** Сетърът попълва сетърския отчет, клоузърът — клоузърския; другите нямат свой вид. */
export function vidZaRolya(role: TeamRole): EodVid | null {
  if (role === "setter") return "setter";
  if (role === "sales") return "closer";
  return null;
}

type Param = string | string[] | null | undefined;
const one = (v: Param): string => (Array.isArray(v) ? v[0] ?? "" : v ?? "").trim();

/** ?vid= → изгледът. Без него: сетър и клоузър кацат на „Моят ден“, останалите — на „Седмица“. */
export function parseOtchetVid(v: Param, g: OtchetGledasht): OtchetVid {
  const s = one(v);
  if ((OTCHET_VIDOVE as readonly string[]).includes(s)) return s as OtchetVid;
  return g.kind === "member" && vidZaRolya(g.role) ? "den" : "sedmica";
}

export function parseEodVid(v: Param): EodVid | null {
  const s = one(v);
  return s === "setter" || s === "closer" ? s : null;
}

// ── Дните по София ──────────────────────────────────────────────────────────

const DAY_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MONTH_RE = /^(\d{4})-(\d{2})$/;
const MESECI_KRATKO = ["яну", "фев", "мар", "апр", "май", "юни", "юли", "авг", "сеп", "окт", "ное", "дек"];
const MESECI = ["януари", "февруари", "март", "април", "май", "юни", "юли", "август", "септември", "октомври", "ноември", "декември"];
const DNI_KRATKO = ["нд", "пн", "вт", "ср", "чт", "пт", "сб"];

export function addDays(key: string, n: number): string {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

export function validDay(v: Param): string | null {
  const s = one(v);
  if (!DAY_RE.test(s)) return null;
  return addDays(s, 0) === s ? s : null;
}

function weekday(key: string): number {
  return new Date(`${key}T12:00:00Z`).getUTCDay();
}

/** Понеделникът на седмицата на деня (седмицата е пн–нд, както в листа на Рей). */
export function mondayOf(key: string): string {
  return addDays(key, -((weekday(key) + 6) % 7));
}

/** Пн–пт. */
export function eRabotenDen(key: string): boolean {
  const w = weekday(key);
  return w >= 1 && w <= 5;
}

/** Денят по София. */
export function dnesSofia(now: Date): string {
  return dayKey(now);
}

/** Часът по София (0–23). */
export function chasSofia(now: Date): number {
  return Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Sofia", hour: "2-digit", hourCycle: "h23" }).format(now));
}

/** Полунощ по София → ms (вярно и в дните на смяната на часа). */
function polunosht(key: string): number {
  const iso = sofiaLocalToIso(`${key}T00:00`);
  return iso ? Date.parse(iso) : Date.parse(`${key}T00:00:00Z`);
}

/** Прозорецът [от, до] на цели дни по София в ms (до е включително). */
export function prozorecMs(ot: string, doD: string): { from: number; to: number } {
  return { from: polunosht(ot), to: polunosht(addDays(doD, 1)) - 1 };
}

/** „чт 11.12“ */
export function denLabel(key: string): string {
  const [, m, d] = key.split("-");
  return `${DNI_KRATKO[weekday(key)]} ${d}.${m}`;
}

function kratko(key: string): string {
  const [, m, d] = key.split("-").map(Number);
  return `${d} ${MESECI_KRATKO[m - 1]}`;
}

export interface OtchetSedmica {
  /** понеделникът */
  ot: string;
  /** неделята */
  do: string;
  /** докъдето има смисъл да се смята: неделята или днес, ако седмицата е тази */
  doDnes: string;
  /** седемте дни пн–нд */
  dni: string[];
  /** „8 – 14 дек“, „29 дек – 4 яну 2027“ */
  label: string;
  tazi: boolean;
  predishna: string;
  /** null — следващата седмица още не е започнала */
  sledvashta: string | null;
}

/** ?s= (който и да е ден от седмицата) → седмицата пн–нд; бъдеще или боклук → тази седмица. */
export function sedmicaOt(v: Param, now: Date): OtchetSedmica {
  const dnes = dnesSofia(now);
  const taziPn = mondayOf(dnes);
  const den = validDay(v);
  const ot = den && den <= dnes ? mondayOf(den) : taziPn;
  const doD = addDays(ot, 6);
  const dni = Array.from({ length: 7 }, (_, i) => addDays(ot, i));
  const godina = dnes.slice(0, 4);
  const yr = (k: string) => (k.slice(0, 4) === godina ? "" : ` ${k.slice(0, 4)}`);
  const label =
    ot.slice(0, 7) === doD.slice(0, 7) ? `${Number(ot.slice(8))} – ${kratko(doD)}${yr(doD)}` : `${kratko(ot)}${ot.slice(0, 4) === doD.slice(0, 4) ? "" : yr(ot)} – ${kratko(doD)}${yr(doD)}`;
  const sled = addDays(ot, 7);
  return { ot, do: doD, doDnes: doD < dnes ? doD : dnes, dni, label, tazi: ot === taziPn, predishna: addDays(ot, -7), sledvashta: sled <= dnes ? sled : null };
}

export interface OtchetMesec {
  /** „2026-12“ */
  mesec: string;
  ot: string;
  do: string;
  doDnes: string;
  /** „декември 2026“ */
  label: string;
  tozi: boolean;
  predishen: string;
  predishenLabel: string;
  predishenOt: string;
  predishenDo: string;
  /**
   * Докъде се смята предишният месец в сравнението: за завършен месец — до края му; за текущия —
   * до същия ден (1–11 дек срещу 1–11 ное), иначе непълният месец винаги изглежда „по-зле“.
   */
  predishenDoSravni: string;
  sledvasht: string | null;
}

function posledenDen(mesec: string): string {
  const [y, m] = mesec.split("-").map(Number);
  return `${mesec}-${String(new Date(Date.UTC(y, m, 0)).getUTCDate()).padStart(2, "0")}`;
}

export function mesecLabel(mesec: string): string {
  return `${MESECI[Number(mesec.slice(5, 7)) - 1]} ${mesec.slice(0, 4)}`;
}

/** ?m=YYYY-MM → месецът; бъдеще или боклук → този месец. */
export function mesecOt(v: Param, now: Date): OtchetMesec {
  const dnes = dnesSofia(now);
  const tozi = dnes.slice(0, 7);
  const s = one(v);
  const ok = MONTH_RE.test(s) && Number(s.slice(5, 7)) >= 1 && Number(s.slice(5, 7)) <= 12 && s <= tozi;
  const mesec = ok ? s : tozi;
  const doD = posledenDen(mesec);
  const predishen = shiftMonth(mesec, -1);
  const sled = shiftMonth(mesec, 1);
  const doDnes = doD < dnes ? doD : dnes;
  const pKrai = posledenDen(predishen);
  const sashtiyaDen = `${predishen}-${doDnes.slice(8, 10)}`;
  const predishenDoSravni = mesec === tozi && sashtiyaDen < pKrai ? sashtiyaDen : pKrai;
  return {
    mesec,
    ot: `${mesec}-01`,
    do: doD,
    doDnes,
    label: mesecLabel(mesec),
    tozi: mesec === tozi,
    predishen,
    predishenLabel: mesecLabel(predishen),
    predishenOt: `${predishen}-01`,
    predishenDo: pKrai,
    predishenDoSravni,
    sledvasht: sled <= tozi ? sled : null,
  };
}

/** Дните, от които сетър/клоузър избира в „Моят ден“: днес и 7 назад. */
export const DNI_NAZAD = 7;

export function dniZaIzbor(dnes: string): string[] {
  return Array.from({ length: DNI_NAZAD + 1 }, (_, i) => addDays(dnes, -i));
}

// ── Формулите на Рей ────────────────────────────────────────────────────────

/** a ÷ b в проценти (закръглено). Делене на 0 → null („—“); над 100 % → null (както в „Табло“). */
export function delPct(a: number | null, b: number | null): number | null {
  if (a === null || b === null || !(b > 0) || a < 0) return null;
  if (a > b) return null;
  return Math.round((a / b) * 100);
}

/** Средно на дошла среща: сума ÷ брой. Делене на 0 или скрита сума → null. */
export function sredno(suma: number | null, broi: number): number | null {
  if (suma === null || !(broi > 0)) return null;
  return Math.round((suma / broi) * 100) / 100;
}

// ── Категориите ─────────────────────────────────────────────────────────────

function malki(s: string): string {
  return s.toLocaleLowerCase("bg-BG");
}

/** Ключовете на категориите, чиито думи коментарът съдържа ([] = некатегоризиран). */
export function kategoriiNa(text: string | null | undefined, kategorii: readonly OtchetKategoria[]): string[] {
  const t = malki((text ?? "").trim());
  if (!t) return [];
  return kategorii.filter((k) => k.dumi.split("|").some((d) => d && t.includes(malki(d)))).map((k) => k.key);
}

export interface KlasaciaRed {
  key: string;
  label: string;
  broi: number;
}

export interface Klasacia {
  /** категориите с поне едно споменаване, от най-честата; равните — в реда на листа */
  redove: KlasaciaRed[];
  nekategorizirani: number;
  /** колко непразни коментара */
  komentari: number;
}

export function klasacia(texts: ReadonlyArray<string | null | undefined>, kategorii: readonly OtchetKategoria[]): Klasacia {
  const broi = new Map<string, number>();
  let nek = 0;
  let komentari = 0;
  for (const t of texts) {
    if (!(t ?? "").trim()) continue;
    komentari += 1;
    const k = kategoriiNa(t, kategorii);
    if (k.length === 0) nek += 1;
    for (const key of k) broi.set(key, (broi.get(key) ?? 0) + 1);
  }
  const redove = kategorii
    .map((k, i) => ({ key: k.key, label: k.label, broi: broi.get(k.key) ?? 0, i }))
    .filter((r) => r.broi > 0)
    .sort((a, b) => b.broi - a.broi || a.i - b.i)
    .map(({ key, label, broi: b }) => ({ key, label, broi: b }));
  return { redove, nekategorizirani: nek, komentari };
}

export const KATEGORII = { vazr: KATEGORII_VAZRAZHENIA, trud: KATEGORII_TRUDNOSTI } as const;
export { NEKATEGORIZIRANI };

// ── Записът (ekip_eod) ──────────────────────────────────────────────────────

/** Един ден на един човек в едно качество — каквото е дописал сам. */
export interface EodZapis {
  chovekKey: string;
  memberId: string | null;
  den: string;
  vid: EodVid;
  /** само сетър */
  messagesSent: number | null;
  cash: number | null;
  revenue: number | null;
  rating: number | null;
  objections: string | null;
  struggles: string | null;
  createdBy: string | null;
  updatedAt: string | null;
  /** колоната „Notes“ на Рей — идва само от таблицата (синхронът, lib/team/otchet-sheet-rules.ts) */
  notes?: string | null;
  /** кога таблицата на Рей за последно е променила този отчет; null = никога („📄 от таблицата“) */
  otTablicata?: string | null;
}

/**
 * Числата, писани НА РЪКА в таблицата на Рей (Calls Booked, Showed up…) — пазят се само за
 * „Дневник“: каквото човекът е написал, това е (15.12.2026); под него стои „от бутоните: N“.
 */
export type TablicaChisla = Partial<Record<"nabirania" | "vdignali" | "followUp" | "zapisani" | "sreshti" | "dojdoha" | "zatvoreni" | "dq", number>>;

/** Ред от базата → запис; непознатото → null. */
export function zapisOtReda(r: Record<string, unknown>): EodZapis | null {
  const den = validDay(typeof r.den === "string" ? r.den.slice(0, 10) : null);
  const vid = parseEodVid(typeof r.vid === "string" ? r.vid : null);
  const key = typeof r.chovek_key === "string" ? r.chovek_key : "";
  if (!den || !vid || !key) return null;
  const num = (v: unknown): number | null => {
    if (v === null || v === undefined || v === "") return null;
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
  };
  const txt = (v: unknown): string | null => (typeof v === "string" && v.trim() ? v.trim() : null);
  return {
    chovekKey: key,
    memberId: typeof r.member_id === "string" ? r.member_id : null,
    den,
    vid,
    messagesSent: num(r.messages_sent),
    cash: num(r.cash_collected),
    revenue: num(r.revenue_generated),
    rating: num(r.rating),
    objections: txt(r.objections),
    struggles: txt(r.struggles),
    createdBy: txt(r.created_by),
    updatedAt: typeof r.updated_at === "string" ? r.updated_at : null,
    notes: txt(r.notes),
    otTablicata: typeof r.sheet_synced_at === "string" ? r.sheet_synced_at : null,
  };
}

export const TEKST_MAX = 2000;
export const PARI_MAX = 10_000_000;
export const SAOBSHTENIA_MAX = 10_000;

/** „1 200,50 €“ / „1200.5“ / „1,200“ → 1200.5; празно → null; неразбираемо → NaN. */
export function parseSuma(v: unknown): number | null {
  if (v === null || v === undefined) return null;
  let s = String(v).replace(/[€\s ]/g, "").replace(/(eur|евро|лв\.?)$/i, "");
  if (!s) return null;
  // „1.200,50“ и „1,200.50“: последният знак е десетичният, другите са хилядни.
  const lastDot = s.lastIndexOf(".");
  const lastComma = s.lastIndexOf(",");
  if (lastDot >= 0 && lastComma >= 0) {
    const dec = lastDot > lastComma ? "." : ",";
    const hil = dec === "." ? "," : ".";
    s = s.split(hil).join("").replace(dec, ".");
  } else if (lastComma >= 0) {
    // „1,200“ (хиляди) или „12,5“ (десетични): три цифри след запетаята и само една запетая → хиляди.
    const parts = s.split(",");
    s = parts.length === 2 && parts[1].length === 3 && parts[0].length > 0 && !s.startsWith("-") ? parts.join("") : s.replace(/,/g, ".");
  }
  if (!/^-?\d+(\.\d+)?$/.test(s)) return Number.NaN;
  return Number(s);
}

export interface EodForma {
  chovekKey: string;
  vid: EodVid;
  den: string;
  messagesSent: number | null;
  cash: number | null;
  revenue: number | null;
  rating: number | null;
  objections: string | null;
  struggles: string | null;
}

/** Проверката на формата: числата са неотрицателни, оценката е 1–10, текстовете са до 2 000 знака. */
export function proveriEod(raw: Record<string, unknown>): { ok: true; value: EodForma } | { ok: false; error: string } {
  const chovekKey = String(raw.kto ?? "").trim();
  if (!/^[a-z0-9][a-z0-9_-]{0,80}$/i.test(chovekKey)) return { ok: false, error: "Непознат човек. Опресни страницата." };
  const vid = parseEodVid(String(raw.tip ?? ""));
  if (!vid) return { ok: false, error: "Избери дали отчетът е за звънене или за срещи." };
  const den = validDay(String(raw.den ?? ""));
  if (!den) return { ok: false, error: "Непознат ден. Опресни страницата." };

  let rating: number | null = null;
  const rs = String(raw.rating ?? "").trim();
  if (rs) {
    const r = Number(rs);
    if (!Number.isInteger(r) || r < 1 || r > 10) return { ok: false, error: "Оценката на деня е от 1 до 10." };
    rating = r;
  }

  let messagesSent: number | null = null;
  if (vid === "setter") {
    const ms = String(raw.messages ?? "").trim();
    if (ms) {
      const m = Number(ms.replace(/\s/g, ""));
      if (!Number.isInteger(m) || m < 0) return { ok: false, error: "Съобщенията са цяло число, 0 или повече." };
      if (m > SAOBSHTENIA_MAX) return { ok: false, error: "Съобщенията изглеждат твърде много. Провери числото." };
      messagesSent = m;
    }
  }

  const pari = (v: unknown, ime: string): { ok: true; n: number | null } | { ok: false; error: string } => {
    const n = parseSuma(v);
    if (n === null) return { ok: true, n: null };
    if (Number.isNaN(n)) return { ok: false, error: `${ime}: напиши сума с цифри, напр. 1200 или 1 200,50.` };
    if (n < 0) return { ok: false, error: `${ime} не може да е отрицателно.` };
    if (n > PARI_MAX) return { ok: false, error: `${ime} изглежда твърде голямо. Провери сумата.` };
    return { ok: true, n: Math.round(n * 100) / 100 };
  };
  const c = pari(raw.cash, "Cash");
  if (!c.ok) return c;
  const rv = pari(raw.revenue, "Revenue");
  if (!rv.ok) return rv;

  const tekst = (v: unknown): string | null => {
    const s = String(v ?? "").replace(/\r\n/g, "\n").trim();
    return s ? s.slice(0, TEKST_MAX) : null;
  };
  return {
    ok: true,
    value: { chovekKey, vid, den, messagesSent, cash: c.n, revenue: rv.n, rating, objections: tekst(raw.objections), struggles: tekst(raw.struggles) },
  };
}

/**
 * Може ли да пише този отчет. null = може; иначе — грешката за екрана.
 * Собственикът и мениджърът — на всеки, за всеки ден до днес. Сетърът и клоузърът — само своя,
 * за днес и до 7 дни назад, и само в своето качество (който няма роля сетър/клоузър — в което и да е).
 */
export function mozheDaPishe(g: OtchetGledasht, f: Pick<EodForma, "chovekKey" | "vid" | "den">, dnes: string): string | null {
  if (f.den > dnes) return "Отчет за ден, който още не е дошъл, не може.";
  if (eShef(g)) return null;
  if (g.kind !== "member") return null;
  if (isKonsultant(g)) return "Профилът ти е само за преглед.";
  if (f.chovekKey !== g.key) return "Можеш да попълваш само своя отчет.";
  if (f.den < addDays(dnes, -DNI_NAZAD)) return `Своя отчет можеш да попълниш до ${DNI_NAZAD} дни назад. За по-стар ден пиши на мениджъра.`;
  const moi = vidZaRolya(g.role);
  if (moi && moi !== f.vid) return moi === "setter" ? "Ти попълваш отчета за звънене." : "Ти попълваш отчета за срещите.";
  return null;
}

/** Оценката на деня и двата текста: собственикът, мениджърите и самият автор. */
export function vizhdaTekst(g: OtchetGledasht, avtorKey: string): boolean {
  return eShef(g) || g.key === avtorKey;
}

// ── Автоматичните числа (от бутоните, като в „Табло“) ───────────────────────

export interface SetterAvto {
  nabirania: number;
  vdignali: number;
  followUp: number;
  zapisani: number;
}

/**
 * Клоузърът по Рей. sreshti = Calls Booked: срещите му с МИНАЛ час в периода без отменените и
 * преместените (дошли + не дошли + без отбелязан изход). dojdoha = Showed up. kachestveni = дошли − DQ.
 */
export interface CloserAvto {
  sreshti: number;
  dojdoha: number;
  neDoshli: number;
  bezIzhod: number;
  dq: number;
  kachestveni: number;
  zatvoreni: number;
  /** стойността на сделките в €; null = гледащият не вижда парите на човека */
  stoinost: number | null;
}

export function setterAvto(r: Pick<DashSetterRed, "nabirania" | "vdignali" | "followUp" | "zapisani">): SetterAvto {
  return { nabirania: r.nabirania, vdignali: r.vdignali, followUp: r.followUp, zapisani: r.zapisani };
}

export function closerAvto(r: Pick<DashCloserRed, "provedeni" | "neDoshli" | "bezIzhod" | "dq" | "sdelki" | "stoinost">): CloserAvto {
  return {
    sreshti: r.provedeni + r.neDoshli + r.bezIzhod,
    dojdoha: r.provedeni,
    neDoshli: r.neDoshli,
    bezIzhod: r.bezIzhod,
    dq: r.dq,
    kachestveni: Math.max(0, r.provedeni - r.dq),
    zatvoreni: r.sdelki,
    stoinost: r.stoinost,
  };
}

export const NULA_SETTER: SetterAvto = { nabirania: 0, vdignali: 0, followUp: 0, zapisani: 0 };
export const NULA_CLOSER: CloserAvto = { sreshti: 0, dojdoha: 0, neDoshli: 0, bezIzhod: 0, dq: 0, kachestveni: 0, zatvoreni: 0, stoinost: 0 };

export interface AvtoPeriod {
  setteri: Array<{ chovek: DashChovek; avto: SetterAvto }>;
  closeri: Array<{ chovek: DashChovek; avto: CloserAvto }>;
}

/**
 * Автоматичните числа за дните [ot, do] — buildDashboard със „Свой период“ ?ot=&do=,
 * т.е. точно редовете от „Дневен отчет · звънене/срещи (EOD)“ в „Табло“ за същия период.
 */
export function avtoZaPeriod(vhod: DashVhod, ot: string, doD: string, now: Date, vizhdaPari: (c: DashChovek) => boolean): AvtoPeriod {
  const d = buildDashboard(vhod, { period: dashPeriod({ ot, do: doD, now }), now, vizhdaPari });
  return {
    setteri: d.setteri.map((r) => ({ chovek: r.chovek, avto: setterAvto(r) })),
    closeri: d.closeri.map((r) => ({ chovek: r.chovek, avto: closerAvto(r) })),
  };
}

// ── Редовете на седмицата и месеца ──────────────────────────────────────────

export interface SetterRed {
  chovek: DashChovek | null;
  nabirania: number;
  vdignali: number;
  followUp: number;
  saobshtenia: number;
  zapisani: number;
  /** записани ÷ свързани */
  bookingRate: number | null;
  /** колко дни е попълнил */
  otcheti: number;
}

export interface CloserRed {
  chovek: DashChovek | null;
  sreshti: number;
  dojdoha: number;
  /** дошли ÷ срещи по график */
  showUp: number | null;
  dq: number;
  kachestveni: number;
  zatvoreni: number;
  /** затворени ÷ качествени */
  closeRate: number | null;
  /** null = не вижда парите на човека */
  cash: number | null;
  revenue: number | null;
  avgCash: number | null;
  avgRevenue: number | null;
  /** cash ÷ revenue */
  cashVsRevenue: number | null;
  bezIzhod: number;
  otcheti: number;
}

function setterIzBroiki(chovek: DashChovek | null, a: SetterAvto, saobshtenia: number, otcheti: number): SetterRed {
  return { chovek, ...a, saobshtenia, bookingRate: delPct(a.zapisani, a.vdignali), otcheti };
}

function closerIzBroiki(chovek: DashChovek | null, a: Omit<CloserAvto, "stoinost">, cash: number | null, revenue: number | null, otcheti: number): CloserRed {
  return {
    chovek,
    sreshti: a.sreshti,
    dojdoha: a.dojdoha,
    showUp: delPct(a.dojdoha, a.sreshti),
    dq: a.dq,
    kachestveni: a.kachestveni,
    zatvoreni: a.zatvoreni,
    closeRate: delPct(a.zatvoreni, a.kachestveni),
    cash,
    revenue,
    avgCash: sredno(cash, a.dojdoha),
    avgRevenue: sredno(revenue, a.dojdoha),
    cashVsRevenue: cash === null || revenue === null ? null : delPct(cash, revenue),
    bezIzhod: a.bezIzhod,
    otcheti,
  };
}

const poIme = (a: DashChovek, b: DashChovek) => a.name.localeCompare(b.name, "bg");

/**
 * Сетърите: всеки ред от „Табло“ (същата логика кой е там) + всеки с попълнен сетърски отчет
 * в периода. „Всички сетъри“ смята процентите наново от сборовете.
 */
export function sglobiSetteri(avto: AvtoPeriod["setteri"], zapisi: readonly EodZapis[], hora: readonly DashChovek[]): { redove: SetterRed[]; obshto: SetterRed | null } {
  const moi = zapisi.filter((z) => z.vid === "setter");
  const byKey = new Map(hora.map((c) => [c.key, c]));
  const redove = new Map<string, { chovek: DashChovek; avto: SetterAvto }>();
  for (const r of avto) redove.set(r.chovek.key, r);
  for (const z of moi) {
    const c = byKey.get(z.chovekKey);
    if (c && !redove.has(c.key)) redove.set(c.key, { chovek: c, avto: NULA_SETTER });
  }
  const out = [...redove.values()].map(({ chovek, avto: a }) => {
    const negovi = moi.filter((z) => z.chovekKey === chovek.key);
    return setterIzBroiki(chovek, a, negovi.reduce((s, z) => s + (z.messagesSent ?? 0), 0), negovi.length);
  });
  out.sort((a, b) => b.nabirania - a.nabirania || b.zapisani - a.zapisani || poIme(a.chovek!, b.chovek!));
  if (out.length === 0) return { redove: [], obshto: null };
  const sum = (f: (x: SetterRed) => number) => out.reduce((s, x) => s + f(x), 0);
  const obshto = setterIzBroiki(
    null,
    { nabirania: sum((x) => x.nabirania), vdignali: sum((x) => x.vdignali), followUp: sum((x) => x.followUp), zapisani: sum((x) => x.zapisani) },
    sum((x) => x.saobshtenia),
    sum((x) => x.otcheti)
  );
  return { redove: out, obshto };
}

/**
 * Клоузърите: редовете от „Табло“ + всеки с попълнен клоузърски отчет. Cash и revenue са
 * дописаните (сборът на дните); видими само за който вижда парите на човека. „Всички клоузъри“
 * има пари само ако гледащият вижда парите на ВСИЧКИ редове — частичен сбор лъже.
 */
export function sglobiCloseri(
  avto: AvtoPeriod["closeri"],
  zapisi: readonly EodZapis[],
  hora: readonly DashChovek[],
  vizhdaPari: (c: DashChovek) => boolean
): { redove: CloserRed[]; obshto: CloserRed | null; imaPari: boolean } {
  const moi = zapisi.filter((z) => z.vid === "closer");
  const byKey = new Map(hora.map((c) => [c.key, c]));
  const redove = new Map<string, { chovek: DashChovek; avto: CloserAvto }>();
  for (const r of avto) redove.set(r.chovek.key, r);
  for (const z of moi) {
    const c = byKey.get(z.chovekKey);
    if (c && !redove.has(c.key)) redove.set(c.key, { chovek: c, avto: NULA_CLOSER });
  }
  const out = [...redove.values()].map(({ chovek, avto: a }) => {
    const negovi = moi.filter((z) => z.chovekKey === chovek.key);
    const vizhda = vizhdaPari(chovek);
    const cash = vizhda ? negovi.reduce((s, z) => s + (z.cash ?? 0), 0) : null;
    const revenue = vizhda ? negovi.reduce((s, z) => s + (z.revenue ?? 0), 0) : null;
    return closerIzBroiki(chovek, a, cash, revenue, negovi.length);
  });
  out.sort((a, b) => b.sreshti - a.sreshti || b.dojdoha - a.dojdoha || poIme(a.chovek!, b.chovek!));
  if (out.length === 0) return { redove: [], obshto: null, imaPari: false };
  const sum = (f: (x: CloserRed) => number) => out.reduce((s, x) => s + f(x), 0);
  const vsichkiVidimi = out.every((x) => x.cash !== null);
  const obshto = closerIzBroiki(
    null,
    { sreshti: sum((x) => x.sreshti), dojdoha: sum((x) => x.dojdoha), neDoshli: 0, bezIzhod: sum((x) => x.bezIzhod), dq: sum((x) => x.dq), kachestveni: sum((x) => x.kachestveni), zatvoreni: sum((x) => x.zatvoreni) },
    vsichkiVidimi ? sum((x) => x.cash ?? 0) : null,
    vsichkiVidimi ? sum((x) => x.revenue ?? 0) : null,
    sum((x) => x.otcheti)
  );
  return { redove: out, obshto, imaPari: out.some((x) => x.cash !== null) };
}

// ── Възраженията и трудностите ──────────────────────────────────────────────

export interface SurovTekst {
  den: string;
  ime: string;
  tekst: string;
}

export interface VazrBlok {
  vid: EodVid;
  /** хората, които гледащият може да избере (с поне един отчет от този вид); null-ключ = всички */
  izbor: Array<{ key: string; name: string }>;
  /** избраният човек; null = всички */
  izbran: string | null;
  dniVazr: number;
  dniTrud: number;
  vazr: Klasacia;
  trud: Klasacia;
  /** суровите текстове; null = гледащият вижда само обобщеното (без текстове и имена) */
  surovi: { vazr: SurovTekst[]; trud: SurovTekst[] } | null;
}

/**
 * Блокът „Възражения и трудности“ за сетърите или клоузърите. Шефът избира когото иска и вижда
 * текстовете с име; другите избират „Целият екип“ (само класацията) или себе си (своите текстове).
 */
export function vazrBlok(zapisi: readonly EodZapis[], vid: EodVid, g: OtchetGledasht, izbranParam: string | null, hora: readonly DashChovek[]): VazrBlok {
  const moi = zapisi.filter((z) => z.vid === vid);
  const imena = new Map(hora.map((c) => [c.key, c.name]));
  const sasOtchet = [...new Set(moi.map((z) => z.chovekKey))];
  const izbor = sasOtchet
    .filter((k) => vizhdaTekst(g, k))
    .map((k) => ({ key: k, name: imena.get(k) ?? k }))
    .sort((a, b) => a.name.localeCompare(b.name, "bg"));
  const izbran = izbranParam && izbor.some((x) => x.key === izbranParam) ? izbranParam : null;
  const spisak = izbran ? moi.filter((z) => z.chovekKey === izbran) : moi;
  const vidimi = spisak.filter((z) => vizhdaTekst(g, z.chovekKey));
  // Суровите: при избран човек — неговите (той е в `izbor`, значи се виждат); при „всички“ — само ако вижда всичко.
  const surovi = izbran || eShef(g) ? vidimi : null;
  const red = (z: EodZapis, t: string | null): SurovTekst | null => (t ? { den: z.den, ime: imena.get(z.chovekKey) ?? z.chovekKey, tekst: t } : null);
  const nai = (a: SurovTekst, b: SurovTekst) => b.den.localeCompare(a.den) || a.ime.localeCompare(b.ime, "bg");
  return {
    vid,
    izbor,
    izbran,
    dniVazr: spisak.filter((z) => z.objections).length,
    dniTrud: spisak.filter((z) => z.struggles).length,
    vazr: klasacia(spisak.map((z) => z.objections), KATEGORII_VAZRAZHENIA),
    trud: klasacia(spisak.map((z) => z.struggles), KATEGORII_TRUDNOSTI),
    surovi: surovi
      ? {
          vazr: surovi.map((z) => red(z, z.objections)).filter((x): x is SurovTekst => !!x).sort(nai),
          trud: surovi.map((z) => red(z, z.struggles)).filter((x): x is SurovTekst => !!x).sort(nai),
        }
      : null,
  };
}

export interface SravnenieRed {
  key: string;
  label: string;
  sega: number;
  predi: number;
  promyana: number;
}

/** Двете класации една до друга: всяка категория, спомената в поне един от месеците. */
export function sravniKlasacii(sega: Klasacia, predi: Klasacia, kategorii: readonly OtchetKategoria[]): { redove: SravnenieRed[]; nekategorizirani: SravnenieRed } {
  const s = new Map(sega.redove.map((r) => [r.key, r.broi]));
  const p = new Map(predi.redove.map((r) => [r.key, r.broi]));
  const redove = kategorii
    .map((k, i) => ({ key: k.key, label: k.label, sega: s.get(k.key) ?? 0, predi: p.get(k.key) ?? 0, i }))
    .filter((r) => r.sega > 0 || r.predi > 0)
    .sort((a, b) => b.sega - a.sega || b.predi - a.predi || a.i - b.i)
    .map(({ key, label, sega: sg, predi: pr }) => ({ key, label, sega: sg, predi: pr, promyana: sg - pr }));
  return {
    redove,
    nekategorizirani: { key: NEKATEGORIZIRANI.key, label: NEKATEGORIZIRANI.label, sega: sega.nekategorizirani, predi: predi.nekategorizirani, promyana: sega.nekategorizirani - predi.nekategorizirani },
  };
}

// ── Месецът: сравнението и присъдите ────────────────────────────────────────

export type MetrikaVid = "broi" | "procent" | "pari";
export type Prisada = "po_dobre" | "po_zle" | "sashto" | "bez_ocenka";

export const PRISADA_LABEL: Record<Prisada, string> = { po_dobre: "по-добре", po_zle: "по-зле", sashto: "същото", bez_ocenka: "без оценка" };

export interface MetrikaRed {
  key: string;
  label: string;
  vid: MetrikaVid;
  /** „higher“ — повече е по-добре; „neutral“ — само за сведение (DQ) */
  podobre: "higher" | "neutral";
  sega: number | null;
  predi: number | null;
  /** разликата; при процентите — в процентни пунктове; null = няма с какво да се сравни */
  promyana: number | null;
  /** null = „—“ (нищо за сравняване) */
  prisada: Prisada | null;
}

export function sravni(podobre: MetrikaRed["podobre"], sega: number | null, predi: number | null): Pick<MetrikaRed, "promyana" | "prisada"> {
  if (sega === null || predi === null) return { promyana: null, prisada: null };
  const promyana = Math.round((sega - predi) * 100) / 100;
  if (podobre === "neutral") return { promyana, prisada: "bez_ocenka" };
  return { promyana, prisada: promyana > 0 ? "po_dobre" : promyana < 0 ? "po_zle" : "sashto" };
}

type MetrikaDef<T> = { key: string; label: string; vid: MetrikaVid; podobre: MetrikaRed["podobre"]; of: (r: T) => number | null };

export const SETTER_METRIKI: ReadonlyArray<MetrikaDef<SetterRed>> = [
  { key: "nabirania", label: "Набирания", vid: "broi", podobre: "higher", of: (r) => r.nabirania },
  { key: "vdignali", label: "Свързани", vid: "broi", podobre: "higher", of: (r) => r.vdignali },
  { key: "saobshtenia", label: "Съобщения", vid: "broi", podobre: "higher", of: (r) => r.saobshtenia },
  { key: "zapisani", label: "Записани срещи", vid: "broi", podobre: "higher", of: (r) => r.zapisani },
  { key: "bookingRate", label: "Booking rate", vid: "procent", podobre: "higher", of: (r) => r.bookingRate },
];

export const CLOSER_METRIKI: ReadonlyArray<MetrikaDef<CloserRed>> = [
  { key: "sreshti", label: "Срещи", vid: "broi", podobre: "higher", of: (r) => r.sreshti },
  { key: "dojdoha", label: "Дошли", vid: "broi", podobre: "higher", of: (r) => r.dojdoha },
  { key: "showUp", label: "Show-up", vid: "procent", podobre: "higher", of: (r) => r.showUp },
  { key: "dq", label: "DQ", vid: "broi", podobre: "neutral", of: (r) => r.dq },
  { key: "kachestveni", label: "Качествени", vid: "broi", podobre: "higher", of: (r) => r.kachestveni },
  { key: "zatvoreni", label: "Затворени", vid: "broi", podobre: "higher", of: (r) => r.zatvoreni },
  { key: "closeRate", label: "Close rate", vid: "procent", podobre: "higher", of: (r) => r.closeRate },
  { key: "cash", label: "Cash", vid: "pari", podobre: "higher", of: (r) => r.cash },
  { key: "revenue", label: "Revenue", vid: "pari", podobre: "higher", of: (r) => r.revenue },
  { key: "avgCash", label: "Ср. cash на среща", vid: "pari", podobre: "higher", of: (r) => r.avgCash },
  { key: "avgRevenue", label: "Ср. revenue на среща", vid: "pari", podobre: "higher", of: (r) => r.avgRevenue },
  { key: "cashVsRevenue", label: "Cash срещу revenue", vid: "procent", podobre: "higher", of: (r) => r.cashVsRevenue },
];

export interface MesecChovek {
  /** null = „Всички сетъри“ / „Всички клоузъри“ */
  chovek: DashChovek | null;
  metriki: MetrikaRed[];
  /** етикетите на влошените показатели; [] = „Нищо не се влоши“ */
  vlosheni: string[];
}

function mesecRed<T>(chovek: DashChovek | null, sega: T | null, predi: T | null, defs: ReadonlyArray<MetrikaDef<T>>): MesecChovek {
  const metriki = defs.map((d) => {
    const s = sega ? d.of(sega) : null;
    const p = predi ? d.of(predi) : null;
    // Човек, който го е нямало в единия месец, е 0 там (при броевете); процентите и парите остават „—“.
    const s2 = s ?? (d.vid === "broi" && sega === null && predi ? 0 : s);
    const p2 = p ?? (d.vid === "broi" && predi === null && sega ? 0 : p);
    return { key: d.key, label: d.label, vid: d.vid, podobre: d.podobre, sega: s2, predi: p2, ...sravni(d.podobre, s2, p2) };
  });
  return { chovek, metriki, vlosheni: metriki.filter((m) => m.prisada === "po_zle").map((m) => m.label) };
}

/** Месецът срещу предишния: „Всички“ + всеки човек от двата месеца. */
export function sravniMeseci<T extends { chovek: DashChovek | null }>(
  sega: { redove: T[]; obshto: T | null },
  predi: { redove: T[]; obshto: T | null },
  defs: ReadonlyArray<MetrikaDef<T>>
): MesecChovek[] {
  if (!sega.obshto && !predi.obshto) return [];
  const out: MesecChovek[] = [mesecRed(null, sega.obshto, predi.obshto, defs)];
  const keys: string[] = [];
  const hora = new Map<string, DashChovek>();
  for (const r of [...sega.redove, ...predi.redove]) {
    if (!r.chovek || hora.has(r.chovek.key)) continue;
    hora.set(r.chovek.key, r.chovek);
    keys.push(r.chovek.key);
  }
  for (const k of keys) {
    const s = sega.redove.find((r) => r.chovek?.key === k) ?? null;
    const p = predi.redove.find((r) => r.chovek?.key === k) ?? null;
    out.push(mesecRed(hora.get(k)!, s, p, defs));
  }
  return out;
}

// ── Дневникът (двата EOD листа на Рей) ──────────────────────────────────────

export interface DnevnikSetter {
  den: string;
  chovek: DashChovek;
  avto: SetterAvto;
  zapis: EodZapis | null;
  vizhdaPari: boolean;
  vizhdaTekst: boolean;
  /** писаното на ръка в таблицата на Рей, когато се различава от бутоните; null = няма разлика */
  tablica: TablicaChisla | null;
}

export interface DnevnikCloser {
  den: string;
  chovek: DashChovek;
  avto: CloserAvto;
  zapis: EodZapis | null;
  vizhdaPari: boolean;
  vizhdaTekst: boolean;
  tablica: TablicaChisla | null;
}

export function imaRabotaS(a: SetterAvto): boolean {
  return a.nabirania > 0 || a.zapisani > 0;
}

export function imaRabotaC(a: CloserAvto): boolean {
  return a.sreshti > 0 || a.zatvoreni > 0;
}

const TABLICA_POLETA: Record<EodVid, ReadonlyArray<keyof TablicaChisla>> = {
  setter: ["nabirania", "vdignali", "followUp", "zapisani"],
  closer: ["sreshti", "dojdoha", "zatvoreni", "dq"],
};

/** Само числата от таблицата, които НЕ са същите като от бутоните; няма такива → null. */
export function razlikiSTablicata(vid: EodVid, avto: SetterAvto | CloserAvto, t: TablicaChisla | null | undefined): TablicaChisla | null {
  if (!t) return null;
  const out: TablicaChisla = {};
  const a = avto as unknown as Record<string, number>;
  for (const k of TABLICA_POLETA[vid]) {
    const v = t[k];
    if (typeof v === "number" && v !== (a[k] ?? 0)) out[k] = v;
  }
  return Object.keys(out).length ? out : null;
}

/**
 * Редовете на дневника: ден × човек, най-новите горе. Ред има, когато в деня има работа от
 * този вид, попълнен отчет или число в таблицата на Рей, което се различава от бутоните —
 * както в листа на Рей един ред е един ден на един човек.
 * `tablica` — ключ `${den}|${vid}|${човек}` → писаното на ръка в таблицата (синхронът).
 */
export function dnevnikRedove(
  poDni: ReadonlyArray<{ den: string; avto: AvtoPeriod }>,
  zapisi: readonly EodZapis[],
  hora: readonly DashChovek[],
  g: OtchetGledasht,
  vizhdaPari: (c: DashChovek) => boolean,
  tablica: ReadonlyMap<string, TablicaChisla> = new Map()
): { setteri: DnevnikSetter[]; closeri: DnevnikCloser[] } {
  const byKey = new Map(hora.map((c) => [c.key, c]));
  const zap = new Map(zapisi.map((z) => [`${z.den}|${z.vid}|${z.chovekKey}`, z]));
  const setteri: DnevnikSetter[] = [];
  const closeri: DnevnikCloser[] = [];
  const dni = [...poDni].sort((a, b) => b.den.localeCompare(a.den));
  for (const { den, avto } of dni) {
    const sKeys = new Set<string>();
    for (const r of avto.setteri) {
      const z = zap.get(`${den}|setter|${r.chovek.key}`) ?? null;
      const t = razlikiSTablicata("setter", r.avto, tablica.get(`${den}|setter|${r.chovek.key}`));
      if (!imaRabotaS(r.avto) && !z && !t) continue;
      sKeys.add(r.chovek.key);
      setteri.push({ den, chovek: r.chovek, avto: r.avto, zapis: z, vizhdaPari: vizhdaPari(r.chovek), vizhdaTekst: vizhdaTekst(g, r.chovek.key), tablica: t });
    }
    const cKeys = new Set<string>();
    for (const r of avto.closeri) {
      const z = zap.get(`${den}|closer|${r.chovek.key}`) ?? null;
      const t = razlikiSTablicata("closer", r.avto, tablica.get(`${den}|closer|${r.chovek.key}`));
      if (!imaRabotaC(r.avto) && !z && !t) continue;
      cKeys.add(r.chovek.key);
      closeri.push({ den, chovek: r.chovek, avto: r.avto, zapis: z, vizhdaPari: vizhdaPari(r.chovek), vizhdaTekst: vizhdaTekst(g, r.chovek.key), tablica: t });
    }
    for (const z of zapisi) {
      if (z.den !== den) continue;
      const c = byKey.get(z.chovekKey);
      if (!c) continue;
      if (z.vid === "setter" && !sKeys.has(c.key)) {
        sKeys.add(c.key);
        const t = razlikiSTablicata("setter", NULA_SETTER, tablica.get(`${den}|setter|${c.key}`));
        setteri.push({ den, chovek: c, avto: NULA_SETTER, zapis: z, vizhdaPari: vizhdaPari(c), vizhdaTekst: vizhdaTekst(g, c.key), tablica: t });
      }
      if (z.vid === "closer" && !cKeys.has(c.key)) {
        cKeys.add(c.key);
        const t = razlikiSTablicata("closer", NULA_CLOSER, tablica.get(`${den}|closer|${c.key}`));
        closeri.push({ den, chovek: c, avto: NULA_CLOSER, zapis: z, vizhdaPari: vizhdaPari(c), vizhdaTekst: vizhdaTekst(g, c.key), tablica: t });
      }
    }
    // Число в таблицата без работа и без отчет в CRM-а (напр. „3 срещи“, а бутоните не са натиснати).
    for (const [k, chisla] of tablica) {
      const [d, vid, key] = k.split("|");
      if (d !== den) continue;
      const c = byKey.get(key);
      if (!c) continue;
      if (vid === "setter" && !sKeys.has(key)) {
        const t = razlikiSTablicata("setter", NULA_SETTER, chisla);
        if (!t) continue;
        sKeys.add(key);
        setteri.push({ den, chovek: c, avto: NULA_SETTER, zapis: null, vizhdaPari: vizhdaPari(c), vizhdaTekst: vizhdaTekst(g, key), tablica: t });
      }
      if (vid === "closer" && !cKeys.has(key)) {
        const t = razlikiSTablicata("closer", NULA_CLOSER, chisla);
        if (!t) continue;
        cKeys.add(key);
        closeri.push({ den, chovek: c, avto: NULA_CLOSER, zapis: null, vizhdaPari: vizhdaPari(c), vizhdaTekst: vizhdaTekst(g, key), tablica: t });
      }
    }
  }
  const red = (a: { den: string; chovek: DashChovek }, b: { den: string; chovek: DashChovek }) => b.den.localeCompare(a.den) || poIme(a.chovek, b.chovek);
  return { setteri: setteri.sort(red), closeri: closeri.sort(red) };
}

/**
 * Колоните на листовете на Рей — точно в този ред (11.12.2026 Рей добави „Notes“ в „Closer EOD“).
 * „Show Up Rate“ и „Qualified Calls“ са ARRAYFORMULA на Рей: в TSV-то остават празни —
 * поставена стойност там чупи формулата му за целия лист.
 */
export const SETTER_KOLONI = ["Date", "Name", "Dials", "People Contacted", "Messages Sent", "Follow Ups", "Calls Booked", "Cash Collected", "Revenue Generated", "Daily Rating (1-10)", "Objections Preventing Sets", "Struggles/Help Needed"] as const;
export const CLOSER_KOLONI = ["Date", "Name", "Calls Booked", "Showed up", "Closed Sets", "Cash Collected", "Revenue Generated", "Daily Rating (1-10)", "Objections Preventing Close", "Struggles/Help Needed", "Notes", "Show Up Rate", "DQ's", "Qualified Calls (Showed up minus DQ's)"] as const;

/** Клетка за TSV: без табулации и нови редове (те чупят реда в Google Sheets). */
function kletka(v: string | number | null | undefined): string {
  if (v === null || v === undefined) return "";
  return String(v).replace(/[\t\r\n]+/g, " ").trim();
}

/** Сетърските редове като TSV в колоните на листа „Setter EOD“ (без заглавния ред). */
export function setterTsv(redove: readonly DnevnikSetter[]): string {
  return redove
    .map((r) =>
      [
        r.den,
        r.chovek.name,
        r.avto.nabirania,
        r.avto.vdignali,
        r.zapis?.messagesSent ?? "",
        r.avto.followUp,
        r.avto.zapisani,
        r.vizhdaPari ? r.zapis?.cash ?? "" : "",
        r.vizhdaPari ? r.zapis?.revenue ?? "" : "",
        r.vizhdaTekst ? r.zapis?.rating ?? "" : "",
        r.vizhdaTekst ? r.zapis?.objections ?? "" : "",
        r.vizhdaTekst ? r.zapis?.struggles ?? "" : "",
      ]
        .map(kletka)
        .join("\t")
    )
    .join("\n");
}

/** Клоузърските редове като TSV в колоните на листа „Closer EOD“ (без заглавния ред). */
export function closerTsv(redove: readonly DnevnikCloser[]): string {
  return redove
    .map((r) => {
      return [
        r.den,
        r.chovek.name,
        r.avto.sreshti,
        r.avto.dojdoha,
        r.avto.zatvoreni,
        r.vizhdaPari ? r.zapis?.cash ?? "" : "",
        r.vizhdaPari ? r.zapis?.revenue ?? "" : "",
        r.vizhdaTekst ? r.zapis?.rating ?? "" : "",
        r.vizhdaTekst ? r.zapis?.objections ?? "" : "",
        r.vizhdaTekst ? r.zapis?.struggles ?? "" : "",
        r.vizhdaTekst ? r.zapis?.notes ?? "" : "",
        // Show Up Rate — формулата на Рей
        "",
        r.avto.dq,
        // Qualified Calls — формулата на Рей
        "",
      ]
        .map(kletka)
        .join("\t");
    })
    .join("\n");
}

// ── „Кой е попълнил“ ────────────────────────────────────────────────────────

export type PopalnenoSt = "da" | "ne" | "pochivka" | "predstoi";

export interface PopalniliRed {
  chovek: DashChovek;
  vid: EodVid;
  dni: PopalnenoSt[];
}

/** По дни от седмицата: ✓ попълнено · — работен ден без отчет · почивка (сб/нд) · предстои. */
export function popalnili(
  hora: ReadonlyArray<{ chovek: DashChovek; vid: EodVid }>,
  zapisi: readonly EodZapis[],
  dni: readonly string[],
  dnes: string
): PopalniliRed[] {
  const ima = new Set(zapisi.map((z) => `${z.den}|${z.vid}|${z.chovekKey}`));
  return hora.map(({ chovek, vid }) => ({
    chovek,
    vid,
    dni: dni.map((d) => (ima.has(`${d}|${vid}|${chovek.key}`) ? "da" : d > dnes ? "predstoi" : eRabotenDen(d) ? "ne" : "pochivka")),
  }));
}

// ── Лентата в „Табло“ ───────────────────────────────────────────────────────

/** Сетър/клоузър: след 16:00 в работен ден, ако не е попълнил днешния отчет. */
export const LENTA_CHAS_AZ = 16;
/** Собственик/мениджър: след 18:00 в работен ден — кой не е попълнил. */
export const LENTA_CHAS_SHEF = 18;

export type EodLenta = { tip: "az"; href: string } | { tip: "ekip"; lipsvat: string[]; href: string } | null;

export function eodLenta(
  g: OtchetGledasht,
  now: Date,
  danni: { azPopalnil: boolean; ochakvani: ReadonlyArray<{ key: string; name: string; vid: EodVid }>; popalneni: ReadonlySet<string> }
): EodLenta {
  const dnes = dnesSofia(now);
  if (!eRabotenDen(dnes)) return null;
  const chas = chasSofia(now);
  if (eShef(g)) {
    if (chas < LENTA_CHAS_SHEF) return null;
    const lipsvat = danni.ochakvani.filter((o) => !danni.popalneni.has(`${o.vid}|${o.key}`)).map((o) => o.name);
    return lipsvat.length ? { tip: "ekip", lipsvat, href: "/ekip/otchet?vid=dnevnik" } : null;
  }
  if (g.kind !== "member" || !vidZaRolya(g.role)) return null;
  if (chas < LENTA_CHAS_AZ || danni.azPopalnil) return null;
  return { tip: "az", href: "/ekip/otchet?vid=den" };
}

// ── Адресите ────────────────────────────────────────────────────────────────

export function otchetHref(q: Record<string, string | null | undefined>, basePath = "/ekip/otchet"): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(q)) if (v) sp.set(k, v);
  const s = sp.toString();
  return s ? `${basePath}?${s}` : basePath;
}

// ── Какво получава страницата ───────────────────────────────────────────────

export interface OtchetOpcia {
  key: string;
  name: string;
  vid: EodVid;
}

export interface DenDanni {
  vid: "den";
  den: string;
  dnes: string;
  /** днес и 7 назад — бутоните за избор на ден (шефът има и поле за дата) */
  dniIzbor: string[];
  chovek: DashChovek;
  eodVid: EodVid;
  /** за шефа: всички, за които може да попълни (сетърите и клоузърите първи) */
  opcii: OtchetOpcia[];
  setter: SetterAvto | null;
  closer: CloserAvto | null;
  zapis: EodZapis | null;
  /** какво CRM-ът предлага за парите; null = няма откъде */
  predlozhenie: { cash: number | null; revenue: number | null; otkade: string | null };
  /** гледащият вижда ли парите на човека (иначе полетата за пари ги няма и не се пипат) */
  pokaziPari: boolean;
  /** null = може да пише; иначе защо не */
  zabrana: string | null;
}

export interface SedmicaDanni {
  vid: "sedmica";
  sedmica: OtchetSedmica;
  setteri: SetterRed[];
  setteriObshto: SetterRed | null;
  closeri: CloserRed[];
  closeriObshto: CloserRed | null;
  imaPari: boolean;
  vazrSetteri: VazrBlok;
  vazrCloseri: VazrBlok;
  popalnili: PopalniliRed[];
}

export interface VazrMesec {
  vid: EodVid;
  izbor: Array<{ key: string; name: string }>;
  izbran: string | null;
  sega: VazrBlok;
  predi: VazrBlok;
  vazr: ReturnType<typeof sravniKlasacii>;
  trud: ReturnType<typeof sravniKlasacii>;
}

export interface MesecDanni {
  vid: "mesec";
  mesec: OtchetMesec;
  setteri: MesecChovek[];
  closeri: MesecChovek[];
  vazrSetteri: VazrMesec;
  vazrCloseri: VazrMesec;
}

export interface DnevnikDanni {
  vid: "dnevnik";
  sedmica: OtchetSedmica;
  setteri: DnevnikSetter[];
  closeri: DnevnikCloser[];
  tsvSetteri: string;
  tsvCloseri: string;
}

export interface OtchetDanni {
  gledasht: OtchetGledasht;
  shef: boolean;
  dnes: string;
  /** false → таблицата ekip_eod още я няма: числата се виждат, записът казва, че модулът не е включен */
  bazaVklyuchena: boolean;
  /** къде се отбелязват срещите без изход */
  bezIzhodHref: string;
  izgled: DenDanni | SedmicaDanni | MesecDanni | DnevnikDanni;
  smetnatoV: string;
}

/** Възраженията за месеца и предишния, един до друг. */
export function vazrMesec(zapisiSega: readonly EodZapis[], zapisiPredi: readonly EodZapis[], vid: EodVid, g: OtchetGledasht, izbran: string | null, hora: readonly DashChovek[]): VazrMesec {
  // Изборът е от хората и в двата месеца.
  const sega0 = vazrBlok([...zapisiSega, ...zapisiPredi], vid, g, izbran, hora);
  const sega = vazrBlok(zapisiSega, vid, g, sega0.izbran, hora);
  const predi = vazrBlok(zapisiPredi, vid, g, sega0.izbran, hora);
  // Избраният може да няма отчет в единия месец — тогава vazrBlok го е изпуснал; броим само неговите.
  const samo = (b: VazrBlok, z: readonly EodZapis[]): VazrBlok =>
    sega0.izbran && b.izbran !== sega0.izbran ? vazrBlok(z.filter((x) => x.chovekKey === sega0.izbran), vid, g, sega0.izbran, hora) : b;
  const s = samo(sega, zapisiSega);
  const p = samo(predi, zapisiPredi);
  return {
    vid,
    izbor: sega0.izbor,
    izbran: sega0.izbran,
    sega: s,
    predi: p,
    vazr: sravniKlasacii(s.vazr, p.vazr, KATEGORII_VAZRAZHENIA),
    trud: sravniKlasacii(s.trud, p.trud, KATEGORII_TRUDNOSTI),
  };
}

// ── Сглобяването на изгледите (чисто: базата е в otchet.ts, прегледът ползва същото) ──

export interface IzgledVhod {
  vhod: DashVhod;
  zapisi: readonly EodZapis[];
  g: OtchetGledasht;
  now: Date;
  /** парите на човека: „Табло“ (seesMoneyOf) + всеки своите */
  vizhdaPari: (c: DashChovek) => boolean;
  sp: Record<string, string | undefined>;
  /** писаното на ръка в таблицата на Рей (`${den}|${vid}|${човек}`) — само за „Дневник“ */
  tablica?: ReadonlyMap<string, TablicaChisla>;
}

/** Кои хора се избират в „Моят ден“ за шефа: сетърите и клоузърите, после останалите с работа в деня. */
export function opciiZa(hora: readonly DashChovek[], den: AvtoPeriod): OtchetOpcia[] {
  const out: OtchetOpcia[] = [];
  const ima = new Set<string>();
  const add = (c: DashChovek, vid: EodVid) => {
    const k = `${vid}|${c.key}`;
    if (ima.has(k)) return;
    ima.add(k);
    out.push({ key: c.key, name: c.name, vid });
  };
  const aktivni = hora.filter((c) => c.active).sort(poIme);
  for (const c of aktivni) if (c.role === "setter") add(c, "setter");
  for (const c of aktivni) if (c.role === "sales") add(c, "closer");
  for (const r of den.setteri) add(r.chovek, "setter");
  for (const r of den.closeri) add(r.chovek, "closer");
  return out;
}

/** Денят, който се показва в „Моят ден“: ?den= или днес; бъдещето → днес. */
export function denOt(v: Param, now: Date): string {
  const dnes = dnesSofia(now);
  const den = validDay(v) ?? dnes;
  return den > dnes ? dnes : den;
}

/**
 * „Моят ден“. predlozhenie е празно — парите от CRM-а ги допълва otchet.ts (четат се плащания),
 * само ако pokaziPari. `vklyuchena` = false → няма забрана, формата казва, че модулът не е включен.
 */
export function izgledDen(a: IzgledVhod & { imeNaGledashtia: string; vklyuchena: boolean }): DenDanni {
  const { vhod, g, now, sp } = a;
  const shef = eShef(g);
  const dnes = dnesSofia(now);
  const den = denOt(sp.den, now);
  const avto = avtoZaPeriod(vhod, den, den, now, a.vizhdaPari);
  const hora = vhod.hora;
  const az = hora.find((c) => c.key === g.key) ?? null;
  const opcii = shef ? opciiZa(hora, avto) : [];
  // Чий е отчетът: шефът избира (?kto=&tip=); другите — винаги своя.
  let chovek: DashChovek | null = az;
  let eodVid: EodVid = (g.kind === "member" ? vidZaRolya(g.role) : null) ?? parseEodVid(sp.tip) ?? "setter";
  if (shef) {
    const izbran = hora.find((c) => c.key === sp.kto) ?? null;
    const tip = parseEodVid(sp.tip);
    if (izbran) {
      chovek = izbran;
      eodVid = tip ?? vidZaRolya(izbran.role) ?? opcii.find((o) => o.key === izbran.key)?.vid ?? "setter";
    } else if (opcii.length > 0) {
      // Шефът без избор: първият сетър (той няма свой отчет за попълване).
      const parva = opcii[0];
      chovek = hora.find((c) => c.key === parva.key) ?? az;
      eodVid = tip ?? parva.vid;
    }
  }
  if (!chovek) chovek = { key: g.key, name: a.imeNaGledashtia, role: g.kind === "owner" ? "owner" : g.role, memberId: null, active: true };
  const ch = chovek;
  const setterRed = avto.setteri.find((r) => r.chovek.key === ch.key)?.avto ?? null;
  const closerRed = avto.closeri.find((r) => r.chovek.key === ch.key)?.avto ?? null;
  return {
    vid: "den",
    den,
    dnes,
    dniIzbor: dniZaIzbor(dnes),
    chovek: ch,
    eodVid,
    opcii,
    setter: eodVid === "setter" ? setterRed ?? NULA_SETTER : null,
    closer: eodVid === "closer" ? closerRed ?? NULA_CLOSER : null,
    zapis: a.zapisi.find((x) => x.chovekKey === ch.key && x.vid === eodVid && x.den === den) ?? null,
    predlozhenie: { cash: null, revenue: null, otkade: null },
    pokaziPari: a.vizhdaPari(ch),
    zabrana: a.vklyuchena ? mozheDaPishe(g, { chovekKey: ch.key, vid: eodVid, den }, dnes) : null,
  };
}

/** „Седмица“ — Weekly Report на Рей. */
export function izgledSedmica(a: IzgledVhod): SedmicaDanni {
  const { vhod, zapisi, g, now, sp } = a;
  const s = sedmicaOt(sp.s, now);
  const hora = vhod.hora;
  const vSedmicata = zapisi.filter((z) => z.den >= s.ot && z.den <= s.do);
  const avto = avtoZaPeriod(vhod, s.ot, s.doDnes, now, a.vizhdaPari);
  const st = sglobiSetteri(avto.setteri, vSedmicata, hora);
  const cl = sglobiCloseri(avto.closeri, vSedmicata, hora, a.vizhdaPari);
  // „Кой е попълнил“: сетърите и клоузърите на екипа + всеки, който е попълнил нещо тази седмица.
  const ochakvani: Array<{ chovek: DashChovek; vid: EodVid }> = [];
  const vec = new Set<string>();
  const dobavi = (c: DashChovek, v: EodVid) => {
    if (vec.has(`${v}|${c.key}`)) return;
    vec.add(`${v}|${c.key}`);
    ochakvani.push({ chovek: c, vid: v });
  };
  for (const c of hora) {
    const v = vidZaRolya(c.role);
    if (c.active && v) dobavi(c, v);
  }
  for (const x of vSedmicata) {
    const c = hora.find((h) => h.key === x.chovekKey);
    if (c) dobavi(c, x.vid);
  }
  ochakvani.sort((p, q) => (p.vid === q.vid ? poIme(p.chovek, q.chovek) : p.vid === "setter" ? -1 : 1));
  return {
    vid: "sedmica",
    sedmica: s,
    setteri: st.redove,
    setteriObshto: st.obshto,
    closeri: cl.redove,
    closeriObshto: cl.obshto,
    imaPari: cl.imaPari,
    vazrSetteri: vazrBlok(vSedmicata, "setter", g, sp.vs ?? null, hora),
    vazrCloseri: vazrBlok(vSedmicata, "closer", g, sp.vc ?? null, hora),
    popalnili: popalnili(ochakvani, vSedmicata, s.dni, dnesSofia(now)),
  };
}

/** „Месец“ — Monthly Report на Рей. */
export function izgledMesec(a: IzgledVhod): MesecDanni {
  const { vhod, zapisi, g, now, sp } = a;
  const ms = mesecOt(sp.m, now);
  const hora = vhod.hora;
  const sega = avtoZaPeriod(vhod, ms.ot, ms.doDnes, now, a.vizhdaPari);
  const predi = avtoZaPeriod(vhod, ms.predishenOt, ms.predishenDoSravni, now, a.vizhdaPari);
  const zS = zapisi.filter((x) => x.den >= ms.ot && x.den <= ms.do);
  const zP = zapisi.filter((x) => x.den >= ms.predishenOt && x.den <= ms.predishenDoSravni);
  return {
    vid: "mesec",
    mesec: ms,
    setteri: sravniMeseci(sglobiSetteri(sega.setteri, zS, hora), sglobiSetteri(predi.setteri, zP, hora), SETTER_METRIKI),
    closeri: sravniMeseci(sglobiCloseri(sega.closeri, zS, hora, a.vizhdaPari), sglobiCloseri(predi.closeri, zP, hora, a.vizhdaPari), CLOSER_METRIKI),
    vazrSetteri: vazrMesec(zS, zP, "setter", g, sp.vs ?? null, hora),
    vazrCloseri: vazrMesec(zS, zP, "closer", g, sp.vc ?? null, hora),
  };
}

/** „Дневник“ — двата EOD листа на Рей за седмицата, ден по ден. */
export function izgledDnevnik(a: IzgledVhod): DnevnikDanni {
  const { vhod, zapisi, g, now, sp } = a;
  const s = sedmicaOt(sp.s, now);
  const poDni = s.dni.filter((d) => d <= s.doDnes).map((den) => ({ den, avto: avtoZaPeriod(vhod, den, den, now, a.vizhdaPari) }));
  const r = dnevnikRedove(
    poDni,
    zapisi.filter((z) => z.den >= s.ot && z.den <= s.doDnes),
    vhod.hora,
    g,
    a.vizhdaPari,
    a.tablica
  );
  return { vid: "dnevnik", sedmica: s, setteri: r.setteri, closeri: r.closeri, tsvSetteri: setterTsv(r.setteri), tsvCloseri: closerTsv(r.closeri) };
}

/** Кои дни трябват на изгледа (за четенето от базата): [от, до] на автоматичните числа и на отчетите. */
export function dniZaIzgled(vid: OtchetVid, sp: Record<string, string | undefined>, now: Date): { ot: string; doAvto: string; doZapisi: string } {
  if (vid === "den") {
    const d = denOt(sp.den, now);
    return { ot: d, doAvto: d, doZapisi: d };
  }
  if (vid === "mesec") {
    const m = mesecOt(sp.m, now);
    return { ot: m.predishenOt, doAvto: m.doDnes, doZapisi: m.do };
  }
  const s = sedmicaOt(sp.s, now);
  return { ot: s.ot, doAvto: s.doDnes, doZapisi: s.do };
}

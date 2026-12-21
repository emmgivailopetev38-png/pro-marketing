/**
 * „Разговорите по дни“ — колко обаждания е направил човекът всеки ден от един
 * месец и кои са те за избрания ден (08.12.2026, по молба на Сезер: „да мога
 * след време да се върна на 8.12 и да видя колко разговора съм направил“).
 *
 * Чисти функции. Броенето е същото като в „Напредък“ (callStats), за да не
 * излизат две различни числа за един и същ ден.
 */
import { dayKey } from "@/lib/contacts/followup";
import {
  actedAt,
  bookedBy,
  callOutcome,
  callStats,
  isBy,
  sofiaDayStart,
  type CallOutcome,
  type NapredakActivity,
  type NapredakBooking,
  type PersonRef,
} from "./napredak-rules";

const MONTH_RE = /^(\d{4})-(0[1-9]|1[0-2])$/;
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
/** Преди това няма екип в системата — по-назад не се листи. */
export const FIRST_MONTH = "2026-09";

const MONTHS_BG = ["Януари", "Февруари", "Март", "Април", "Май", "Юни", "Юли", "Август", "Септември", "Октомври", "Ноември", "Декември"];
const WEEKDAYS_BG = ["нд", "пн", "вт", "ср", "чт", "пт", "сб"];

export function monthOf(now: Date): string {
  return dayKey(now).slice(0, 7);
}

/** `?m=2026-12` → месецът; невалидно, бъдеще или преди началото → текущият. */
export function parseMonth(v: string | string[] | undefined | null, now: Date): string {
  const raw = Array.isArray(v) ? v[0] : v;
  const cur = monthOf(now);
  if (!raw || !MONTH_RE.test(raw)) return cur;
  if (raw > cur || raw < FIRST_MONTH) return cur;
  return raw;
}

export function shiftMonth(month: string, by: number): string {
  const [y, m] = month.split("-").map(Number);
  const idx = y * 12 + (m - 1) + by;
  return `${Math.floor(idx / 12)}-${String((idx % 12) + 1).padStart(2, "0")}`;
}

export function monthLabel(month: string): string {
  const [y, m] = month.split("-").map(Number);
  return `${MONTHS_BG[m - 1]} ${y}`;
}

/** „08.12 · вт“ */
export function dayLabel(day: string): string {
  const [y, m, d] = day.split("-").map(Number);
  const wd = new Date(Date.UTC(y, m - 1, d, 12)).getUTCDay();
  return `${String(d).padStart(2, "0")}.${String(m).padStart(2, "0")} · ${WEEKDAYS_BG[wd]}`;
}

/** Дните на месеца, най-новият отгоре; за текущия месец — само до днес. */
export function daysOfMonth(month: string, now: Date): string[] {
  const [y, m] = month.split("-").map(Number);
  const count = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const today = dayKey(now);
  const out: string[] = [];
  for (let d = count; d >= 1; d--) {
    const k = `${month}-${String(d).padStart(2, "0")}`;
    if (k <= today) out.push(k);
  }
  return out;
}

/** Границите на месеца по София: от полунощ на 1-во до полунощ на 1-во следващия месец. */
export function monthWindow(month: string): { from: Date; to: Date } {
  const start = (mm: string) => sofiaDayStart(new Date(`${mm}-01T12:00:00Z`));
  return { from: start(month), to: start(shiftMonth(month, 1)) };
}

/** `?den=2026-12-08` → денят, ако е от този месец и не е в бъдещето; иначе null. */
export function parseDay(v: string | string[] | undefined | null, month: string, now: Date): string | null {
  const raw = Array.isArray(v) ? v[0] : v;
  if (!raw || !DAY_RE.test(raw) || !raw.startsWith(`${month}-`)) return null;
  return daysOfMonth(month, now).includes(raw) ? raw : null;
}

export interface PoDniRow {
  day: string;
  /** обаждания (опити) */
  calls: number;
  /** вдигнали: говорихме + отказали + неквалифицирани */
  reached: number;
  /** истински разговор, стигнал донякъде */
  talked: number;
  noAnswer: number;
  /** записани срещи от човека (по подписа „Записа: …“) */
  booked: number;
}

function emptyRow(day: string): PoDniRow {
  return { day, calls: 0, reached: 0, talked: 0, noAnswer: 0, booked: 0 };
}

export function poDniRows(args: {
  mine: NapredakActivity[];
  bookings: Array<Pick<NapredakBooking, "created_at" | "notes" | "zapisa" | "moved">>;
  person: PersonRef;
  teamNames: string[];
  month: string;
  now: Date;
}): PoDniRow[] {
  const keys = daysOfMonth(args.month, args.now);
  const rows = new Map(keys.map((k) => [k, emptyRow(k)]));
  for (const a of args.mine) {
    const r = rows.get(dayKey(actedAt(a)));
    if (!r) continue;
    const one = callStats([a]);
    r.calls += one.calls;
    r.reached += one.reached;
    r.talked += one.talked;
    r.noAnswer += one.noAnswer;
  }
  for (const b of args.bookings) {
    if (b.moved) continue;
    const r = rows.get(dayKey(b.created_at));
    if (r && isBy(bookedBy(b, args.teamNames), args.person)) r.booked += 1;
  }
  return keys.map((k) => rows.get(k)!);
}

export function poDniTotal(rows: PoDniRow[]): PoDniRow & { workedDays: number } {
  const t = { ...emptyRow("total"), workedDays: 0 };
  for (const r of rows) {
    t.calls += r.calls;
    t.reached += r.reached;
    t.talked += r.talked;
    t.noAnswer += r.noAnswer;
    t.booked += r.booked;
    if (r.calls > 0) t.workedDays += 1;
  }
  return t;
}

export type DayCallOutcome = CallOutcome | "meeting";

export interface DayCall {
  at: string;
  contact_id: string;
  outcome: DayCallOutcome;
}

export const DAY_OUTCOME_LABEL: Record<DayCallOutcome, string> = {
  meeting: "📅 записана среща",
  talked: "✅ говорихме",
  no_answer: "📵 не вдигна",
  not_interested: "🙅 не се интересува",
  wrong_number: "❌ грешен номер",
  dq: "🚫 не е за нас",
  unknown: "📞 обаждане",
};

/** Обажданията на човека за един ден, по реда им (най-ранното отгоре). */
export function callsOfDay(mine: NapredakActivity[], day: string): DayCall[] {
  const out: DayCall[] = [];
  for (const a of mine) {
    const at = actedAt(a);
    if (dayKey(at) !== day) continue;
    if (callStats([a]).calls === 0) continue;
    out.push({ at, contact_id: a.contact_id, outcome: a.activity_type === "meeting" ? "meeting" : callOutcome(a) });
  }
  return out.sort((x, y) => x.at.localeCompare(y.at));
}

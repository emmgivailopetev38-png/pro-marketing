/**
 * Висящи срещи — минали срещи без отбелязан изход (30.11.2026: Теодор проведе срещата
 * в 17:00, записа следваща за същия човек, но не цъкна „Проведена“ — старата висеше;
 * а 4 по-стари от 48 ч не се виждаха никъде). Чистите правила, без база — за тестовете.
 */
import { samePerson } from "./sreshti-zastapvane";

/** Статусите без изход: „проведена“ / „не се яви“ / DQ ги сменят. */
export const HANGING_STATUSES = ["accepted", "pending"] as const;

/** Колко след началото срещата се брои за минала (като „Минали срещи“ в 💼 Продажби). */
export const HANGING_GRACE_MINUTES = 15;

export function hangingCutoff(now: Date = new Date()): Date {
  return new Date(now.getTime() - HANGING_GRACE_MINUTES * 60_000);
}

export function isHanging(status: string | null | undefined, atIso: string, now: Date = new Date()): boolean {
  if (!(HANGING_STATUSES as readonly string[]).includes(String(status ?? ""))) return false;
  return new Date(atIso).getTime() < hangingCutoff(now).getTime();
}

export interface HangingBooking {
  id: string;
  scheduled_at: string;
  status: string | null;
  attendee_email: string | null;
  attendee_phone: string | null;
}

/**
 * Висящите срещи на същия човек (по истински имейл или телефон), най-старата първа —
 * без новата среща, която току-що се записва.
 */
export function hangingForPerson(
  rows: HangingBooking[],
  who: { email: string | null; phone: string | null },
  now: Date = new Date(),
  excludeId?: string | null
): HangingBooking[] {
  return rows
    .filter((b) => b.id !== excludeId && isHanging(b.status, b.scheduled_at, now))
    .filter((b) => samePerson({ email: who.email, phone: who.phone }, { email: b.attendee_email, phone: b.attendee_phone }))
    .sort((a, b) => a.scheduled_at.localeCompare(b.scheduled_at));
}

/** Кой какви висящи вижда: Ивайло и мениджърът — всички, клоузърът — своите, другите — нищо. */
export type HangingScope = "all" | "own" | "none";
export function hangingScope(viewer: { kind: "owner" } | { kind: "member"; role: string }): HangingScope {
  if (viewer.kind === "owner" || viewer.role === "manager") return "all";
  if (viewer.role === "sales") return "own";
  return "none";
}

/**
 * Може ли човекът да отбележи изхода: Ивайло — всички; мениджърът — срещите на екипа
 * (картонът е на клоузър от екипа, `closerIds`; личните срещи на Ивайло — не, след
 * ревизията 30.11.2026); клоузърът — срещите на своите картони.
 * `meetingCloserId` — клоузърът, замразен в самата среща (raw_payload.closer, 11.12.2026). Той
 * води срещата и отбелязва изхода ѝ и когато картонът вече е при друг (15.12.2026: срещата стоеше
 * в „без изход“ при Теодор, а бутонът му казваше „не е на твой картон“).
 */
export function canMarkOutcome(
  viewer: { kind: "owner" } | { kind: "member"; role: string; id: string },
  contactOwnerId: string | null | undefined,
  closerIds: ReadonlySet<string> = new Set(),
  meetingCloserId?: string | null
): boolean {
  if (viewer.kind === "owner") return true;
  if (viewer.role === "manager") {
    return (!!contactOwnerId && closerIds.has(contactOwnerId)) || (!!meetingCloserId && closerIds.has(meetingCloserId));
  }
  return (!!contactOwnerId && contactOwnerId === viewer.id) || (!!meetingCloserId && meetingCloserId === viewer.id);
}

/**
 * 💰/📄 от водещия срещата, когато картонът е при друг (сетъра, Ивайло): сделката и комисионната
 * вървят по картона (salesAction, canTouchContact), затова не ги местим — казваме на кого да се обади.
 */
export function salesNaDrugKarton(ownerName: string | null | undefined): string {
  const kom = (ownerName ?? "").trim() || "Ивайло";
  return `Картонът е при ${kom} — сделката и офертата ги отбелязва ${kom} (комисионната е по картона). Обади се на ${kom} да я отбележи. Ти можеш: DQ · Не се яви · Отменена · Пропусната от нас.`;
}

/**
 * Висящите, които човекът вижда: Ивайло — всички; мениджърът („all“) — само срещите
 * на екипа (водени от клоузър); клоузърът („own“) — своите. Личните на Ивайло — само той.
 */
export function visibleHanging<T extends { closerId: string | null }>(
  rows: T[],
  viewer: { kind: "owner" } | { kind: "member"; role: string; id: string },
  closerIds: ReadonlySet<string>
): T[] {
  if (viewer.kind === "owner") return rows;
  const scope = hangingScope(viewer);
  if (scope === "none") return [];
  if (scope === "own") return rows.filter((m) => m.closerId === viewer.id);
  return rows.filter((m) => !!m.closerId && closerIds.has(m.closerId));
}

/** Предупреждението под „Записах среща“. */
export function hangingWarning(whenLabel: string): string {
  return `⚠️ Срещата от ${whenLabel} стои без изход — отбележи я: Затворена / Оферта / DQ / Не се яви / Отменена`;
}


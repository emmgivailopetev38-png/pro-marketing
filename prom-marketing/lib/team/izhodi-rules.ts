/**
 * Изходите на минала среща (02.12.2026, Тео) — чисти правила без импорти, за да ги
 * ползват и клиентските компоненти (MeetingOutcome), и сървърът, и числата.
 */

/**
 * Петте изхода на минала среща — речникът на клоузърите (Тео, 02.12.2026):
 * closed — сделка, парите са преведени · offered — дадена оферта, още не е затворена ·
 * dq — проведена, без оферта (неквалифициран) · no_show — не се появи ·
 * cancelled — клоузърът сам е отменил/прекратил разговора (не знае за какво е, груб, пратен на уебинара…).
 */
export const MEETING_OUTCOMES = ["closed", "offered", "dq", "no_show", "cancelled"] as const;
export type MeetingOutcomeKey = (typeof MEETING_OUTCOMES)[number];

export function isMeetingOutcome(v: string): v is MeetingOutcomeKey {
  return (MEETING_OUTCOMES as readonly string[]).includes(v);
}

/** Готовите причини за „❌ Отменена от мен“ (полето „причина“ е задължително). */
export const CANCEL_REASONS = ["не знаеше за какво е срещата", "пренасочен към уебинара", "груб / неподходящ", "друго"] as const;

export interface OutcomePlan {
  /** статусът на срещата в bookings */
  bookingStatus: "completed" | "no_show" | "cancelled";
  /** кой път в 💼 Продажби минава картонът (същото действие като бутоните там) */
  salesKind: "won" | "offer" | null;
  /** DQ: картонът се затваря „не се интересува“ */
  closeAsDq: boolean;
  /** неявил се: Ели / екипът му звънят за нов час (сегашният път на „не се яви“) */
  callAgain: boolean;
}

/**
 * Какво прави всеки изход. Звънене има САМО при „не се яви“ с отметнато „да го потърси
 * екипът/Ели пак“ — по подразбиране клоузърът отбелязва неявяване, без никой да звъни.
 * „Отменена от мен“ не звъни и не праща нищо на човека (срещата е минала — покана за
 * отмяна не тръгва).
 */
export function outcomePlan(outcome: MeetingOutcomeKey, callAgain = false): OutcomePlan {
  switch (outcome) {
    case "closed":
      return { bookingStatus: "completed", salesKind: "won", closeAsDq: false, callAgain: false };
    case "offered":
      return { bookingStatus: "completed", salesKind: "offer", closeAsDq: false, callAgain: false };
    case "dq":
      return { bookingStatus: "completed", salesKind: null, closeAsDq: true, callAgain: false };
    case "no_show":
      return { bookingStatus: "no_show", salesKind: null, closeAsDq: false, callAgain };
    case "cancelled":
      return { bookingStatus: "cancelled", salesKind: null, closeAsDq: false, callAgain: false };
  }
}

/**
 * Изходът в metadata.outcome / raw_payload.outcome — с четенето на старите записи:
 * „completed“ (стария бутон „✅ Проведена“ до 02.12.2026) = „held“ — проведена, без
 * да се знае дали е дадена оферта; влиза само в „Проведени“.
 */
export type MeetingOutcomeRead = MeetingOutcomeKey | "held";
export function readMeetingOutcome(v: unknown): MeetingOutcomeRead | null {
  const s = typeof v === "string" ? v.trim() : "";
  if (isMeetingOutcome(s)) return s;
  if (s === "completed" || s === "held") return "held";
  return null;
}

/**
 * Изходът на всяка среща по активностите meeting_outcome (metadata.booking_id) — последният
 * печели. За срещите отпреди 02.12.2026, които нямат raw_payload.outcome.
 */
export function outcomesByBooking(
  acts: ReadonlyArray<{ activity_type: string; occurred_at: string; metadata?: Record<string, unknown> | null }>
): Map<string, MeetingOutcomeRead> {
  const out = new Map<string, { at: string; o: MeetingOutcomeRead }>();
  for (const a of acts) {
    if (a.activity_type !== "meeting_outcome") continue;
    const bid = a.metadata?.booking_id;
    const o = readMeetingOutcome(a.metadata?.outcome);
    if (typeof bid !== "string" || !bid || !o) continue;
    const prev = out.get(bid);
    if (!prev || a.occurred_at >= prev.at) out.set(bid, { at: a.occurred_at, o });
  }
  return new Map([...out].map(([k, v]) => [k, v.o]));
}

/** Изходът на една среща: първо записаният в самата среща, после по активностите. */
export function bookingOutcome(rawOutcome: unknown, fromActs: MeetingOutcomeRead | undefined): MeetingOutcomeRead | null {
  return readMeetingOutcome(rawOutcome) ?? fromActs ?? null;
}

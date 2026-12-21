/**
 * Изходите на минала среща (02.12.2026, Тео) — чисти правила без импорти, за да ги
 * ползват и клиентските компоненти (MeetingOutcome), и сървърът, и числата.
 */

/**
 * Изходите на минала среща — речникът на клоузърите (Тео, 02.12.2026):
 * closed — сделка, парите са преведени · offered — дадена оферта, още не е затворена ·
 * negotiating — в преговори (16.12.2026, оперативката с Рей): първият разговор мина, човекът е
 *   квалифициран, оферта още няма, предстои втори разговор след демото. Проведена и квалифицирана:
 *   НЕ е DQ, НЕ е оферта, НЕ е сделка ·
 * dq — проведена, без оферта (неквалифициран) · no_show — не се появи ·
 * cancelled — клоузърът сам е отменил/прекратил разговора (не знае за какво е, груб, пратен на уебинара…) ·
 * missed_by_us — не се проведе по НАША вина, никой от нас не влезе (15.12.2026: Петър Петров чт 10.12
 * и Ivan Kolev пт 11.12 чакаха, а клоузърът не знаеше за срещата).
 */
export const MEETING_OUTCOMES = ["closed", "offered", "negotiating", "dq", "no_show", "cancelled", "missed_by_us"] as const;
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
  /**
   * Пропусната от нас: картонът влиза за обаждане от екипа веднага (next_followup_at = сега),
   * за да се извиним и да запишем нов час. Без Ели и без писмо, звъни човек. Само при missed_by_us.
   */
  callUsNow?: true;
  /**
   * В преговори: картонът отива в етап „Преговори“ с чуване в деня на втория разговор
   * (next_followup_at = датата му). Без писмо, без Ели. Само при negotiating.
   */
  secondCall?: true;
}

/**
 * Срещи, които не са се провели и НЕ са по вина на човека: отменена от клоузъра и пропусната
 * от нас. Не са „проведена“ (никакво „Радвам се, че се чухме“), не са „не се яви“ (не развалят
 * явяването на клоузъра и не пускат звънене за неявил се).
 */
export const NE_PO_NEGOVA_VINA: ReadonlySet<string> = new Set(["cancelled", "missed_by_us"]);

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
    case "negotiating":
      return { bookingStatus: "completed", salesKind: null, closeAsDq: false, callAgain: false, secondCall: true };
    case "dq":
      return { bookingStatus: "completed", salesKind: null, closeAsDq: true, callAgain: false };
    case "no_show":
      return { bookingStatus: "no_show", salesKind: null, closeAsDq: false, callAgain };
    case "cancelled":
      return { bookingStatus: "cancelled", salesKind: null, closeAsDq: false, callAgain: false };
    case "missed_by_us":
      // „cancelled“, не „no_show“: излиза от „без изход“, не е неявяване на човека, не влиза в
      // явяването и в „отменени от клоузъра“. Минала среща → покана за отмяна до човека не тръгва.
      return { bookingStatus: "cancelled", salesKind: null, closeAsDq: false, callAgain: false, callUsNow: true };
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

/**
 * Изходите на ПРОВЕДЕНА среща (човекът дойде): затворена, оферта, в преговори, DQ и старото
 * „held“ (проведена без разбивка). „В преговори“ е дошъл и квалифициран.
 */
export const PROVEDENA_IZHODI: ReadonlySet<MeetingOutcomeRead> = new Set<MeetingOutcomeRead>(["closed", "offered", "negotiating", "dq", "held"]);

/** „🤝 В преговори · втори разговор дд.мм ЧЧ:ММ“ — заглавието в историята на картона (час по София). */
export function pregovoriTitle(secondCallIso: string, tz = "Europe/Sofia"): string {
  const p = new Intl.DateTimeFormat("en-GB", { timeZone: tz, day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
    .formatToParts(new Date(secondCallIso))
    .reduce<Record<string, string>>((acc, x) => ((acc[x.type] = x.value), acc), {});
  return `🤝 В преговори · втори разговор ${p.day}.${p.month} ${p.hour}:${p.minute}`;
}

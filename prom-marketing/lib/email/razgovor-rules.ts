/**
 * Кога човек „е говорил“ с нас — ЕДНО правило за студената поредица и топлия
 * кръг (11.12.2026, бъгове 1 и 2 от одита на имейлите).
 *
 * Досега и двата двигателя брояха ВСЯКА активност `call`/`meeting` за разговор.
 * Сетърите записват `call` и при „не вдигна“, „грешен номер“, „спираме да
 * звъним“ — затова:
 *   • студената поредица спираше на първото невдигнато обаждане (85 от 392
 *     лийда за 90 дни получиха само първото писмо, без никой да е говорил с тях);
 *   • топлият кръг пращаше „Радвам се, че се чухме“ на хора, които не са вдигнали
 *     (94 от 202 такива писма за 30 дни).
 *
 * Говорил = поне едно от:
 *   • обаждане с изход talked / not_interested / dq (`callOutcome`, napredak-rules.ts —
 *     „не се интересува“ и DQ също са разговор: човекът е вдигнал и е казал нещо);
 *   • проведена среща (не „не се яви“, не отменена);
 *   • отговор на имейл (`email_received`);
 *   • `last_heard_from_at` в картона.
 * Невдигнато (`no_answer`, `wrong_number`, обаждане без изход) НЕ е разговор.
 *
 * Чист файл (без база, без "server-only") — тестват се и двата двигателя с едно правило.
 */
import { callOutcome, type CallOutcome } from "@/lib/team/napredak-rules";
import { NE_PO_NEGOVA_VINA } from "@/lib/team/izhodi-rules";

/** Изходите от обаждане, след които човекът е вдигнал и е говорил с нас. */
export const TALK_OUTCOMES: ReadonlySet<CallOutcome> = new Set<CallOutcome>(["talked", "not_interested", "dq"]);

/** Човекът ни е писал сам — имейл, Viber, WhatsApp. Разговор е само имейлът (спецификацията), но всички спират студената и паузират топлата. */
export const REPLY_TYPES: readonly string[] = ["email_received", "viber_received", "whatsapp_received"];

/** Гледал е нещо по личния линк от писмото: демото (`demo_view`), отзивите. */
export const VIEW_TYPES: readonly string[] = ["demo_view", "otzivi_view"];

/** Какво е станало с една записана среща. */
export type BookingState = "held" | "no_show" | "cancelled" | "upcoming";

/** Изходите от срещата, които значат „проведе се“ (izhodi-rules.ts + старият `completed`). */
const HELD_OUTCOMES = new Set(["held", "completed", "closed", "offered", "negotiating", "dq", "interested_in_personalized_demo"]);

/** Колко далеч може да е срещата в активността от записа в bookings, за да е същата. */
const SAME_MEETING_MS = 3 * 3_600_000;

export interface TalkActivity {
  activity_type: string;
  occurred_at?: string | null;
  created_at?: string | null;
  metadata?: Record<string, unknown> | null;
}

export interface TalkBooking {
  id?: string | null;
  /** bookings.status — accepted / completed / no_show / cancelled / rejected */
  status?: string | null;
  /** bookings.raw_payload.outcome — изходът, записан в самата среща (от 02.12.2026) */
  outcome?: string | null;
  scheduled_at: string;
  created_at?: string | null;
}

export interface TalkSignals {
  /** говорил ли е изобщо с нас (правилото най-горе) */
  talked: boolean;
  firstTalkAt: number | null;
  lastTalkAt: number | null;
  /** всички обаждания, и невдигнатите — „звъняхме му“ */
  calls: number;
  /** вдигнал е и е казал „не“ (not_interested) или е DQ — оттук за `lost` няма нищо */
  saidNo: boolean;
  /** има проведена среща */
  heldMeeting: boolean;
  lastHeldAt: number | null;
  /** последното „не се яви“ */
  lastNoShowAt: number | null;
  /** последната среща е „не се яви“ и няма нова (нито проведена след нея, нито предстояща) */
  noShowOpen: boolean;
  /** има записан час напред — тогава никакъв маркетинг, напомнянията вършат работа */
  futureBooking: boolean;
  /** записвал ли си е час изобщо (проведен, неявил се, предстоящ) */
  anyMeeting: boolean;
  /**
   * „🙋 Пропусната от нас“ (missed_by_us) и още няма нов разговор или нова среща след нея:
   * първо човек от екипа му се обажда с извинение — никакво автоматично писмо (студено или топло).
   */
  missedByUsOpen: boolean;
  /**
   * Последният „разговор“ е минала среща, на която никой още не е отбелязал изход (броим я за
   * проведена по старото правило). Спира само писмата „след разговора“ (пътеката „говорили“) —
   * може да е „не се яви“ или „пропусната от нас“. Таблата и звъненето не ползват този файл.
   */
  meetingUnmarkedOpen: boolean;
  /** последният отговор от човека (имейл, Viber, WhatsApp) */
  lastReplyAt: number | null;
  /** последната реакция: отговор, гледане на демо/отзиви, записан час, разговор — за залеза */
  lastReactionAt: number | null;
}

function ms(v: string | null | undefined): number | null {
  if (!v) return null;
  const t = Date.parse(v);
  return Number.isFinite(t) ? t : null;
}

function str(v: unknown): string {
  return typeof v === "string" ? v.trim() : "";
}

function maxOf(a: number | null, b: number | null): number | null {
  if (a === null) return b;
  if (b === null) return a;
  return Math.max(a, b);
}

function minOf(a: number | null, b: number | null): number | null {
  if (a === null) return b;
  if (b === null) return a;
  return Math.min(a, b);
}

/**
 * Състоянието на една записана среща. Приета, чийто час е минал и никой не я е
 * отбелязал „не се яви“, се брои за проведена — спецификацията: „среща, не no_show“.
 */
export function bookingState(b: TalkBooking, now: number): BookingState {
  const status = str(b.status);
  const outcome = str(b.outcome);
  // „Пропусната от нас“ (missed_by_us) е като отменена: не сме говорили, писмо „Радвам се, че се чухме“ не тръгва.
  if (status === "cancelled" || status === "rejected" || NE_PO_NEGOVA_VINA.has(outcome)) return "cancelled";
  if (status === "no_show" || outcome === "no_show") return "no_show";
  if (status === "completed" || HELD_OUTCOMES.has(outcome)) return "held";
  const at = ms(b.scheduled_at);
  if (at !== null && at > now) return "upcoming";
  return "held";
}

/** Обаждане, след което сме говорили (не „не вдигна“, не обаждане без изход). */
export function isTalkCall(a: TalkActivity): boolean {
  return a.activity_type === "call" && TALK_OUTCOMES.has(callOutcome({ metadata: a.metadata ?? null }));
}

/**
 * Всичко, което двигателите трябва да знаят за човека, от активностите и срещите му.
 * `bookings` = срещите му от таблицата bookings (по имейл или последните 9 цифри на телефона).
 */
export function talkSignals(input: {
  activities: readonly TalkActivity[];
  bookings?: readonly TalkBooking[];
  lastHeardFromAt?: string | null;
  now: number;
}): TalkSignals {
  const { now } = input;
  const bookings = input.bookings ?? [];
  const s: TalkSignals = {
    talked: false,
    firstTalkAt: null,
    lastTalkAt: null,
    calls: 0,
    saidNo: false,
    heldMeeting: false,
    lastHeldAt: null,
    lastNoShowAt: null,
    noShowOpen: false,
    futureBooking: false,
    anyMeeting: false,
    missedByUsOpen: false,
    meetingUnmarkedOpen: false,
    lastReplyAt: null,
    lastReactionAt: null,
  };
  // Разговорите, за които знаем със сигурност (всичко, освен минала среща без изход).
  let lastSureTalkAt: number | null = null;
  let lastUnmarkedAt: number | null = null;
  const talk = (at: number | null, sure = true) => {
    if (at === null) return;
    if (sure) lastSureTalkAt = maxOf(lastSureTalkAt, at);
    s.talked = true;
    s.firstTalkAt = minOf(s.firstTalkAt, at);
    s.lastTalkAt = maxOf(s.lastTalkAt, at);
    s.lastReactionAt = maxOf(s.lastReactionAt, at);
  };
  const held = (at: number | null, sure = true) => {
    if (at === null) return;
    s.heldMeeting = true;
    s.anyMeeting = true;
    s.lastHeldAt = maxOf(s.lastHeldAt, at);
    talk(at, sure);
  };
  const noShow = (at: number | null) => {
    if (at === null) return;
    s.anyMeeting = true;
    s.lastNoShowAt = maxOf(s.lastNoShowAt, at);
  };
  const react = (at: number | null) => {
    s.lastReactionAt = maxOf(s.lastReactionAt, at);
  };
  let lastMissedByUsAt: number | null = null;
  const missedByUs = (at: number | null) => {
    lastMissedByUsAt = maxOf(lastMissedByUsAt, at);
  };

  // Срещите от bookings — по id и по час, за да се върже активността `meeting` със съдбата си.
  const byId = new Map<string, TalkBooking>();
  for (const b of bookings) if (b.id) byId.set(String(b.id), b);
  const nearBooking = (at: number): TalkBooking | null => {
    for (const b of bookings) {
      const t = ms(b.scheduled_at);
      if (t !== null && Math.abs(t - at) <= SAME_MEETING_MS) return b;
    }
    return null;
  };
  const applyBooking = (b: TalkBooking) => {
    const at = ms(b.scheduled_at);
    const st = bookingState(b, now);
    if (str(b.outcome) === "missed_by_us") missedByUs(at);
    if (st !== "cancelled") react(ms(b.created_at ?? null) ?? at);
    if (st === "held") {
      // Минала, без изход и без „completed“ — проведена само по подразбиране (bookingState).
      const unmarked = str(b.status) !== "completed" && !HELD_OUTCOMES.has(str(b.outcome));
      if (unmarked) lastUnmarkedAt = maxOf(lastUnmarkedAt, at);
      held(at, !unmarked);
    } else if (st === "no_show") noShow(at);
    else if (st === "upcoming") {
      s.futureBooking = true;
      s.anyMeeting = true;
    }
  };
  for (const b of bookings) applyBooking(b);

  for (const a of input.activities) {
    const md = a.metadata ?? {};
    const at = ms(a.occurred_at ?? null) ?? ms(a.created_at ?? null);
    const recorded = ms(a.created_at ?? null) ?? at;
    switch (a.activity_type) {
      case "call": {
        s.calls++;
        const o = callOutcome({ metadata: md });
        if (TALK_OUTCOMES.has(o)) talk(at);
        if (o === "not_interested" || o === "dq") s.saidNo = true;
        break;
      }
      case "meeting": {
        // „Записах среща“ от опашката (outcome meeting) и дневникът: сетърът е говорил
        // с човека по телефона, когато е записвал — разговор в момента на записа.
        const o = callOutcome({ metadata: md });
        if (TALK_OUTCOMES.has(o)) talk(recorded);
        if (o === "not_interested" || o === "dq") s.saidNo = true;
        // Самата среща: по записа в bookings (id или час), иначе по часа ѝ.
        const bid = str(md.booking_id);
        const b = (bid && byId.get(bid)) || (at !== null ? nearBooking(at) : null);
        if (b) break; // съдбата ѝ вече е приложена от bookings
        if (at === null) break;
        react(recorded);
        if (at > now) {
          s.futureBooking = true;
          s.anyMeeting = true;
        } else held(at);
        break;
      }
      case "meeting_outcome": {
        const o = str(md.outcome);
        const bid = str(md.booking_id);
        const b = bid ? byId.get(bid) : undefined;
        const when = (b ? ms(b.scheduled_at) : null) ?? at;
        if (o === "no_show") noShow(when);
        else if (NE_PO_NEGOVA_VINA.has(o)) {
          if (o === "missed_by_us") missedByUs(when);
          break;
        }
        else {
          held(when);
          if (o === "dq" || md.dq === true) s.saidNo = true;
        }
        break;
      }
      case "note": {
        // `handleNoShowBooking` (lib/team/noshow.ts) пише бележка kind: noshow.
        if (md.kind === "noshow") noShow(ms(str(md.missed_at)) ?? at);
        break;
      }
      default: {
        if (a.activity_type === "email_received") talk(at);
        if (REPLY_TYPES.includes(a.activity_type)) {
          s.lastReplyAt = maxOf(s.lastReplyAt, at);
          react(at);
        }
        if (VIEW_TYPES.includes(a.activity_type)) react(at);
      }
    }
  }

  if (input.lastHeardFromAt) talk(ms(input.lastHeardFromAt));

  s.noShowOpen =
    s.lastNoShowAt !== null && !s.futureBooking && (s.lastHeldAt === null || s.lastHeldAt < s.lastNoShowAt);
  const unmarkedAt: number | null = lastUnmarkedAt;
  const sureAt: number | null = lastSureTalkAt;
  s.meetingUnmarkedOpen = unmarkedAt !== null && (sureAt === null || sureAt < unmarkedAt);
  // Пропуснатата от нас остава „отворена“, докато няма разговор, проведена/неявена или предстояща среща след нея.
  const missedAt: number | null = lastMissedByUsAt;
  s.missedByUsOpen =
    missedAt !== null &&
    !s.futureBooking &&
    (s.lastTalkAt === null || s.lastTalkAt <= missedAt) &&
    (s.lastNoShowAt === null || s.lastNoShowAt <= missedAt);
  return s;
}

/** Последните 9 цифри на телефона — по тях се връзват срещите с картона (както в уебинара). */
export function phoneKey(phone: string | null | undefined): string | null {
  const d = String(phone ?? "").replace(/\D/g, "");
  return d.length >= 9 ? d.slice(-9) : null;
}

/** Срещите на един човек — по имейл или телефон, без повторения. */
export function bookingsFor<B extends TalkBooking & { attendee_email?: string | null; attendee_phone?: string | null }>(
  index: { byEmail: Map<string, B[]>; byPhone: Map<string, B[]> },
  c: { email?: string | null; phone?: string | null }
): B[] {
  const out = new Map<string, B>();
  const e = (c.email ?? "").trim().toLowerCase();
  const p = phoneKey(c.phone);
  for (const b of (e && index.byEmail.get(e)) || []) out.set(String(b.id ?? b.scheduled_at), b);
  for (const b of (p && index.byPhone.get(p)) || []) out.set(String(b.id ?? b.scheduled_at), b);
  return [...out.values()];
}

/** Индексът на срещите по имейл и телефон. */
export function indexBookings<B extends { attendee_email?: string | null; attendee_phone?: string | null }>(
  rows: readonly B[]
): { byEmail: Map<string, B[]>; byPhone: Map<string, B[]> } {
  const byEmail = new Map<string, B[]>();
  const byPhone = new Map<string, B[]>();
  for (const b of rows) {
    const e = (b.attendee_email ?? "").trim().toLowerCase();
    if (e.includes("@")) byEmail.set(e, [...(byEmail.get(e) ?? []), b]);
    const p = phoneKey(b.attendee_phone);
    if (p) byPhone.set(p, [...(byPhone.get(p) ?? []), b]);
  }
  return { byEmail, byPhone };
}

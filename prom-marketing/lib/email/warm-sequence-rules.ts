/**
 * Топлият кръг — чистите правила (без база, без "server-only"), за да се тестват.
 * Двигателят (четене, изпращане) е в warm-sequence.ts, текстовете — в warm-steps.ts
 * и (v2) steps-firmi-v2.ts / steps-programa.ts, изборът по аудитория — в nurture-rules.ts.
 *
 * Изнесено от warm-sequence.ts на 11.12.2026, когато правилата станаха две версии:
 *   • без флага (`NURTURE_V2` празно) — както досега, но „говорили“ значи
 *     ИСТИНСКИ разговор (razgovor-rules.ts) и 🎓 не получават нищо;
 *   • с флага — новите пътеки (не се яви / не вдигна), 🎓 текстовете, 9-те думи
 *     за старите и залезът.
 * Стоп правилата са общи за двете (спецификацията, „Стоп правилата“).
 */
import { CLOSING_KEY, trackFor, warmStepsFor, type WarmTrack } from "./warm-steps";
import { automationSkipReason } from "./sequence-guard";
import type { BuildCtx, SequenceStep } from "./sequence-layout";
import {
  ALL_NINE_WORD_KEYS,
  C1_KEYS,
  D_MAX_DAYS,
  D_MIN_DAYS,
  MIN_HOURS_BETWEEN,
  NINE_WORDS,
  NINE_WORD_KEYS,
  PROGRAMA_NO_CONSENT_DAYS,
  REPLY_PAUSE_DAYS,
  SUNSET_DAYS,
  SUNSET_STEP,
  TRACKS_FIRMI,
  TRACKS_PROGRAMA,
  WARM_GENERAL_FIRMI_V2,
  isWeekendSofia,
  warmTrackV2,
  type Audience,
} from "./nurture-rules";
import { PROGRAMA_WARM } from "./steps-programa";

/** Дни след последния РАЗГОВОР, преди топлият кръг да проговори. */
export const QUIET_DAYS = 3;

/** Минимум дни между две наши писма — важи и за ръчно пратените. */
export const MIN_GAP_DAYS = 7;

/**
 * След толкова дни студената поредица е изтекла и топлата поема.
 * 12 → 14 (11.12.2026): студената вече стига до ден 11 (s4).
 */
export const COLD_TAIL_DAYS = 14;

/**
 * Контакт, който не е докосван от толкова дни, е архив, а не топъл лийд.
 * Предпазителят пази 147-те исторически лийда, внесени наведнъж през август,
 * от това да получат писмо заради един деплой. При v2 оттук до 180 дни идват
 * само 9-те думи (D), веднъж.
 */
export const MAX_SILENCE_DAYS = 45;

const DAY = 86_400_000;
const HOUR = 3_600_000;

export interface WarmContact {
  id: string;
  full_name: string | null;
  email: string | null;
  stage: string;
  followup_status: string | null;
  created_at: string;
  last_heard_from_at: string | null;
}

export interface Touches {
  /** Първи ИСТИНСКИ разговор (razgovor-rules.ts) — оттук се мери кръгът. */
  firstTalk: number | null;
  /** Последно докосване от която и да е страна (обаждане — и невдигнато, среща, писмо, отговор). */
  lastTouch: number | null;
  /** Последното НАШЕ писмо. */
  lastEmail: number | null;
  /** Изпратените стъпки — по ключ. */
  sentKeys: Set<string>;
  /** Човекът е казал „стига" (и двете системи за отписване, opt-out.ts). */
  optedOut: boolean;

  // ── v2 и общите стоп правила (по избор — старите тестове не ги подават) ──
  /** Кога е тръгнала всяка стъпка — за „след 9-те думи нищо“ и залеза. */
  sentAt?: Map<string, number>;
  /** Говорил ли е (по подразбиране: има firstTalk). */
  talked?: boolean;
  /** Последният истински разговор — тишината след него (QUIET_DAYS). */
  lastTalk?: number | null;
  /** Всички обаждания, и невдигнатите. */
  calls?: number;
  /** Вдигнал и казал „не“ / DQ. */
  saidNo?: boolean;
  heldMeeting?: boolean;
  noShowOpen?: boolean;
  lastNoShowAt?: number | null;
  /** Записан час напред — никакъв маркетинг. */
  futureBooking?: boolean;
  /** „🙋 Пропусната от нас“ без нов разговор/среща след нея — първо обаждането на екипа. */
  missedByUsOpen?: boolean;
  /** Последният „разговор“ е минала среща без отбелязан изход — „след разговора“ чака изхода. */
  meetingUnmarkedOpen?: boolean;
  /** Последният отговор от човека. */
  lastReplyAt?: number | null;
  /** Последната реакция (отговор, гледане, час, разговор) — за залеза. */
  lastReactionAt?: number | null;
  /** 🎓 бележка `marketing_consent=true` — дал е съгласие за седмичните писма. */
  consent?: boolean;
}

export interface WarmOpts {
  /** `NURTURE_V2=on` */
  v2?: boolean;
  /** 🏢 / 🎓 — по подразбиране 🏢 (както беше досега). */
  audience?: Audience;
}

export type WarmDecision = { step: SequenceStep; track: WarmTrack } | { skip: string };

/**
 * Незаинтересованите (followup_status) получават същото съдържание, но на
 * половин темпо. „Не сега" почти никога не значи „никога" — значи „по-рядко".
 * Загубените (lost) по правило не стигат дотук (sequence-guard.ts); при v2 само
 * загубеният, който никога не е вдигнал, получава пътеката „не вдигна“ — също
 * на половин темпо.
 */
export function paceFor(c: Pick<WarmContact, "stage" | "followup_status">): number {
  return c.stage === "lost" || c.followup_status === "not_interested" ? 2 : 1;
}

/**
 * Началото на топлия кръг за един контакт.
 *
 * Първи истински разговор, ако има такъв. Ако няма — 14 дни след влизането,
 * тоест когато студената поредица си е казала думата. При v2 и „не се яви“ —
 * от неявяването (C1 не чака студената да изтече).
 */
export function warmStartAt(c: WarmContact, t: Touches, opts: { noShow?: boolean } = {}): number {
  const candidates = [
    t.firstTalk,
    c.last_heard_from_at ? new Date(c.last_heard_from_at).getTime() : null,
    new Date(c.created_at).getTime() + COLD_TAIL_DAYS * DAY,
    opts.noShow ? (t.lastNoShowAt ?? null) : null,
  ].filter((x): x is number => x !== null);
  return Math.min(...candidates);
}

function within(at: number | null | undefined, now: number, span: number): boolean {
  return !!at && now - at < span;
}

/**
 * Следващата стъпка за този контакт — или причината да мълчим.
 *
 * Върви по РЕДА на писмата, а не по календара: който влиза късно, пак минава
 * през цялото съдържание отначало. Календарът решава само КОГА, не КОЕ.
 */
export function nextWarmStep(c: WarmContact, t: Touches, now: number, opts: WarmOpts = {}): WarmDecision {
  const v2 = !!opts.v2;
  const audience: Audience = opts.audience ?? "ai_avtomatizacii";
  const talked = t.talked ?? t.firstTalk !== null;
  const calls = t.calls ?? 0;

  // Дубликати и won/lost — никога (25.10.2026). При v2: загубеният, който никога
  // не е вдигнал, получава само „не вдигна“ и 9-те думи; казалият „не“ — нищо.
  const guard = automationSkipReason(c);
  const lostNeverTalked = v2 && c.stage === "lost" && calls > 0 && !talked && !t.saidNo;
  if (guard === "duplicate") return { skip: guard };
  if (guard === "stage_excluded" && !lostNeverTalked) return { skip: guard };
  if (t.optedOut) return { skip: "opted_out" };
  if (!c.email) return { skip: "no_email" };
  // 🎓 без флага: пауза, а не писма за фирми до хора, които искат програмата.
  if (audience === "programa" && !v2) return { skip: "programa_paused" };

  // ── Общите стоп правила ─────────────────────────────────────────────────
  if (t.futureBooking) return { skip: "booked" };
  if (t.missedByUsOpen) return { skip: "missed_by_us" };
  if (within(t.lastReplyAt, now, REPLY_PAUSE_DAYS * DAY)) return { skip: "replied_pause" };
  if (within(t.lastEmail, now, MIN_HOURS_BETWEEN * HOUR)) return { skip: "today_has_email" };

  const decision = v2 ? nextV2(c, t, now, audience, { talked, calls, lostNeverTalked }) : nextV1(c, t, now, talked);
  if ("skip" in decision) return decision;
  // „Радвам се, че се чухме“ не тръгва за среща, на която още никой не е отбелязал изход —
  // може да не се е явил или да сме я пропуснали ние. Другите пътеки (оферта, презентация…) — както досега.
  if (decision.track === "govorili" && t.meetingUnmarkedOpen) return { skip: "meeting_unmarked" };
  // Събота и неделя топлата мълчи (Europe/Sofia). C1 („не се яви“) е по заявката — тръгва винаги.
  if (isWeekendSofia(now) && !C1_KEYS.includes(decision.step.key)) return { skip: "weekend" };
  return decision;
}

/** Без флага — старият кръг, с поправеното „говорили“. */
function nextV1(c: WarmContact, t: Touches, now: number, talked: boolean): WarmDecision {
  const pace = paceFor(c);
  const lastTouch = t.lastTouch ?? 0;
  if (lastTouch && now - lastTouch > MAX_SILENCE_DAYS * DAY) return { skip: "too_cold" };
  if (!lastTouch && now - new Date(c.created_at).getTime() > MAX_SILENCE_DAYS * DAY) return { skip: "too_cold" };

  // Току-що сме говорили — човекът няма нужда от писмо утре сутрин.
  if (lastTouch && now - lastTouch < QUIET_DAYS * DAY) return { skip: "just_talked" };

  const track = trackFor(c, talked);
  const steps = warmStepsFor(track);
  const ctx: BuildCtx = { stage: c.stage, followupStatus: c.followup_status };

  const start = warmStartAt(c, t);
  if (now - start < steps[0].afterDays * pace * DAY) return { skip: "not_started" };

  const step = steps.find((s) => !t.sentKeys.has(s.key) && !s.skipFor?.(ctx));
  if (!step) return { skip: "sequence_done" };

  // Между две наши писма стои разстояние, независимо кой ги е пратил — ръчният
  // имейл на Ивайло също се брои. Писмата след оферта вървят по-начесто
  // (`gapDays`); след „трите врати" темпото пада наполовина.
  const slow = t.sentKeys.has(CLOSING_KEY) ? 2 : 1;
  const gap = (step.gapDays ?? MIN_GAP_DAYS) * pace * slow;
  if (t.lastEmail && now - t.lastEmail < gap * DAY) return { skip: "too_soon" };

  return { step, track };
}

/** С флага — пътеките по аудитория, 9-те думи, залезът. */
function nextV2(
  c: WarmContact,
  t: Touches,
  now: number,
  audience: Audience,
  s: { talked: boolean; calls: number; lostNeverTalked: boolean }
): WarmDecision {
  const pace = paceFor(c);
  const sentAt = t.sentAt ?? new Map<string, number>();
  const nineKeys = NINE_WORD_KEYS[audience];
  const nineSent = nineKeys.some((k) => t.sentKeys.has(k));
  // Загубеният, който не е вдигнал: пътеката „не вдигна“ завършва с писмо от 9 думи —
  // след него не идва второ (D), той е казал всичко с мълчанието си.
  const anyNineSent = [...t.sentKeys].some((k) => ALL_NINE_WORD_KEYS.has(k));
  const reaction = t.lastReactionAt ?? null;

  // След D (реактивацията от 9 думи) — нищо, освен ако човекът е реагирал след него.
  const dAt = sentAt.get(NINE_WORDS[audience].key) ?? null;
  if (dAt !== null && (reaction === null || reaction <= dAt)) return { skip: "after_9dumi" };

  // D: без допир 45–180 дни и без проведена среща → 9-те думи веднъж. По-старо — архив.
  const lastTouch = t.lastTouch ?? new Date(c.created_at).getTime();
  const silence = now - lastTouch;
  if (silence > MAX_SILENCE_DAYS * DAY) {
    if (silence >= D_MIN_DAYS * DAY && silence <= D_MAX_DAYS * DAY && !t.heldMeeting && !nineSent && !(s.lostNeverTalked && anyNineSent)) {
      return { step: NINE_WORDS[audience], track: "obshta" };
    }
    return { skip: "too_cold" };
  }

  // Тишината след ИСТИНСКИ разговор. Невдигнатото обаждане не е разговор.
  if (within(t.lastTalk ?? null, now, QUIET_DAYS * DAY)) return { skip: "just_talked" };

  const track = warmTrackV2(c, { talked: s.talked, calls: s.calls, noShowOpen: !!t.noShowOpen, lostNeverTalked: s.lostNeverTalked });
  const start = warmStartAt(c, t, { noShow: track === "neyavil" });

  // Залез: 120 дни в кръга без никаква реакция → „да продължа ли да ти пиша?“ и край.
  const sunset = SUNSET_STEP[audience];
  const sinceReaction = now - Math.max(start, reaction ?? 0);
  if (sinceReaction >= SUNSET_DAYS * DAY && !s.lostNeverTalked) {
    if (t.sentKeys.has(sunset.key)) return { skip: "sunset_done" };
    return { step: sunset, track };
  }

  let steps: SequenceStep[];
  if (audience === "ai_avtomatizacii") {
    // Загубеният, който не е вдигнал: само „не вдигна“ (последното в нея е 9-те думи).
    steps = s.lostNeverTalked ? [...TRACKS_FIRMI.ne_vdigna] : [...TRACKS_FIRMI[track], ...WARM_GENERAL_FIRMI_V2];
  } else {
    const own = TRACKS_PROGRAMA[track];
    if (own === null) return { skip: "programa_late_stage" };
    if (s.lostNeverTalked) steps = [...own];
    else if (t.consent) steps = [...own, ...PROGRAMA_WARM];
    else if (now - new Date(c.created_at).getTime() <= PROGRAMA_NO_CONSENT_DAYS * DAY) steps = own;
    // Без съгласие след 30-ия ден: 9-те думи веднъж и край.
    else steps = [NINE_WORDS.programa];
    // 🎓 9-те думи (g5 от студената или D) — само веднъж.
    if (nineSent) steps = steps.filter((x) => !nineKeys.includes(x.key));
    if (steps.length === 0) return { skip: t.consent ? "sequence_done" : "programa_no_consent" };
  }

  const ctx: BuildCtx = { stage: c.stage, followupStatus: c.followup_status, produkt: audience };
  if (now - start < steps[0].afterDays * pace * DAY) return { skip: "not_started" };

  const step = steps.find((x) => !t.sentKeys.has(x.key) && !x.skipFor?.(ctx));
  if (!step) return { skip: "sequence_done" };

  const slow = t.sentKeys.has(CLOSING_KEY) ? 2 : 1;
  const gap = (step.gapDays ?? MIN_GAP_DAYS) * pace * slow;
  if (t.lastEmail && now - t.lastEmail < gap * DAY) return { skip: "too_soon" };

  return { step, track };
}

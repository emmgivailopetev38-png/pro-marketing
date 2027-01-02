import "server-only";
import { WARM_SEQUENCE, subjectFor, type WarmTrack } from "./warm-steps";
import { firstName, type BuildCtx, type SequenceStep } from "./sequence-layout";
import { consentUrl, unsubscribeUrl } from "./unsubscribe-token";
import { loadClientMap } from "./klienti";
import { normEmail, type ClientWhy } from "./klienti-rules";
import type { createServiceClient } from "@/lib/supabase/service";
import { AUTOMATION_EXCLUDED_STAGES } from "./sequence-guard";
import { produktZaKontakti } from "@/lib/leads/produkt-db";
import { bezAvtomatiki } from "@/lib/leads/afiliat";
import { KAMPANIA_IZVOR } from "@/lib/team/kampania-rules";
import { bookingsFor, talkSignals } from "./razgovor-rules";
import { isOptedOut, loadOptOuts } from "./opt-out";
import {
  C1_KEYS,
  DAILY_CAP,
  D_KEYS,
  D_MAX_DAYS,
  D_PER_DAY,
  WARM_MAX_PER_RUN,
  audienceFor,
  nurtureV2,
  wantsConsentLink,
  warmFlowOf,
  type Audience,
  type Flow,
} from "./nurture-rules";
import { MAX_SILENCE_DAYS, nextWarmStep, type Touches, type WarmContact } from "./warm-sequence-rules";
import { temaSIme } from "./steps-firmi-v2";
import { deliverSequenceEmail, pause, replyToAddress, senderFor, type Sender } from "./sequence-send";
import { hasConsent, loadBookingIndex, loadChatLiidove, loadConsents, loadSentToday, loadSignalActivities, rowsOrThrow } from "./sequence-data";

type Sb = ReturnType<typeof createServiceClient>;

/**
 * ТОПЛИЯТ КРЪГ — автоматичните писма след студената поредица.
 *
 * Студената поредица (`lead-sequence.ts`) спира при първия признак на живот:
 * истински разговор, записан час или отговор. Тук поредицата поема нататък и НЕ
 * спира при разговор — целта е човекът да стои топъл между чуванията, с полезни
 * неща вместо с напомняния.
 *
 * Кой влиза:
 *   • всеки, който вече е говорил с нас (истински разговор — razgovor-rules.ts —,
 *     проведена среща, отговор, чуване), И
 *   • всеки, при когото студената поредица е изтекла (14 дни след влизането),
 * стига да е бил докоснат в последните `MAX_SILENCE_DAYS` дни. При NURTURE_V2=on
 * по-старите (45–180 дни без допир, без проведена среща) получават веднъж 9-те думи.
 *
 * Кой НЕ влиза:
 *   • клиентите и хората в програмата — `won`, платили, Академията, ръчният
 *     знак `no_auto_email`, проформа (klienti-rules.ts). Важи и за другите им
 *     картони със същия имейл;
 *   • отписалите се — от поредиците ИЛИ от уебинара (opt-out.ts), по картон и по имейл;
 *   • записалите си час напред; отговорилите в последните 14 дни; събота и неделя;
 *     който днес вече е получил автоматично писмо (стоп правилата, warm-sequence-rules.ts);
 *   • оставилите телефон в чата на сайта, с които още не сме говорили — политиката им
 *     обещава писма само по запитването (loadChatLiidove, sequence-data.ts);
 *   • 🎓 без флага — пауза (не получават писма за фирми).
 *
 * Кое писмо — решава пътеката (warm-sequence-rules.ts → nurture-rules.ts):
 * оферта > презентация > не се яви > говорили > не вдигна > общ кръг.
 */

/** Етапи, при които автоматиката мълчи — won и lost (sequence-guard.ts, 25.10.2026). */
const EXCLUDED_STAGES = AUTOMATION_EXCLUDED_STAGES;

/** Активности, които броим за „докоснахме се" — meta_lead/website_form не са. */
const TOUCH_TYPES = ["call", "meeting", "email_sent", "email_received"];

/** Пауза между две писма от един подател — Resend приема ~2 заявки в секунда. */
const SEND_PAUSE_MS = 300;

const DAY = 86_400_000;

/** Обратна съвместимост — правилата живеят в warm-sequence-rules.ts. */
export { nextWarmStep, warmStartAt } from "./warm-sequence-rules";

/** Изпраща една топла стъпка. Идемпотентно по (contact_id, step.key). */
export async function sendWarmStep(args: {
  supabase: Sb;
  contactId: string;
  to: string;
  fullName: string | null;
  stage: string;
  followupStatus?: string | null;
  track?: WarmTrack;
  step: SequenceStep;
  /** 🏢 / 🎓 — без стойност 🏢 */
  produkt?: Audience;
  /** 🎓 дал съгласие — без линка „Да, пращай ми“ */
  consent?: boolean;
  flow?: Flow;
}): Promise<{ sent: boolean; skipped?: string; error?: string }> {
  const { supabase, contactId, to, fullName, stage, followupStatus, track, step } = args;
  const audience: Audience = args.produkt ?? "ai_avtomatizacii";

  // .limit(1), не .maybeSingle(): при два записа за една стъпка maybeSingle
  // връща грешка без данни — и писмото тръгваше пак (10.11.2026).
  const { data: already, error: alreadyErr } = await supabase
    .from("contact_activities")
    .select("id")
    .eq("contact_id", contactId)
    .eq("activity_type", "email_sent")
    .contains("metadata", { seq_step: step.key })
    .limit(1);
  if (alreadyErr) return { sent: false, skipped: "already_check_failed" };
  if (already && already.length > 0) return { sent: false, skipped: "already_sent" };

  const flow: Flow = args.flow ?? warmFlowOf(step.key, track ?? "obshta", audience);
  const unsub = unsubscribeUrl(contactId);
  const ctx: BuildCtx = {
    contactId,
    stage,
    followupStatus,
    unsubscribeUrl: unsub,
    produkt: audience,
    src: step.key,
    consentUrl: wantsConsentLink({ audience, consent: !!args.consent, flow, step }) ? consentUrl(contactId) : undefined,
  };
  const name = firstName(fullName);
  const { html, text } = step.build(name, ctx);
  // Писмата от 9 думи и залезът имат за тема името (temaSIme, steps-firmi-v2.ts).
  const subject = temaSIme({ ...step, subject: subjectFor(step, ctx) }, name);

  // Тестовият режим праща всичко на един адрес — така целият кръг се чете от
  // истинска пощенска кутия, преди да тръгне към хора.
  const testTo = process.env.WARM_SEQUENCE_TEST_TO;
  const recipient = testTo || to;
  const finalSubject = testTo ? `[тест → ${to}] ${subject}` : subject;

  const res = await deliverSequenceEmail({
    audience,
    to: recipient,
    subject: finalSubject,
    html,
    text,
    unsubscribeUrl: unsub,
    flow: "warm_sequence",
    stepKey: step.key,
    idempotencyKey: `warm:${contactId}:${step.key}${testTo ? ":test" : ""}`,
  });

  if (res.error) {
    await supabase.from("contact_activities").insert({
      contact_id: contactId,
      activity_type: "note",
      title: `Топлият имейл не тръгна (${step.key})`,
      body: res.error,
      metadata: { warm_step_failed: step.key, produkt: audience, sender: res.sender },
      created_by: "warm_sequence",
    });
    return { sent: false, error: res.error };
  }

  await supabase.from("contact_activities").insert({
    contact_id: contactId,
    activity_type: "email_sent",
    title: `Топъл кръг · ${subject}`,
    body: `Автоматично писмо${audience === "programa" ? " (🎓 програмата)" : ""} до ${to}. Отговорите идват на ${replyToAddress()}.`,
    metadata: {
      seq_step: step.key,
      warm: true,
      warm_track: track ?? null,
      warm_flow: flow,
      produkt: audience,
      sender: res.sender,
      resend_id: res.id,
      to: recipient,
      auto: true,
    },
    created_by: "warm_sequence",
  });
  return { sent: true };
}

interface WarmRow extends WarmContact {
  phone: string | null;
  source: string | null;
  company: string | null;
  business: string | null;
}

export interface WarmDetail {
  contact_id: string;
  name: string | null;
  step: string;
  track: WarmTrack;
  audience: Audience;
  flow: Flow;
}

export interface WarmResult {
  mode: "off" | "dry" | "live";
  v2: boolean;
  checked: number;
  sent: number;
  skipped: Record<string, number>;
  details: WarmDetail[];
}

/**
 * Един такт на топлия кръг. Върви в дневния крон, след студената поредица.
 *
 * Праща наистина. `WARM_SEQUENCE_ENABLED=false` го спира изцяло, `=dry` го
 * връща в пробен режим — смята кого би докоснал и не праща нищо.
 */
export async function runWarmSequence(supabase: Sb, opts: { deadline?: number } = {}): Promise<WarmResult> {
  const enabled = (process.env.WARM_SEQUENCE_ENABLED ?? "").toLowerCase();
  const mode: "off" | "dry" | "live" = enabled === "false" ? "off" : enabled === "dry" ? "dry" : "live";
  const v2 = nurtureV2();
  const out: WarmResult = { mode, v2, checked: 0, sent: 0, skipped: {}, details: [] };
  if (mode === "off") return out;
  const skip = (why: string) => (out.skipped[why] = (out.skipped[why] ?? 0) + 1);

  const now = Date.now();
  // v2: и до 180 дни назад (9-те думи), и загубените (само „не вдигна“, ако никога не са вдигнали).
  const floor = new Date(now - (v2 ? D_MAX_DAYS : MAX_SILENCE_DAYS) * DAY).toISOString();
  const excluded = `(${(v2 ? EXCLUDED_STAGES.filter((s) => s !== "lost") : EXCLUDED_STAGES).join(",")})`;

  // Всичко се чете на страници (allRows). До 10.11.2026 тук имаше .limit(300) и
  // кръгът не виждаше част от пратените писма и отказите. Не се прочете ли нещо —
  // грешката се хвърля ПРЕДИ първото писмо: днес не тръгва нищо, а сутрешният
  // отчет казва „Топлият кръг: грешка — …“ вместо тих празен ден.
  const contacts = await rowsOrThrow<WarmRow>("хората", (from, to) =>
    supabase
      .from("contacts")
      .select("id, full_name, email, phone, stage, followup_status, created_at, last_heard_from_at, updated_at, source, company, business")
      .not("stage", "in", excluded)
      .not("email", "is", null)
      // Тригерът contact_activities_bump_parent мести updated_at при всяка нова
      // активност (вкл. нашите писма) — затова този прозорец не изпуска никого.
      .gte("updated_at", floor)
      .order("updated_at", { ascending: false })
      .order("id", { ascending: true })
      .range(from, to)
  );
  if (contacts.length === 0) return out;

  const [acts, bookings, optOuts, produkti, consents, sentToday, otChata] = await Promise.all([
    loadSignalActivities(supabase, contacts.map((c) => c.id)),
    loadBookingIndex(supabase),
    loadOptOuts(supabase),
    produktZaKontakti(supabase, contacts),
    v2 ? loadConsents(supabase) : Promise.resolve({ ids: new Set<string>(), emails: new Set<string>() }),
    loadSentToday(supabase, now),
    loadChatLiidove(supabase, contacts.filter((c) => c.source === "website_form").map((c) => c.id)),
  ]).catch((e) => {
    throw new Error(`топлият кръг: ${e instanceof Error ? e.message : String(e)}`);
  });

  // Клиентите не получават автоматични писма. Не се знае ли кои са — днес
  // не тръгва нищо, утре пак: пропуснато писмо е по-евтино от писмо до клиент.
  let clients: Map<string, ClientWhy>;
  try {
    clients = await loadClientMap(contacts, supabase);
  } catch (e) {
    throw new Error(`топлият кръг не провери кои са клиенти: ${e instanceof Error ? e.message : String(e)}`);
  }

  // ── 1. Решенията — чисти, за всички (warm-sequence-rules.ts) ─────────────
  type Plan = { c: WarmRow; step: SequenceStep; track: WarmTrack; audience: Audience; flow: Flow; consent: boolean; lastEmail: number };
  const plans: Plan[] = [];
  for (const c of contacts) {
    out.checked++;
    const clientWhy = clients.get(c.id);
    if (clientWhy) {
      skip(`client_${clientWhy}`);
      continue;
    }
    // „➕ Нов лийд“ на ръка — хората от мрежата на екипа не получават автоматични писма (11.12.2026)
    // И препоръчаните от афилиейт (22.12.2026): човекът не е попълвал наша форма.
    if (bezAvtomatiki(c.source)) {
      skip("ruchen_liid");
      continue;
    }
    // От въпросника на кампанията (02.01.2027): писмата към тези хора са на маркетинг екипа, от нас автоматично нищо.
    if (c.source === KAMPANIA_IZVOR) {
      skip("kampania_liid");
      continue;
    }
    const audience = audienceFor(produkti.get(c.id) ?? null, c.source);
    if (!audience) {
      skip("no_audience");
      continue;
    }
    const mine = acts.get(c.id) ?? [];
    const sig = talkSignals({ activities: mine, bookings: bookingsFor(bookings, c), lastHeardFromAt: c.last_heard_from_at, now });
    // Остави телефон в чата: и студената поредица го прескача. Говорили ли сме, кръгът важи както за всички.
    if (otChata.has(c.id) && !sig.talked) {
      skip("chat_liid");
      continue;
    }
    const consent = hasConsent(consents, c);
    const t: Touches = {
      firstTalk: sig.firstTalkAt,
      lastTouch: null,
      lastEmail: null,
      sentKeys: new Set(),
      sentAt: new Map(),
      optedOut: isOptedOut(optOuts, c),
      talked: sig.talked,
      lastTalk: sig.lastTalkAt,
      calls: sig.calls,
      saidNo: sig.saidNo,
      heldMeeting: sig.heldMeeting,
      noShowOpen: sig.noShowOpen,
      lastNoShowAt: sig.lastNoShowAt,
      futureBooking: sig.futureBooking,
      missedByUsOpen: sig.missedByUsOpen,
      meetingUnmarkedOpen: sig.meetingUnmarkedOpen,
      lastReplyAt: sig.lastReplyAt,
      lastReactionAt: sig.lastReactionAt,
      consent,
    };
    for (const a of mine) {
      const at = Date.parse(a.occurred_at ?? a.created_at);
      if (!Number.isFinite(at)) continue;
      const meta = (a.metadata ?? {}) as Record<string, unknown>;
      if (a.activity_type === "email_sent") {
        if (typeof meta.seq_step === "string") {
          t.sentKeys.add(meta.seq_step);
          t.sentAt!.set(meta.seq_step, Math.max(t.sentAt!.get(meta.seq_step) ?? 0, at));
        }
        t.lastEmail = t.lastEmail === null ? at : Math.max(t.lastEmail, at);
      }
      if (!TOUCH_TYPES.includes(a.activity_type)) continue;
      // Предстояща среща е в бъдещето — допирът е днес, не тогава.
      const touchAt = Math.min(at, now);
      t.lastTouch = t.lastTouch === null ? touchAt : Math.max(t.lastTouch, touchAt);
    }

    const decision = nextWarmStep(c, t, now, { v2, audience });
    if ("skip" in decision) {
      skip(decision.skip);
      continue;
    }
    plans.push({
      c,
      step: decision.step,
      track: decision.track,
      audience,
      flow: warmFlowOf(decision.step.key, decision.track, audience),
      consent,
      lastEmail: t.lastEmail ?? 0,
    });
  }

  // ── 2. Редът: C1 („не се яви“) първо, после най-дълго чакалите ───────────
  // Таванът е на ден, а чакащите са стотици — старата подредба по updated_at
  // даваше реда винаги на едни и същи картони.
  plans.sort((a, b) => {
    const ca = C1_KEYS.includes(a.step.key) ? 0 : 1;
    const cb = C1_KEYS.includes(b.step.key) ? 0 : 1;
    return ca - cb || a.lastEmail - b.lastEmail;
  });

  // ── 3. Таваните: на пускане (🏢 35 / 🎓 40), на ден за подател (60), 9-те думи (15/ден) ──
  const left: Record<Sender, number> = {
    promarketing: DAILY_CAP.ai_avtomatizacii - sentToday.bySender.promarketing,
    ivailopetev: DAILY_CAP.programa - sentToday.bySender.ivailopetev,
  };
  const perRun: Record<Audience, number> = { ai_avtomatizacii: 0, programa: 0 };
  const d9Left: Record<Audience, number> = {
    ai_avtomatizacii: D_PER_DAY - sentToday.d9.ai_avtomatizacii,
    programa: D_PER_DAY - sentToday.d9.programa,
  };
  const sentTo = new Set<string>();
  const lanes = new Map<Sender, Plan[]>();
  for (const p of plans) {
    // Два картона с един имейл → едно писмо, не две в една сутрин.
    const email = normEmail(p.c.email);
    if (email && sentTo.has(email)) {
      skip("same_email_today");
      continue;
    }
    const sender = senderFor(p.audience);
    const isC1 = C1_KEYS.includes(p.step.key);
    if (!isC1 && perRun[p.audience] >= WARM_MAX_PER_RUN[p.audience]) {
      skip("run_cap");
      continue;
    }
    if (!isC1 && left[sender] <= 0) {
      skip("daily_cap");
      continue;
    }
    if (D_KEYS.includes(p.step.key)) {
      if (d9Left[p.audience] <= 0) {
        skip("d_cap");
        continue;
      }
      d9Left[p.audience]--;
    }
    perRun[p.audience]++;
    left[sender]--;
    if (email) sentTo.add(email);
    if (mode === "dry") {
      out.details.push({ contact_id: p.c.id, name: p.c.full_name, step: p.step.key, track: p.track, audience: p.audience, flow: p.flow });
      skip("dry_run");
      continue;
    }
    lanes.set(sender, [...(lanes.get(sender) ?? []), p]);
  }

  // ── 4. Изпращането — двата подателя едновременно, всеки със своята пауза ──
  await Promise.all(
    [...lanes.values()].map(async (lane) => {
      for (const p of lane) {
        if (opts.deadline && Date.now() > opts.deadline) {
          skip("deadline");
          continue;
        }
        const res = await sendWarmStep({
          supabase,
          contactId: p.c.id,
          to: p.c.email!,
          fullName: p.c.full_name,
          stage: p.c.stage,
          followupStatus: p.c.followup_status,
          track: p.track,
          step: p.step,
          produkt: p.audience,
          consent: p.consent,
          flow: p.flow,
        });
        if (res.sent) {
          out.sent++;
          out.details.push({ contact_id: p.c.id, name: p.c.full_name, step: p.step.key, track: p.track, audience: p.audience, flow: p.flow });
        } else skip(res.skipped ?? res.error ?? "unknown");
        await pause(SEND_PAUSE_MS);
      }
    })
  );

  return out;
}

/** Обратна съвместимост за тестовете и прегледа. */
export { WARM_SEQUENCE };

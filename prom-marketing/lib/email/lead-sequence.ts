import "server-only";
import { LEAD_SEQUENCE, LEAD_SOURCES } from "./lead-steps";
import { firstName, type BuildCtx, type SequenceStep } from "./sequence-layout";
import { consentUrl, unsubscribeUrl } from "./unsubscribe-token";
import { automationSkipReason } from "./sequence-guard";
import { loadClientMap } from "./klienti";
import { normEmail } from "./klienti-rules";
import { magnetStepFor } from "@/lib/leads/meta-lead-rules";
import { produktZaKontakti } from "@/lib/leads/produkt-db";
import { bookingsFor, talkSignals } from "./razgovor-rules";
import { isContactOptedOut, isOptedOut, loadOptOuts } from "./opt-out";
import {
  DAILY_CAP,
  PROGRAMA_COLD_SOURCES,
  WARM_KEYS,
  coldPlan,
  dueColdStep,
  hoursSince,
  nurtureV2,
  wantsConsentLink,
  type Audience,
} from "./nurture-rules";
import { PROGRAMA_COLD } from "./steps-programa";
import { temaSIme } from "./steps-firmi-v2";
import { deliverSequenceEmail, pause, replyToAddress, senderFor, type Sender } from "./sequence-send";
import { hasConsent, loadBookingIndex, loadChatLiidove, loadConsents, loadSentToday, loadSignalActivities } from "./sequence-data";
import type { createServiceClient } from "@/lib/supabase/service";

type Sb = ReturnType<typeof createServiceClient>;

/** Текстовете живеят в `lead-steps.ts` (и v2 файловете); тук е само изпращането. */
export { LEAD_SEQUENCE };

/**
 * Изпраща една стъпка. Идемпотентно по (contact_id, step.key) — и в базата, и в
 * Resend (Idempotency-Key), за да не тръгне второ писмо, ако уебхукът и кронът
 * се засекат.
 *
 * 🏢 (по подразбиране) тръгва от promarketing.pw, 🎓 — от ivailopetev.com
 * (sequence-send.ts). 🎓 без съгласие получава в долната част „Да, пращай ми“.
 */
export async function sendSequenceStep(args: {
  supabase: Sb;
  contactId: string;
  to: string;
  fullName: string | null;
  step: SequenceStep;
  source?: string;
  /** 🏢 / 🎓 — без стойност 🏢 (както досега) */
  produkt?: Audience;
  /** 🎓: вече е казал „да“ на седмичните писма → без линка за съгласие */
  consent?: boolean;
}): Promise<{ sent: boolean; skipped?: string; error?: string }> {
  const { supabase, contactId, to, fullName, step, source } = args;
  const audience: Audience = args.produkt ?? "ai_avtomatizacii";

  const { data: already, error: alreadyErr } = await supabase
    .from("contact_activities")
    .select("id")
    .eq("contact_id", contactId)
    .eq("activity_type", "email_sent")
    .contains("metadata", { seq_step: step.key })
    .limit(1);
  if (alreadyErr) return { sent: false, skipped: "already_check_failed" };
  if (already && already.length > 0) return { sent: false, skipped: "already_sent" };

  const unsub = unsubscribeUrl(contactId);
  const ctx: BuildCtx = {
    contactId,
    source,
    unsubscribeUrl: unsub,
    produkt: audience,
    src: step.key,
    consentUrl: wantsConsentLink({ audience, consent: !!args.consent, flow: "studena", step }) ? consentUrl(contactId) : undefined,
  };
  const name = firstName(fullName);
  const { html, text } = step.build(name, ctx);
  // Писмата от 9 думи и „да продължа ли“ имат за тема името (steps-firmi-v2.ts); другите — step.subject.
  const subject = temaSIme(step, name);
  const res = await deliverSequenceEmail({
    audience,
    to,
    subject,
    html,
    text,
    unsubscribeUrl: unsub,
    flow: "lead_sequence",
    stepKey: step.key,
    idempotencyKey: `seq:${contactId}:${step.key}`,
  });

  if (res.error) {
    await supabase.from("contact_activities").insert({
      contact_id: contactId,
      activity_type: "note",
      title: `Имейлът от поредицата не тръгна (${step.key})`,
      body: res.error,
      metadata: { seq_step_failed: step.key, produkt: audience, sender: res.sender },
      created_by: "lead_sequence",
    });
    return { sent: false, error: res.error };
  }

  await supabase.from("contact_activities").insert({
    contact_id: contactId,
    activity_type: "email_sent",
    title: `Поредица · ${subject}`,
    body: `Автоматичен ${audience === "programa" ? "имейл (🎓 програмата)" : "продажбен имейл"} до ${to}. Отговорите отиват на ${replyToAddress()}.`,
    metadata: {
      seq_step: step.key,
      ...(step.variant ? { seq_variant: step.variant } : {}),
      produkt: audience,
      sender: res.sender,
      resend_id: res.id,
      to,
      auto: true,
    },
    created_by: "lead_sequence",
  });
  return { sent: true };
}

/**
 * Материалът на лийд магнит (наръчникът, курсът…) до човек, който ВЕЧЕ има
 * картон. Новият картон получава първото писмо на поредицата направо в
 * webhook-а; досега старият не получаваше нищо — нито материала, който току-що
 * е поискал. Веднъж на вариант: ако вече е получил същия материал (като първо
 * писмо или оттук), не тръгва втори път. Форма, която не е магнит — нищо.
 */
export async function sendMagnetToExisting(args: {
  supabase: Sb;
  contactId: string;
  to: string;
  fullName: string | null;
  formId: string | null | undefined;
}): Promise<{ sent: boolean; skipped?: string; error?: string }> {
  const step = magnetStepFor(args.formId, false);
  if (!step?.variant) return { sent: false, skipped: "not_magnet" };
  const { data: got } = await args.supabase
    .from("contact_activities")
    .select("id")
    .eq("contact_id", args.contactId)
    .eq("activity_type", "email_sent")
    .contains("metadata", { seq_variant: step.variant })
    .limit(1);
  if ((got ?? []).length > 0) return { sent: false, skipped: "already_has_it" };
  return sendSequenceStep({ supabase: args.supabase, contactId: args.contactId, to: args.to, fullName: args.fullName, step });
}

/**
 * 🎓 Първото писмо (g1) веднага след формата на /konsultacia или /programa
 * (`app/api/lead`, само при NURTURE_V2=on). Писмо по заявката — тръгва и в
 * събота, и без 20-часовата пауза; спират го само клиент, отписан, дубликат,
 * won/lost. Идемпотентно по ключа — повторна заявка не праща второ.
 */
export async function sendProgramaFirstNow(supabase: Sb, contactId: string): Promise<{ sent: boolean; skipped?: string; error?: string }> {
  if (!nurtureV2()) return { sent: false, skipped: "v2_off" };
  const { data } = await supabase.from("contacts").select("id, full_name, email, stage, followup_status, source").eq("id", contactId).maybeSingle();
  const c = data as { id: string; full_name: string | null; email: string | null; stage: string; followup_status: string | null; source: string | null } | null;
  if (!c) return { sent: false, skipped: "no_contact" };
  if (!c.email) return { sent: false, skipped: "no_email" };
  const guard = automationSkipReason(c);
  if (guard) return { sent: false, skipped: guard };
  try {
    if (await isContactOptedOut(supabase, c)) return { sent: false, skipped: "opted_out" };
    const clients = await loadClientMap([{ id: c.id, email: c.email, stage: c.stage, followup_status: c.followup_status }], supabase);
    if (clients.has(c.id)) return { sent: false, skipped: "client" };
  } catch (e) {
    return { sent: false, error: e instanceof Error ? e.message : String(e) };
  }
  const { data: cons } = await supabase
    .from("contact_activities")
    .select("id")
    .eq("contact_id", c.id)
    .eq("metadata->>marketing_consent", "true")
    .limit(1);
  return sendSequenceStep({
    supabase,
    contactId: c.id,
    to: c.email,
    fullName: c.full_name,
    step: PROGRAMA_COLD[0],
    source: c.source ?? undefined,
    produkt: "programa",
    consent: (cons ?? []).length > 0,
  });
}

/**
 * ПРЕДПАЗИТЕЛ: поредицата важи само за лийдове, влезли СЛЕД този момент.
 * Без него един деплой би изсипал продажбени имейли върху 163-те исторически
 * лийда, внесени на 21.08 — хора отпреди месеци, които не чакат нищо от нас.
 * Не се пипа назад във времето.
 */
const SEQUENCE_EPOCH = "2026-08-21T12:00:00+03:00";

/** Втори предпазител: нищо по-старо от 30 дни не влиза в поредица. */
const MAX_AGE_DAYS = 30;

/** Трети предпазител: таван на изпратените за едно пускане — за всяка аудитория. */
const MAX_PER_RUN = 40;

/** Пауза между две писма от един подател — Resend приема ~2 заявки в секунда. */
const SEND_PAUSE_MS = 300;

interface SeqContact {
  id: string;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  stage: string;
  source: string;
  source_ref: string | null;
  created_at: string;
  last_heard_from_at: string | null;
  company: string | null;
  business: string | null;
}

export interface LeadSequenceResult {
  v2: boolean;
  checked: number;
  sent: number;
  skipped: number;
  /** защо не е тръгнало — по причина */
  skippedBy: Record<string, number>;
  /** пратени по аудитория */
  byAudience: Record<Audience, number>;
  details: Array<{ contact_id: string; step: string; audience: Audience }>;
}

/**
 * Минава лийдовете и изпраща следващата дължима стъпка.
 *
 * Спира поредицата, ако човекът е реагирал: етапът е мръднал напред, говорили
 * сме (ИСТИНСКИ разговор — razgovor-rules.ts; невдигнатото обаждане от 11.12.2026
 * вече НЕ спира писмата, бъг 1), писал ни е, записал си е час, или топлият кръг
 * вече е поел. Продажбен имейл до човек, който вече е вдигнал телефона, е
 * по-скъп от пропуснат имейл.
 *
 * Лийдовете от гласовата реклама (`voice_web`) влизат тук от 05.09.2026.
 * Разговорът им с агента НЕ се брои за „чули сме се": това беше машина, не Ивайло.
 *
 * 🎓 (konsultacia / programa / Meta формата за програмата) — само при NURTURE_V2=on;
 * без флага 🎓 не получава нищо оттук (никога текстове за фирми).
 */
export async function runLeadSequence(supabase: Sb, opts: { deadline?: number } = {}): Promise<LeadSequenceResult> {
  const v2 = nurtureV2();
  const out: LeadSequenceResult = {
    v2,
    checked: 0,
    sent: 0,
    skipped: 0,
    skippedBy: {},
    byAudience: { ai_avtomatizacii: 0, programa: 0 },
    details: [],
  };
  if (process.env.LEAD_SEQUENCE_ENABLED === "false") return out;
  const skip = (why: string) => {
    out.skipped++;
    out.skippedBy[why] = (out.skippedBy[why] ?? 0) + 1;
  };

  const now = Date.now();
  const epoch = new Date(SEQUENCE_EPOCH).toISOString();
  const oldest = new Date(now - MAX_AGE_DAYS * 86400_000).toISOString();
  const floor = epoch > oldest ? epoch : oldest;
  const sources = v2 ? [...LEAD_SOURCES, ...PROGRAMA_COLD_SOURCES] : [...LEAD_SOURCES];

  const { data: rows, error } = await supabase
    .from("contacts")
    .select("id, full_name, email, phone, stage, source, source_ref, created_at, last_heard_from_at, company, business")
    .in("source", sources)
    .in("stage", ["lead", "contacted"])
    .not("email", "is", null)
    .gte("created_at", floor)
    .order("created_at", { ascending: true })
    .limit(400);
  if (error) throw new Error(`студената не прочете лийдовете: ${error.message}`);

  const contacts = (rows ?? []) as SeqContact[];
  if (contacts.length === 0) return out;
  const ids = contacts.map((c) => c.id);

  // Всичко, по което се решава — не се ли прочете нещо, днес не тръгва нищо
  // (грешката стига до сутрешния отчет), вместо писмо до човек, който е казал „стига“.
  const [acts, bookings, optOuts, produkti, consents, sentToday, otChata] = await Promise.all([
    loadSignalActivities(supabase, ids),
    loadBookingIndex(supabase),
    loadOptOuts(supabase),
    produktZaKontakti(supabase, contacts),
    v2 ? loadConsents(supabase) : Promise.resolve({ ids: new Set<string>(), emails: new Set<string>() }),
    loadSentToday(supabase, now),
    loadChatLiidove(supabase, contacts.filter((c) => c.source === "website_form").map((c) => c.id)),
  ]);

  // Формата на всеки Meta лийд — първото писмо на лийд магнита носи материала му.
  const refs = contacts.filter((c) => c.source === "meta_lead" && c.source_ref).map((c) => c.source_ref as string);
  const formByRef = new Map<string, string>();
  if (refs.length > 0) {
    const { data: forms } = await supabase.from("meta_leads").select("meta_lead_id, form_id").in("meta_lead_id", refs);
    for (const f of (forms ?? []) as Array<{ meta_lead_id: string; form_id: string | null }>) {
      if (f.form_id) formByRef.set(f.meta_lead_id, f.form_id);
    }
  }
  // Хората от Академията и всеки клиент (и по друг картон със същия имейл) —
  // никога (klienti-rules.ts). Не се знае ли кои са — днес не тръгва нищо, утре пак.
  let clients: Map<string, unknown>;
  try {
    clients = await loadClientMap(
      contacts.map((c) => ({ id: c.id, email: c.email, stage: c.stage, followup_status: null })),
      supabase
    );
  } catch {
    return out;
  }

  // Колко може още днес: 60 на подател (заедно с топлия кръг и писмата от уебхука), 40 на аудитория за пускане.
  const left: Record<Sender, number> = {
    promarketing: DAILY_CAP.ai_avtomatizacii - sentToday.bySender.promarketing,
    ivailopetev: DAILY_CAP.programa - sentToday.bySender.ivailopetev,
  };
  const perRun: Record<Audience, number> = { ai_avtomatizacii: 0, programa: 0 };
  const lanes = new Map<Sender, Array<{ c: SeqContact; step: SequenceStep; audience: Audience; consent: boolean }>>();
  const takenEmails = new Set<string>();

  for (const c of contacts) {
    out.checked++;
    // Картон „ДУБЛИКАТ …“ или won/lost — никога (sequence-guard.ts, 25.10.2026).
    const guard = automationSkipReason(c);
    if (guard) {
      skip(guard);
      continue;
    }
    if (!c.email) {
      skip("no_email");
      continue;
    }
    if (clients.has(c.id)) {
      skip("client");
      continue;
    }
    if (isOptedOut(optOuts, c)) {
      skip("opted_out");
      continue;
    }
    // Остави телефон в чата на сайта: пишем му само по запитването, без поредица (sequence-data.ts).
    if (otChata.has(c.id)) {
      skip("chat_liid");
      continue;
    }
    const mine = acts.get(c.id) ?? [];
    const sig = talkSignals({ activities: mine, bookings: bookingsFor(bookings, c), lastHeardFromAt: c.last_heard_from_at, now });
    if (sig.talked) {
      skip("talked");
      continue;
    }
    if (sig.lastReplyAt) {
      skip("replied");
      continue;
    }
    // 🙋 Пропусната от нас — първо обаждането с извинение, никакво автоматично писмо дотогава.
    if (sig.missedByUsOpen) {
      skip("missed_by_us");
      continue;
    }
    // Записал си е час (предстоящ, проведен или неявил се) — оттук водят напомнянията и топлият кръг.
    if (sig.anyMeeting) {
      skip("booked");
      continue;
    }
    const sentKeys = new Set<string>();
    let lastEmail: number | null = null;
    for (const a of mine) {
      if (a.activity_type !== "email_sent") continue;
      const k = a.metadata?.seq_step;
      if (typeof k === "string") sentKeys.add(k);
      const at = Date.parse(a.occurred_at ?? a.created_at);
      if (Number.isFinite(at)) lastEmail = lastEmail === null ? at : Math.max(lastEmail, at);
    }
    // Топлият кръг вече е поел — студената не се вмъква между писмата му.
    if ([...sentKeys].some((k) => WARM_KEYS.has(k))) {
      skip("warm_took_over");
      continue;
    }

    const plan = coldPlan({
      source: c.source,
      produkt: produkti.get(c.id) ?? null,
      formId: c.source_ref ? formByRef.get(c.source_ref) : null,
      v2,
    });
    if ("skip" in plan) {
      skip(plan.skip);
      continue;
    }
    const ageDays = (now - new Date(c.created_at).getTime()) / 86400_000;
    const due = dueColdStep({ steps: plan.steps, ageDays, sentKeys, hoursSinceLastEmail: hoursSince(lastEmail, now) });
    if (!due) {
      skip("not_due");
      continue;
    }
    // Два картона с един имейл → едно писмо, не две в една сутрин.
    const email = normEmail(c.email);
    if (takenEmails.has(email)) {
      skip("same_email_today");
      continue;
    }
    const sender = senderFor(plan.audience);
    if (perRun[plan.audience] >= MAX_PER_RUN) {
      skip("run_cap");
      continue;
    }
    if (left[sender] <= 0) {
      skip("daily_cap");
      continue;
    }
    perRun[plan.audience]++;
    left[sender]--;
    takenEmails.add(email);
    const lane = lanes.get(sender) ?? [];
    lane.push({ c, step: due, audience: plan.audience, consent: hasConsent(consents, c) });
    lanes.set(sender, lane);
  }

  // Двата подателя са различни акаунти в Resend — пращат едновременно, всеки със своята пауза.
  await Promise.all(
    [...lanes.values()].map(async (lane) => {
      for (const it of lane) {
        if (opts.deadline && Date.now() > opts.deadline) {
          skip("deadline");
          continue;
        }
        const res = await sendSequenceStep({
          supabase,
          contactId: it.c.id,
          to: it.c.email!,
          fullName: it.c.full_name,
          step: it.step,
          source: it.c.source,
          produkt: it.audience,
          consent: it.consent,
        });
        if (res.sent) {
          out.sent++;
          out.byAudience[it.audience]++;
          out.details.push({ contact_id: it.c.id, step: it.step.key, audience: it.audience });
        } else skip(res.skipped ?? (res.error ? "send_error" : "unknown"));
        await pause(SEND_PAUSE_MS);
      }
    })
  );

  return out;
}

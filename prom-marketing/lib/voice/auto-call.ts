import "server-only";
import { createServiceClient } from "@/lib/supabase/service";
import { allRows } from "@/lib/supabase/all-rows";
import { chunks } from "@/lib/array";
import { loadBezplatnoIds } from "@/lib/leads/bezplatno-db";
import { sendTelegram } from "@/lib/notifications/telegram";
import { checkAgentCredits } from "./credits";
import { outboundApiKey, placeOutboundCall } from "./outbound";
import {
  AUTO_LOG_TYPE,
  DEFAULT_OPTIONS,
  ELI_CALLER_NUMBER,
  formAnswersSummary,
  formOtseyan,
  DEFAULT_WINDOW,
  decide,
  inCallWindow,
  orderCalls,
  phoneKey,
  sofiaDay,
  type AcAct,
  type AcCall,
  type AcContact,
  type AcOptions,
  type CallWindow,
} from "./auto-call-rules";

/**
 * Ели звъни сама — новите лийдове и неявилите се (правилата: auto-call-rules.ts).
 *
 * Пуска се от Vercel Cron на всеки 2 минути (`/api/cron/voice-auto`) и на
 * ръка през `/api/voice/outbound`. Всяко набиране:
 *   1. първо се „заключва“ в `automation_events` с ключ човек+повод+опит —
 *      две паралелни пускания не могат да наберат един човек два пъти;
 *   2. после ElevenLabs → Twilio набира от +1 509 351 1914 (на него вдига входящата Ели);
 *   3. в картона влиза ред „📞 Ели звъни · нов лийд · опит 1/2“.
 * Разговорът сам идва после през post-call webhook-а (voice_call).
 *
 * Спирачки — три, и всяка спира тихо:
 *   • `VOICE_AUTO_CALLS=off` във Vercel (иска redeploy);
 *   • ключ без деплой: POST /api/voice/outbound {"action":"pause"} →
 *     събитие `voice_auto_switch` (последното печели);
 *   • дневен таван (`VOICE_AUTO_DAILY_MAX`, по подразбиране 8) и кредитите в
 *     ElevenLabs (под `VOICE_AUTO_MIN_CREDITS`, по подразбиране 12 000 —
 *     пазят се за входящите на 0876).
 */

export const ELI_AGENT_ID = process.env.ELI_AGENT_ID?.trim() || "agent_9201m6101a2efy6btw7qgnbr1dve";
/**
 * +1 509 351 1914 (Twilio, `phnum_0301…`) — Ели звъни от него и на него вдига входящата Ели
 * (`agent_2801…`), така че обратното обаждане стига до нея. До 09.11.2026 беше 0876 447 159
 * (`phnum_9101…`, Verified Caller ID): от чужбина операторите го подменят с чужд американски
 * номер и който звъннеше обратно, не стигаше до никого.
 */
export const ELI_PHONE_NUMBER_ID = process.env.ELI_PHONE_NUMBER_ID?.trim() || "phnum_0301m0hhmmn4fv7thdwpt9rmpv5g";

/** Само активностите, от които зависи решението — без хилядите писма от поредиците. */
const DECISION_TYPES = [
  "meta_lead",
  "website_form",
  "note",
  "call",
  "meeting",
  "meeting_outcome",
  "offer_sent",
  "presentation_sent",
  "payment_received",
  "invoice",
  "project_created",
  "viber_received",
  "whatsapp_received",
  "email_received",
  "email_reply",
  "voice_call",
  AUTO_LOG_TYPE,
];

const SWITCH_EVENT = "voice_auto_switch";
const DIAL_EVENT = "voice_auto_dial";
const PER_RUN_MAX = 2;

function intEnv(name: string, def: number): number {
  const n = Number(process.env[name]);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : def;
}

export function dailyMax(): number {
  return intEnv("VOICE_AUTO_DAILY_MAX", 8);
}

function skipPhones(): Set<string> {
  const raw = process.env.VOICE_AUTO_SKIP ?? "";
  return new Set(
    raw
      .split(/[,;\s]+/)
      .map((x) => phoneKey(x))
      .filter(Boolean)
  );
}

export function autoOptions(): AcOptions {
  return {
    ...DEFAULT_OPTIONS,
    eliAgentId: ELI_AGENT_ID,
    newDelayMin: intEnv("VOICE_AUTO_NEW_DELAY_MIN", DEFAULT_OPTIONS.newDelayMin),
    maxAttempts: intEnv("VOICE_AUTO_MAX_ATTEMPTS", DEFAULT_OPTIONS.maxAttempts),
    noshowMaxAttempts: intEnv("VOICE_AUTO_NOSHOW_MAX_ATTEMPTS", DEFAULT_OPTIONS.noshowMaxAttempts),
    // 13.11.2026 (Ивайло: „Ели да звъни на всички“) — колко дни назад е „нов лийд“; смяна през env + redeploy.
    newMaxAgeDays: intEnv("VOICE_AUTO_NEW_MAX_DAYS", DEFAULT_OPTIONS.newMaxAgeDays),
    skipPhones: skipPhones(),
    skipForms: new Set((process.env.VOICE_AUTO_SKIP_FORMS ?? "").split(/[,\s]+/).map((s) => s.trim()).filter(Boolean)),
  };
}

/** `VOICE_AUTO_HOURS=08:30-17:00`, `VOICE_AUTO_DAYS=Mon,Tue,Wed,Thu,Fri` — смяна без промяна на кода (env + redeploy). */
export function callWindow(): CallWindow {
  const win = { ...DEFAULT_WINDOW };
  const h = /^(\d{1,2}):(\d{2})-(\d{1,2}):(\d{2})$/.exec((process.env.VOICE_AUTO_HOURS ?? "").trim());
  if (h) {
    win.startMin = Number(h[1]) * 60 + Number(h[2]);
    win.endMin = Number(h[3]) * 60 + Number(h[4]);
  }
  const days = (process.env.VOICE_AUTO_DAYS ?? "").split(/[,\s]+/).filter((d) => /^(Mon|Tue|Wed|Thu|Fri|Sat|Sun)$/.test(d));
  if (days.length) win.days = days;
  return win;
}

/** Последното превключване печели; няма ли — включено. Пауза с `until` се вдига сама след този час. */
export async function readSwitch(): Promise<{ on: boolean; at: string | null; by: string | null; until?: string | null }> {
  if ((process.env.VOICE_AUTO_CALLS ?? "on").toLowerCase() === "off") return { on: false, at: null, by: "VOICE_AUTO_CALLS=off" };
  const sb = createServiceClient();
  const { data } = await sb
    .from("automation_events")
    .select("detail, created_at")
    .eq("event_type", SWITCH_EVENT)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!data) return { on: true, at: null, by: null };
  const d = (data.detail ?? {}) as { on?: boolean; by?: string; until?: string };
  const until = d.until && Number.isFinite(Date.parse(d.until)) ? d.until : null;
  const paused = d.on === false && (!until || Date.now() < Date.parse(until));
  return { on: !paused, at: String(data.created_at), by: d.by ?? null, until };
}

export async function writeSwitch(on: boolean, by: string, until?: string | null): Promise<void> {
  const sb = createServiceClient();
  await sb.from("automation_events").insert({
    event_type: SWITCH_EVENT,
    status: "success",
    summary: on ? "▶️ Ели звъни сама — включено" : `⏸ Ели звъни сама — спряно${until ? ` до ${until}` : ""}`,
    detail: { on, by, ...(until && !on ? { until } : {}) },
  });
}

/** Оставащите кредити в ElevenLabs; null = не се вижда (ключът няма право „User“). */
export async function creditsLeft(): Promise<number | null> {
  const key = outboundApiKey();
  if (!key) return null;
  try {
    const res = await fetch("https://api.elevenlabs.io/v1/user/subscription", {
      headers: { "xi-api-key": key },
      signal: AbortSignal.timeout(3000),
      cache: "no-store",
    });
    if (!res.ok) return null;
    const s = (await res.json()) as { character_count?: number; character_limit?: number };
    if (typeof s.character_count !== "number" || typeof s.character_limit !== "number") return null;
    return s.character_limit - s.character_count;
  } catch {
    return null;
  }
}

async function dialsToday(now: Date): Promise<number> {
  const sb = createServiceClient();
  const since = new Date(now.getTime() - 26 * 3600_000).toISOString();
  const { data } = await sb
    .from("automation_events")
    .select("created_at, status")
    .eq("event_type", DIAL_EVENT)
    .gte("created_at", since);
  const today = sofiaDay(now);
  return (data ?? []).filter((r) => r.status === "success" && sofiaDay(String(r.created_at)) === today).length;
}

/**
 * Обажданията от партидите в ElevenLabs (Batch calling) по номер. Невдигнатото
 * обаждане не праща post-call webhook — в CRM-а не остава следа, и без това
 * Ели би звъннала втори път същия ден (28.10: 11 от 26 от партидата „Novi
 * liidove“ стояха „initiated“). Грешка → празно (журнал), не спира звъненето.
 */
let batchCache: { at: number; map: Map<string, string[]> } | null = null;

export async function batchAttempts(sinceMs: number): Promise<Map<string, string[]>> {
  const key = outboundApiKey();
  const map = new Map<string, string[]>();
  if (!key) return map;
  if (batchCache && Date.now() - batchCache.at < 5 * 60_000) return batchCache.map;
  try {
    const headers = { "xi-api-key": key };
    const res = await fetch("https://api.elevenlabs.io/v1/convai/batch-calling/workspace?limit=30", {
      headers,
      signal: AbortSignal.timeout(4000),
      cache: "no-store",
    });
    if (!res.ok) {
      console.error("[voice/auto-call] партидите върнаха", res.status);
      return map;
    }
    const list = (await res.json()) as { batch_calls?: { id: string; agent_id?: string; created_at_unix?: number }[] };
    const batches = (list.batch_calls ?? [])
      .filter((b) => b.agent_id === ELI_AGENT_ID && (b.created_at_unix ?? 0) * 1000 >= sinceMs)
      .slice(0, 10);
    for (const b of batches) {
      const det = await fetch(`https://api.elevenlabs.io/v1/convai/batch-calling/${encodeURIComponent(b.id)}`, {
        headers,
        signal: AbortSignal.timeout(4000),
        cache: "no-store",
      });
      if (!det.ok) continue;
      const body = (await det.json()) as {
        recipients?: { phone_number?: string; status?: string; created_at_unix?: number; updated_at_unix?: number }[];
      };
      for (const r of body.recipients ?? []) {
        const k = phoneKey(r.phone_number ?? null);
        const at = r.updated_at_unix ?? r.created_at_unix ?? b.created_at_unix;
        // Само набраните — чакащите в партидата още не са опит.
        if (!k || !at || !["initiated", "in_progress", "completed", "failed"].includes(r.status ?? "")) continue;
        if (!map.has(k)) map.set(k, []);
        map.get(k)!.push(new Date(at * 1000).toISOString());
      }
    }
    batchCache = { at: Date.now(), map };
  } catch (e) {
    console.error("[voice/auto-call] партидите", e);
  }
  return map;
}

/** Кандидатите: нови лийдове (5 дни) и неявилите се (7 дни) — после правилата. */
export async function findCandidates(now: Date, opts: AcOptions): Promise<{ calls: AcCall[]; skipped: { id: string; name: string | null; why: string }[] }> {
  const sb = createServiceClient();
  const sinceNew = new Date(now.getTime() - opts.newMaxAgeDays * 86_400_000).toISOString();
  const sinceNoshow = new Date(now.getTime() - opts.noshowMaxAgeDays * 86_400_000).toISOString();

  const [{ data: leads }, { data: noshows }] = await Promise.all([
    sb.from("contact_activities").select("contact_id").in("activity_type", ["meta_lead", "website_form"]).gte("occurred_at", sinceNew).limit(500),
    sb.from("contact_activities").select("contact_id").eq("activity_type", "note").eq("metadata->>kind", "noshow").gte("occurred_at", sinceNoshow).limit(200),
  ]);
  const ids = Array.from(new Set([...(leads ?? []), ...(noshows ?? [])].map((r) => String(r.contact_id))));
  if (ids.length === 0) return { calls: [], skipped: [] };

  // PostgREST реже на 1000 реда тихо — затова страници (allRows) и само нужните типове.
  const [{ data: contacts }, { rows: acts, error: actsErr }, { data: bookings }] = await Promise.all([
    sb
      .from("contacts")
      .select("id, full_name, phone, email, source, stage, followup_status, business, company, last_heard_from_at")
      .in("id", ids),
    allRows<Record<string, unknown>>((from, to) =>
      sb
        .from("contact_activities")
        .select("id, contact_id, activity_type, title, body, occurred_at, created_by, metadata")
        .in("contact_id", ids)
        .in("activity_type", DECISION_TYPES)
        .order("occurred_at", { ascending: false })
        .order("id", { ascending: true })
        .range(from, to)
    ),
    sb
      .from("bookings")
      .select("attendee_email, attendee_phone, scheduled_at, status")
      .gt("scheduled_at", now.toISOString())
      .in("status", ["accepted", "pending"]),
  ]);

  // Непълна история е по-лоша от никаква: можем да звъннем на човек, с когото Ивайло е говорил.
  if (actsErr) throw new Error(`активностите: ${actsErr}`);
  const futureEmails = new Set((bookings ?? []).map((b) => String(b.attendee_email ?? "").toLowerCase()).filter(Boolean));
  const futurePhones = new Set((bookings ?? []).map((b) => phoneKey(b.attendee_phone as string | null)).filter(Boolean));
  const byContact = new Map<string, AcAct[]>();
  for (const a of acts) {
    const k = String(a.contact_id);
    if (!byContact.has(k)) byContact.set(k, []);
    byContact.get(k)!.push(a as unknown as AcAct);
  }

  const batches = await batchAttempts(now.getTime() - opts.noshowMaxAgeDays * 86_400_000);

  // 50/50: кои от тях са на Ивайло — Ели им казва „консултация с Ивайло“ (split-rules.ts).
  const ivailoIds = new Set<string>();
  for (const part of chunks(ids, 100)) {
    const { data: marks } = await sb
      .from("contact_activities")
      .select("contact_id")
      .in("contact_id", part)
      .eq("activity_type", "team_assigned")
      .eq("metadata->>split", "true");
    for (const m of marks ?? []) ivailoIds.add(String(m.contact_id));
  }
  // 16.12.2026: „търси само безплатно“ — Ели не звъни. Падне ли четенето, Ели звъни както
  // преди (без филтъра): едно излишно обаждане е по-малко зло от спряна Ели за всички нови лийдове.
  let bezplatnoIds = new Set<string>();
  try {
    bezplatnoIds = await loadBezplatnoIds(sb);
  } catch (e) {
    console.error("[auto-call] безплатните не се прочетоха, звъня без филтъра:", e instanceof Error ? e.message : e);
  }
  opts = { ...opts, ivailoIds, bezplatnoIds };

  const calls: AcCall[] = [];
  const skipped: { id: string; name: string | null; why: string }[] = [];
  for (const c of (contacts ?? []) as AcContact[]) {
    // Набиранията от партидите се броят като опит (виж batchAttempts).
    for (const at of batches.get(phoneKey(c.phone)) ?? []) {
      if (!byContact.has(c.id)) byContact.set(c.id, []);
      byContact.get(c.id)!.push({ activity_type: AUTO_LOG_TYPE, title: "партида в ElevenLabs", occurred_at: at, created_by: "eli_batch", metadata: null });
    }
    const email = (c.email ?? "").toLowerCase();
    const future = (email && futureEmails.has(email)) || (phoneKey(c.phone) && futurePhones.has(phoneKey(c.phone)));
    const d = decide(c, byContact.get(c.id) ?? [], Boolean(future), now, opts);
    if ("call" in d) calls.push(d.call);
    else skipped.push({ id: c.id, name: c.full_name, why: d.skip });
  }
  return { calls: orderCalls(calls), skipped };
}

export interface AutoRunResult {
  ok: boolean;
  state: "off" | "outside_hours" | "no_key" | "credits" | "cap" | "ran";
  detail?: string;
  dialed: { contactId: string; reason: string; attempt: number; ok: boolean; error?: string }[];
  candidates: number;
  today: number;
  cap: number;
  credits: number | null;
}

/** Една обиколка. `dryRun` само показва кого би набрала. `force` пренебрегва часовете (ръчна проба). */
export async function runAutoCalls(args: { now?: Date; dryRun?: boolean; force?: boolean; onlyContactId?: string } = {}): Promise<AutoRunResult & { preview?: AcCall[]; skipped?: { id: string; name: string | null; why: string }[] }> {
  const now = args.now ?? new Date();
  const cap = dailyMax();
  const base = { dialed: [], candidates: 0, today: 0, cap, credits: null as number | null };

  const sw = await readSwitch();
  if (!sw.on && !args.dryRun) return { ok: true, state: "off", detail: sw.by ?? undefined, ...base };
  if (!args.force && !inCallWindow(now, callWindow()) && !args.dryRun) return { ok: true, state: "outside_hours", ...base };
  if (!outboundApiKey()) return { ok: false, state: "no_key", detail: "ELEVENLABS_API_KEY липсва във Vercel", ...base };

  const opts = autoOptions();
  const { calls, skipped } = await findCandidates(now, opts);
  const picked = args.onlyContactId ? calls.filter((c) => c.contactId === args.onlyContactId) : calls;
  // Кронът е на 2 мин — без кандидати не питаме ElevenLabs за кредити.
  if (!args.dryRun && picked.length === 0) return { ok: true, state: "ran", ...base, skipped: undefined };
  const today = await dialsToday(now);
  const credits = await creditsLeft();
  const res = { ...base, candidates: picked.length, today, credits };
  if (args.dryRun) return { ok: true, state: "ran", ...res, preview: picked, skipped };

  const minCredits = intEnv("VOICE_AUTO_MIN_CREDITS", 12_000);
  if (credits !== null && credits < minCredits) {
    return { ok: true, state: "credits", detail: `останаха ${credits} кредита (< ${minCredits})`, ...res };
  }
  const health = await checkAgentCredits(ELI_AGENT_ID);
  if (health.state === "out") return { ok: true, state: "credits", detail: "последният разговор падна от квота", ...res };
  if (today >= cap) return { ok: true, state: "cap", detail: `${today}/${cap} днес`, ...res };

  const room = Math.min(PER_RUN_MAX, cap - today);
  const sb = createServiceClient();
  const dialed: AutoRunResult["dialed"] = [];
  for (const call of picked.slice(0, room)) {
    // Профилирана форма (напр. „Покрай работата“): отговорите на човека влизат в бележката на Ели.
    if (call.formProfile && call.metaLeadId) {
      const { data: ml } = await sb.from("meta_leads").select("field_data").eq("meta_lead_id", call.metaLeadId).maybeSingle();
      const fd = (ml as { field_data?: Array<{ name?: string; values?: unknown[] }> } | null)?.field_data;
      // 09.11.2026 — отсят по отговорите („Пари с AI“: пенсионер / учи / само безплатно / „не“ на инвестицията):
      // Ели не звъни, картонът получава бележка и not_interested, за да не влезе и в блока на Георги.
      const otseyan = formOtseyan(call.formProfile, fd);
      if (otseyan) {
        const okey = `voice-auto-otseyan:${call.contactId}:${call.metaLeadId}`;
        const { data: oc } = await sb
          .from("automation_events")
          .insert({ event_type: DIAL_EVENT, status: "skipped", related_contact_id: call.contactId, idempotency_key: okey, summary: "🚫 Ели не звъни · отсят по формата", detail: { why: otseyan } })
          .select("id")
          .maybeSingle();
        if (oc) {
          await sb.from("contact_activities").insert({
            contact_id: call.contactId,
            activity_type: "note",
            title: "🚫 Отсят от формата „Пари с AI“ — Ели не звъни",
            body: `Отговори: ${otseyan}. Програмата е платена (менторска, 4 месеца) — този човек търси друго. Получи безплатния достъп до Академията от екрана за благодарност; автоматичните писма продължават. Ако сам пише или звънне — разговорът е твой.`,
            occurred_at: new Date().toISOString(),
            created_by: "eli_auto",
            metadata: { kind: "eli_auto_otseyan", meta_lead_id: call.metaLeadId, dedupe_key: okey },
          });
          await sb.from("contacts").update({ followup_status: "not_interested" }).eq("id", call.contactId);
        }
        continue;
      }
      const summary = formAnswersSummary(call.formProfile, fd);
      if (summary) call.variables.istoriya = `${call.variables.istoriya} Отговори във формата — ${summary}.`;
    }
    // Заключването: един ключ = едно набиране, дори при две паралелни пускания.
    // С деня вътре: паднало набиране (ElevenLabs/Twilio грешка) се пробва пак утре.
    const key = `voice-auto:${call.contactId}:${call.reason}:${call.triggerAt.slice(0, 16)}:${call.attempt}:${sofiaDay(now)}`;
    const { data: claim, error: claimErr } = await sb
      .from("automation_events")
      .insert({
        event_type: DIAL_EVENT,
        status: "skipped",
        related_contact_id: call.contactId,
        idempotency_key: key,
        summary: `📞 Ели звъни · ${call.reason === "nov" ? "нов лийд" : "неявил се"} · опит ${call.attempt}`,
        detail: { reason: call.reason, attempt: call.attempt, to: call.toNumber },
      })
      .select("id")
      .maybeSingle();
    if (claimErr || !claim) continue; // друго пускане вече го е взело

    const r = await placeOutboundCall({
      toNumber: call.toNumber,
      variables: call.variables,
      agentId: ELI_AGENT_ID,
      phoneNumberId: ELI_PHONE_NUMBER_ID,
    });
    const okCall = r.ok;
    const err = r.ok ? undefined : `${r.reason}${r.detail ? ` ${r.detail}` : ""}`;
    await sb
      .from("automation_events")
      .update({
        status: okCall ? "success" : "failed",
        detail: {
          reason: call.reason,
          attempt: call.attempt,
          to: call.toNumber,
          conversation_id: r.ok ? r.conversationId : null,
          error: err ?? null,
        },
      })
      .eq("id", claim.id);

    if (okCall) {
      const label = call.reason === "nov" ? "нов лийд" : "не се яви на срещата";
      await sb.from("contact_activities").insert({
        contact_id: call.contactId,
        activity_type: AUTO_LOG_TYPE,
        title: `📞 Ели звъни сама · ${label} · опит ${call.attempt}/${call.maxAttempts}`,
        body: `Автоматично обаждане от ${ELI_CALLER_NUMBER} (агентът „Ели“; звънне ли обратно — пак Ели). Разговорът влиза в картона, щом приключи. ${
          call.attempt < call.maxAttempts
            ? call.reason === "noshow"
              ? `Не вдигне ли — Ели пробва пак (до ${call.maxAttempts} опита за ${opts.noshowMaxAgeDays} дни), докато запише нов час.`
              : call.attempt === 1
                ? "Не вдигне ли — пак на следващия работен ден, после последен опит два дни по-късно (ден 0 → 1 → 3)."
                : "Не вдигне ли — последен опит два дни по-късно (ден 3)."
            : "Това е последният автоматичен опит."
        }`,
        occurred_at: new Date().toISOString(),
        created_by: "eli_auto",
        metadata: {
          kind: "eli_auto",
          reason: call.reason,
          attempt: call.attempt,
          trigger_at: call.triggerAt,
          conversation_id: r.ok ? r.conversationId : null,
          dedupe_key: key,
        },
      });
    }
    dialed.push({ contactId: call.contactId, reason: call.reason, attempt: call.attempt, ok: okCall, error: err });
  }

  const failed = dialed.filter((d) => !d.ok);
  if (failed.length) {
    await sendTelegram(
      `⚠️ Ели не можа да набере ${failed.length} души: ${failed
        .map((f) => (f.error ?? "").slice(0, 120).replace(/</g, "&lt;"))
        .join(" · ")}`,
      { puls: { tema: "sistema", vazhnost: "normalno" } }
    );
  }
  return { ok: true, state: "ran", ...res, today: today + dialed.filter((d) => d.ok).length, dialed };
}

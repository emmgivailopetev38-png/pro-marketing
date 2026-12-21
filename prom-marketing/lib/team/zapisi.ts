/**
 * Записите от срещите (10.11.2026) — базата: кои срещи на продавача чакат линк от записа,
 * запазване на линка (среща + картон + задачата се затваря), напомнянията и задачите в /ekip.
 * Правилата (кога, колко често, кой линк е валиден) са в zapisi-rules.ts.
 */
import "server-only";
import { createServiceClient } from "@/lib/supabase/service";
import { createTask, setTaskStatus } from "@/lib/team/tasks";
import { dayPlus } from "@/lib/team/tasks-rules";
import { fmtSofia } from "@/lib/team/time";
import {
  DAYS_BACK,
  cleanRecordingUrl,
  dueForReminder,
  needsRecording,
  openForNoteLink,
  planNoteSync,
  reminderText,
  taskMark,
  type SyncAct,
  type SkipReason,
  type SyncBooking,
  type SyncStep,
  type ZapisBooking,
} from "./zapisi-rules";

const SITE = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://promarketing.pw").replace(/\/$/, "");
const BOOKING_COLS =
  "id, attendee_name, attendee_email, attendee_phone, scheduled_at, duration_minutes, status, recording_url, recording_added_at, recording_reminders, recording_reminded_at, recording_skip:raw_payload->recording_skip";

export interface ZapisMeeting extends ZapisBooking {
  name: string;
  when: string;
  contact_id: string | null;
  recording_added_at?: string | null;
}

type Row = ZapisBooking & {
  attendee_name: string;
  attendee_email: string | null;
  attendee_phone: string | null;
  recording_added_at: string | null;
};

const phone9 = (p: string | null | undefined) => (p ?? "").replace(/\D/g, "").slice(-9);

/** Срещите на продавача (картоните с owner = той) от последните 7 дни до сега — с и без запис. */
export async function memberMeetings(memberId: string, now: Date = new Date()): Promise<ZapisMeeting[]> {
  const sb = createServiceClient();
  const { data: cs } = await sb.from("contacts").select("id, email, phone").eq("owner_id", memberId).limit(2000);
  const byEmail = new Map<string, string>();
  const byPhone = new Map<string, string>();
  for (const c of (cs ?? []) as Array<{ id: string; email: string | null; phone: string | null }>) {
    if (c.email) byEmail.set(c.email.toLowerCase(), c.id);
    if (c.phone && phone9(c.phone)) byPhone.set(phone9(c.phone), c.id);
  }
  const { data } = await sb
    .from("bookings")
    .select(BOOKING_COLS)
    .gte("scheduled_at", new Date(now.getTime() - DAYS_BACK * 86_400_000).toISOString())
    .lte("scheduled_at", now.toISOString())
    .not("status", "in", "(cancelled,rejected)")
    .order("scheduled_at", { ascending: false })
    .limit(200);
  const out: ZapisMeeting[] = [];
  for (const b of (data ?? []) as Row[]) {
    const cid = (b.attendee_email && byEmail.get(b.attendee_email.toLowerCase())) || (b.attendee_phone && byPhone.get(phone9(b.attendee_phone))) || null;
    if (!cid) continue;
    out.push({ ...b, name: b.attendee_name, when: fmtSofia(b.scheduled_at), contact_id: cid });
  }
  return out;
}

/** Линкът влиза: в срещата, в историята на картона, и задачата „🎥 Линк от записа“ се отмята. */
export async function saveRecording(args: {
  bookingId: string;
  url: string;
  by: string;
  /** член на екипа → само срещи на негови картони */
  memberId?: string | null;
  /** синхронът от бележките: само ако срещата още няма запис (бутонът може да сменя линка) */
  onlyIfEmpty?: boolean;
}): Promise<{ ok: boolean; error?: string; contact_id?: string | null; url?: string }> {
  const url = cleanRecordingUrl(args.url);
  if (!url) return { ok: false, error: "Това не е линк — трябва да почва с https://" };
  const sb = createServiceClient();
  const { data: b } = await sb.from("bookings").select(BOOKING_COLS).eq("id", args.bookingId).maybeSingle();
  if (!b) return { ok: false, error: "Срещата не е намерена." };
  const row = b as Row;

  // кой е човекът — по имейл/телефон, както навсякъде в /ekip
  let contactId: string | null = null;
  if (row.attendee_email) {
    const { data: c } = await sb.from("contacts").select("id, owner_id").ilike("email", row.attendee_email).limit(1).maybeSingle();
    if (c) contactId = (c as { id: string }).id;
  }
  if (!contactId && phone9(row.attendee_phone)) {
    const { data: c } = await sb.from("contacts").select("id, owner_id").ilike("phone", `%${phone9(row.attendee_phone)}`).limit(1).maybeSingle();
    if (c) contactId = (c as { id: string }).id;
  }
  if (args.memberId) {
    const { data: c } = contactId ? await sb.from("contacts").select("owner_id").eq("id", contactId).maybeSingle() : { data: null };
    if (!contactId || (c as { owner_id?: string | null } | null)?.owner_id !== args.memberId) {
      return { ok: false, error: "Тази среща не е на твой картон." };
    }
  }

  const nowIso = new Date().toISOString();
  let upd = sb.from("bookings").update({ recording_url: url, recording_added_at: nowIso, recording_added_by: args.by }).eq("id", args.bookingId);
  if (args.onlyIfEmpty) upd = upd.is("recording_url", null);
  const { data: hit, error } = await upd.select("id");
  if (error) return { ok: false, error: error.message };
  // Нищо не е обновено (друго извикване го е записало преди нас) → без втори ред в картона.
  if ((hit ?? []).length === 0) return { ok: false, error: "Срещата вече има запис." };

  if (contactId) {
    await sb.from("contact_activities").insert({
      contact_id: contactId,
      activity_type: "meeting_recording",
      title: `🎥 Запис от срещата · ${fmtSofia(row.scheduled_at)}`,
      body: url,
      occurred_at: nowIso,
      created_by: args.by,
      metadata: { booking_id: args.bookingId, recording_url: url },
    });
  }
  // задачата „🎥 Линк от записа“ за тази среща → отметната
  const { data: tasks } = await sb
    .from("project_tasks")
    .select("id")
    .ilike("description", `%${taskMark(args.bookingId)}%`)
    .neq("status", "done");
  for (const t of (tasks ?? []) as Array<{ id: string }>) {
    await setTaskStatus({ id: t.id, status: "done", actor: args.by, actorMemberId: args.memberId ?? null }).catch(() => null);
  }
  return { ok: true, contact_id: contactId, url };
}

/**
 * Напомнянето (вика се на всеки 30 мин от асистента на продавача): за всяка минала среща без запис
 * има задача в /ekip → Задачи; на които е дошло време — текст за Telegram и отбелязване „напомнено“.
 */
export async function remindRecordings(memberId: string, now: Date = new Date()): Promise<{
  missing: ZapisMeeting[];
  due: ZapisMeeting[];
  tasks_created: number;
  text: string;
}> {
  // Първо бележките: линкът и „не се яви“ от тях влизат в срещите, преди да се пита (15.12.2026).
  await syncFromNotes(memberId, now);
  const sb = createServiceClient();
  const all = await memberMeetings(memberId, now);
  const missing = all.filter((m) => needsRecording(m, now));
  let created = 0;
  for (const m of missing) {
    const mark = taskMark(m.id);
    const { data: ex } = await sb.from("project_tasks").select("id").ilike("description", `%${mark}%`).limit(1);
    if ((ex ?? []).length > 0) continue;
    const r = await createTask({
      title: `🎥 Линк от записа — ${m.name} (${m.when})`,
      description: `Добави линка от записа на срещата (Fathom / Drive), за да я анализираме: ${SITE}/ekip/prodazhbi → „🎥 Запис“, в бележката към срещата, или го прати на асистента в Telegram. Не се е явил? Напиши го в бележката. ${mark}`,
      due_date: dayPlus(now, 0),
      priority: "high",
      assignee_id: memberId,
      contact_id: m.contact_id,
      created_by: "система · записи от срещите",
    });
    if (r.id) created++;
  }
  const due = missing.filter((m) => dueForReminder(m, now));
  for (const m of due) {
    await sb
      .from("bookings")
      .update({ recording_reminders: (m.recording_reminders ?? 0) + 1, recording_reminded_at: now.toISOString() })
      .eq("id", m.id);
  }
  const text = reminderText(
    due.map((m) => ({ name: m.name, when: m.when, reminders: m.recording_reminders ?? 0 })),
    SITE
  );
  return { missing, due, tasks_created: created, text };
}

// ── Синхрон от бележките (15.12.2026) ─────────────────────────────────────────
// Бележката само записва линка или спира искането за запис (raw_payload.recording_skip).
// Статус, изход и moved_to НЕ се пишат: тях ги сменя само бутонът, за да не тръгват
// звънене, писма и числа от текстова догадка.

export interface NoteSyncResult {
  changes: number;
  steps: SyncStep[];
}

const SYNC_COLS = `${BOOKING_COLS}, raw_payload`;
const SKIP_WHY: Record<SkipReason, string> = {
  no_show: "Не се е явил (по бележката), запис няма.",
  moved: "Срещата е отложена (по бележката), запис няма.",
};

/** ilike без маски: `_` и `%` в имейла са буквални. */
const likeExact = (s: string) => s.replace(/[\\%_]/g, (c) => `\\${c}`);

/** Отметва задачата „🎥 Линк от записа“ с бележка защо (без линк). */
async function closeRecordingTask(bookingId: string, why: string, by: string): Promise<void> {
  const sb = createServiceClient();
  const { data: tasks } = await sb
    .from("project_tasks")
    .select("id, description")
    .ilike("description", `%${taskMark(bookingId)}%`)
    .neq("status", "done");
  for (const t of (tasks ?? []) as Array<{ id: string; description: string | null }>) {
    await sb.from("project_tasks").update({ description: `${t.description ?? ""}\n\n✅ ${why}` }).eq("id", t.id);
    await setTaskStatus({ id: t.id, status: "done", actor: by }).catch(() => null);
  }
}

/** Всички срещи на човека (по имейл и телефон) от 8 дни назад нататък — с бъдещите. */
async function personBookings(contact: { email: string | null; phone: string | null }, now: Date): Promise<SyncBooking[]> {
  const sb = createServiceClient();
  const from = new Date(now.getTime() - (DAYS_BACK + 1) * 86_400_000).toISOString();
  const byId = new Map<string, SyncBooking>();
  const add = (rows: unknown) => {
    for (const r of (rows ?? []) as SyncBooking[]) byId.set(r.id, r);
  };
  if (contact.email) {
    const { data } = await sb.from("bookings").select(SYNC_COLS).ilike("attendee_email", likeExact(contact.email)).gte("scheduled_at", from).limit(50);
    add(data);
  }
  const p9 = phone9(contact.phone);
  if (p9.length === 9) {
    const { data } = await sb.from("bookings").select(SYNC_COLS).ilike("attendee_phone", `%${p9}`).gte("scheduled_at", from).limit(50);
    add(data);
  }
  return [...byId.values()];
}

/**
 * Синхронът за ЕДИН картон: линкът от записа влиза като от бутона; „не се яви“ / „отложихме“
 * само спират искането за запис. Идемпотентен (второ пускане не намира какво да прави), не хвърля.
 */
export async function syncContactNotes(contactId: string, now: Date = new Date()): Promise<NoteSyncResult> {
  const empty: NoteSyncResult = { changes: 0, steps: [] };
  try {
    const sb = createServiceClient();
    const { data: c } = await sb.from("contacts").select("id, email, phone").eq("id", contactId).maybeSingle();
    if (!c) return empty;
    const contact = c as { id: string; email: string | null; phone: string | null };
    const bookings = await personBookings(contact, now);
    const cands = bookings.filter((b) => openForNoteLink(b, now));
    if (cands.length === 0) return empty;
    const since = cands.map((b) => b.scheduled_at).sort()[0];
    const { data: acts } = await sb
      .from("contact_activities")
      .select("id, activity_type, body, created_at, occurred_at, created_by, metadata")
      .eq("contact_id", contact.id)
      .gte("created_at", new Date(new Date(since).getTime() - 60_000).toISOString())
      .order("created_at", { ascending: true })
      .limit(300);
    const steps = planNoteSync({ bookings, acts: (acts ?? []) as SyncAct[], now });
    let changes = 0;
    for (const s of steps) {
      const by = `${s.by} · от бележката`;
      if (s.kind === "recording") {
        // Един линк — една среща: вече стои на друга среща → не се пипа.
        const { data: taken } = await sb.from("bookings").select("id").eq("recording_url", s.url).limit(1);
        if ((taken ?? []).length > 0) continue;
        const r = await saveRecording({ bookingId: s.bookingId, url: s.url, by, onlyIfEmpty: true });
        if (r.ok) changes++;
        continue;
      }
      // Прясно четене на raw_payload — сливаме, не затриваме чуждото.
      const { data: fresh } = await sb.from("bookings").select("raw_payload, recording_url").eq("id", s.bookingId).maybeSingle();
      const f = fresh as { raw_payload?: Record<string, unknown> | null; recording_url?: string | null } | null;
      if (!f || f.recording_url || (f.raw_payload ?? {}).recording_skip) continue;
      const skip = { reason: s.reason, note: s.note, by, at: now.toISOString(), source: "belezhka", activity_id: s.actId };
      const { data: hit, error } = await sb
        .from("bookings")
        .update({ raw_payload: { ...(f.raw_payload ?? {}), recording_skip: skip } })
        .eq("id", s.bookingId)
        .is("recording_url", null)
        .select("id");
      if (error || (hit ?? []).length === 0) continue;
      await closeRecordingTask(s.bookingId, SKIP_WHY[s.reason], by);
      changes++;
    }
    return { changes, steps };
  } catch {
    return empty;
  }
}

/** Синхронът за всички картони на продавача със среща без запис — по 5 наведнъж. */
export async function syncFromNotes(memberId: string, now: Date = new Date()): Promise<NoteSyncResult> {
  const out: NoteSyncResult = { changes: 0, steps: [] };
  try {
    const all = await memberMeetings(memberId, now);
    const ids = [...new Set(all.filter((m) => openForNoteLink(m, now) && m.contact_id).map((m) => m.contact_id as string))];
    for (let i = 0; i < ids.length; i += 5) {
      const rs = await Promise.all(ids.slice(i, i + 5).map((id) => syncContactNotes(id, now)));
      for (const r of rs) {
        out.changes += r.changes;
        out.steps.push(...r.steps);
      }
    }
    return out;
  } catch {
    return out;
  }
}

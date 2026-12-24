import "server-only";
import type { createServiceClient } from "@/lib/supabase/service";
import { allRows } from "@/lib/supabase/all-rows";
import { chunks } from "@/lib/array";
import { CHAT_LIID } from "@/lib/leads/zvani-chovek";
import { indexBookings, type TalkActivity, type TalkBooking } from "./razgovor-rules";
import { D_KEYS, sofiaDayStart, type Audience } from "./nurture-rules";
import type { Sender } from "./sequence-send";

/**
 * Четенето за двата двигателя (студената и топлия кръг) — срещите, съгласията,
 * бележките „не се яви“ и колко писма вече са тръгнали днес (11.12.2026).
 * Правилата са в razgovor-rules.ts и nurture-rules.ts.
 */

type Sb = ReturnType<typeof createServiceClient>;
type Page<T> = PromiseLike<{ data: T[] | null; error: { message: string } | null }>;

/** Всички страници — или грешка с името на заявката (тогава днес не тръгва нищо). */
export async function rowsOrThrow<T>(what: string, page: (from: number, to: number) => Page<T>): Promise<T[]> {
  const { rows, error } = await allRows<T>(page);
  if (error) throw new Error(`не прочетох ${what}: ${error}`);
  return rows;
}

export type BookingRow = TalkBooking & { id: string; attendee_email: string | null; attendee_phone: string | null };
export interface BookingIndex {
  byEmail: Map<string, BookingRow[]>;
  byPhone: Map<string, BookingRow[]>;
}

/** Всички срещи (~250 реда), индексирани по имейл и последните 9 цифри на телефона. */
export async function loadBookingIndex(sb: Sb): Promise<BookingIndex> {
  const rows = await rowsOrThrow<BookingRow>("срещите", (from, to) =>
    sb
      .from("bookings")
      .select("id, status, scheduled_at, created_at, attendee_email, attendee_phone, outcome:raw_payload->>outcome")
      .order("id", { ascending: true })
      .range(from, to) as unknown as Page<BookingRow>
  );
  return indexBookings(rows);
}

/** Кой е казал „Да, пращай ми“ (бележка `metadata.marketing_consent=true`, app/api/email/saglasie) — по картон и по имейл. */
export async function loadConsents(sb: Sb): Promise<{ ids: Set<string>; emails: Set<string> }> {
  const rows = await rowsOrThrow<{ contact_id: string }>("съгласията", (from, to) =>
    sb
      .from("contact_activities")
      .select("contact_id")
      .eq("metadata->>marketing_consent", "true")
      .order("id", { ascending: true })
      .range(from, to)
  );
  const ids = new Set(rows.map((r) => r.contact_id));
  const emails = new Set<string>();
  for (const part of chunks([...ids], 150)) {
    const { data, error } = await sb.from("contacts").select("email").in("id", part);
    if (error) throw new Error(`не прочетох имейлите на съгласилите се: ${error.message}`);
    for (const r of (data ?? []) as Array<{ email: string | null }>) {
      const e = (r.email ?? "").trim().toLowerCase();
      if (e) emails.add(e);
    }
  }
  return { ids, emails };
}

export function hasConsent(c: { ids: Set<string>; emails: Set<string> }, contact: { id: string; email?: string | null }): boolean {
  if (c.ids.has(contact.id)) return true;
  const e = (contact.email ?? "").trim().toLowerCase();
  return e !== "" && c.emails.has(e);
}

export type ActRow = TalkActivity & { id: string; contact_id: string; created_at: string };

/**
 * Активностите на тези хора, по които се смята всичко: обаждания, срещи и изходите
 * им, писма (наши и техни), гледания — плюс бележките „не се яви“ (kind: noshow).
 */
export const SIGNAL_TYPES = [
  "call",
  "meeting",
  "meeting_outcome",
  "email_sent",
  "email_received",
  "viber_received",
  "whatsapp_received",
  "demo_view",
  "otzivi_view",
];

export async function loadSignalActivities(sb: Sb, ids: readonly string[]): Promise<Map<string, ActRow[]>> {
  const out = new Map<string, ActRow[]>();
  const add = (r: ActRow) => out.set(r.contact_id, [...(out.get(r.contact_id) ?? []), r]);
  for (const part of chunks([...ids], 150)) {
    const acts = await rowsOrThrow<ActRow>("активностите", (from, to) =>
      sb
        .from("contact_activities")
        .select("id, contact_id, activity_type, occurred_at, created_at, metadata")
        .in("contact_id", part)
        .in("activity_type", SIGNAL_TYPES)
        .order("occurred_at", { ascending: true })
        .order("id", { ascending: true })
        .range(from, to) as unknown as Page<ActRow>
    );
    acts.forEach(add);
    const notes = await rowsOrThrow<ActRow>("бележките „не се яви“", (from, to) =>
      sb
        .from("contact_activities")
        .select("id, contact_id, activity_type, occurred_at, created_at, metadata")
        .in("contact_id", part)
        .eq("activity_type", "note")
        .eq("metadata->>kind", "noshow")
        .order("id", { ascending: true })
        .range(from, to) as unknown as Page<ActRow>
    );
    notes.forEach(add);
  }
  return out;
}

/**
 * Кои от тези хора за последно са оставили телефон в чата на сайта (24.12.2026). Политиката за
 * поверителност им обещава писма само по запитването, затова студената поредица ги прескача,
 * а топлият кръг ги чака до първия разговор; приветственото писмо остава. Гледа се точно CHAT_LIID: другите форми „ще ти звъннем“
 * (/booking, exit-intent) продължават да получават поредицата. Източникът на картона не се сменя, когато
 * човекът попълни после реклама, затова и `meta_lead` е форма: важи последната от двата вида. Подават се само картони със
 * `source = website_form`: лийд от реклама, който после пише в чата, не губи писмата си.
 */
export async function loadChatLiidove(sb: Sb, ids: readonly string[]): Promise<Set<string>> {
  type Forma = { contact_id: string; created_at: string; metadata: Record<string, unknown> | null };
  const posledna = new Map<string, Forma>();
  for (const part of chunks([...ids], 150)) {
    const formi = await rowsOrThrow<Forma>("формите от сайта и рекламите", (from, to) =>
      sb
        .from("contact_activities")
        .select("contact_id, created_at, metadata")
        .in("contact_id", part)
        .in("activity_type", ["website_form", "meta_lead"])
        .order("id", { ascending: true })
        .range(from, to) as unknown as Page<Forma>
    );
    for (const f of formi) {
      const p = posledna.get(f.contact_id);
      if (!p || Date.parse(f.created_at) > Date.parse(p.created_at)) posledna.set(f.contact_id, f);
    }
  }
  const out = new Set<string>();
  for (const f of posledna.values()) {
    const saobshtenie = f.metadata?.message;
    if (typeof saobshtenie === "string" && saobshtenie.startsWith(CHAT_LIID)) out.add(f.contact_id);
  }
  return out;
}

export interface SentToday {
  bySender: Record<Sender, number>;
  /** колко писма от 9 думи (D) днес — по аудитория */
  d9: Record<Audience, number>;
}

/**
 * Колко автоматични писма от поредиците са тръгнали днес (от полунощ в София) —
 * за тавана от 60 на ден на подател и 15 на ден за 9-те думи. Старите записи нямат
 * `sender` → promarketing (до 11.12.2026 всичко тръгваше оттам).
 */
export async function loadSentToday(sb: Sb, now: number): Promise<SentToday> {
  const since = new Date(sofiaDayStart(now)).toISOString();
  const rows = await rowsOrThrow<{ sender: string | null; step: string | null; produkt: string | null }>("пратените днес", (from, to) =>
    sb
      .from("contact_activities")
      .select("sender:metadata->>sender, step:metadata->>seq_step, produkt:metadata->>produkt")
      .eq("activity_type", "email_sent")
      .in("created_by", ["lead_sequence", "warm_sequence"])
      .gte("created_at", since)
      .order("id", { ascending: true })
      .range(from, to) as unknown as Page<{ sender: string | null; step: string | null; produkt: string | null }>
  );
  const out: SentToday = { bySender: { promarketing: 0, ivailopetev: 0 }, d9: { ai_avtomatizacii: 0, programa: 0 } };
  for (const r of rows) {
    out.bySender[r.sender === "ivailopetev" ? "ivailopetev" : "promarketing"]++;
    if (r.step && D_KEYS.includes(r.step)) out.d9[r.produkt === "programa" ? "programa" : "ai_avtomatizacii"]++;
  }
  return out;
}

import "server-only";
import { allRows } from "@/lib/supabase/all-rows";
import { createServiceClient } from "@/lib/supabase/service";
import { loadCalendar } from "./kalendar";
import type { CalMeeting } from "./kalendar-rules";

/**
 * „🎙 Разговори“ (30.11.2026) — проведените срещи с записа, изхода и разбора.
 * Срещите идват от календара (същият водещ по owner_id на картона), изходът —
 * от contact_activities (meeting_outcome, metadata.booking_id), разборът — от
 * razgovor_analizi. Няма ли още таблицата — срещите излизат без разбор.
 */

export interface RazgovorAnaliz {
  booking_id: string;
  status: "pending" | "done" | "failed";
  obobshtenie: string | null;
  dobre: string[];
  za_podobrenie: string[];
  ocenki: Record<string, number>;
  citati: string[];
  sledvashta_stapka: string | null;
  updated_at: string | null;
}

export interface RazgovorRow extends CalMeeting {
  outcome: { title: string; outcome: string | null; contactId: string | null } | null;
  analiz: RazgovorAnaliz | null;
}

const DAY = 86_400_000;

const strList = (v: unknown): string[] =>
  Array.isArray(v)
    ? v
        .map((x) => (typeof x === "string" ? x : x && typeof x === "object" && typeof (x as { text?: unknown }).text === "string" ? String((x as { text: string }).text) : ""))
        .map((x) => x.trim())
        .filter(Boolean)
    : [];

function numMap(v: unknown): Record<string, number> {
  const out: Record<string, number> = {};
  if (!v || typeof v !== "object" || Array.isArray(v)) return out;
  for (const [k, n] of Object.entries(v as Record<string, unknown>)) {
    const x = Number(n);
    if (Number.isFinite(x)) out[k] = x;
  }
  return out;
}

export function toAnaliz(r: Record<string, unknown>): RazgovorAnaliz {
  const st = String(r.status ?? "pending");
  return {
    booking_id: String(r.booking_id),
    status: st === "done" || st === "failed" ? st : "pending",
    obobshtenie: typeof r.obobshtenie === "string" ? r.obobshtenie : null,
    dobre: strList(r.dobre),
    za_podobrenie: strList(r.za_podobrenie),
    ocenki: numMap(r.ocenki),
    citati: strList(r.citati),
    sledvashta_stapka: typeof r.sledvashta_stapka === "string" ? r.sledvashta_stapka : null,
    updated_at: typeof r.updated_at === "string" ? r.updated_at : null,
  };
}

/** Разборите по booking_id; без таблица (миграцията не е приложена) — празно. */
export async function loadAnalizi(ids: string[]): Promise<Map<string, RazgovorAnaliz>> {
  const out = new Map<string, RazgovorAnaliz>();
  if (!ids.length) return out;
  try {
    const sb = createServiceClient();
    for (let i = 0; i < ids.length; i += 100) {
      const { data, error } = await sb
        .from("razgovor_analizi")
        .select("booking_id, status, obobshtenie, dobre, za_podobrenie, ocenki, citati, sledvashta_stapka, updated_at")
        .in("booking_id", ids.slice(i, i + 100));
      if (error) return out;
      for (const r of data ?? []) out.set(String(r.booking_id), toAnaliz(r as Record<string, unknown>));
    }
  } catch {
    // таблицата още я няма
  }
  return out;
}

/** Проведените срещи от последните `days` дни, най-новите отгоре. */
export async function loadRazgovori(now: Date = new Date(), days = 60): Promise<{ rows: RazgovorRow[]; closers: Array<{ id: string; name: string }> }> {
  const sb = createServiceClient();
  const since = new Date(now.getTime() - days * DAY).toISOString();
  const [cal, acts] = await Promise.all([
    loadCalendar(now, days, 0),
    allRows<{ contact_id: string | null; title: string | null; occurred_at: string; metadata: Record<string, unknown> | null }>((from, to) =>
      sb
        .from("contact_activities")
        .select("contact_id, title, occurred_at, metadata")
        .eq("activity_type", "meeting_outcome")
        .gte("occurred_at", since)
        .order("occurred_at", { ascending: true })
        .order("id", { ascending: true })
        .range(from, to)
    ),
  ]);
  const nowIso = now.toISOString();
  const past = cal.meetings.filter((m) => m.at < nowIso && m.status !== "cancelled").sort((a, b) => b.at.localeCompare(a.at));

  // Последният отбелязан изход за всяка среща.
  const outcomeBy = new Map<string, RazgovorRow["outcome"]>();
  for (const a of acts.rows) {
    const bid = a.metadata && typeof a.metadata.booking_id === "string" ? a.metadata.booking_id : null;
    if (!bid) continue;
    outcomeBy.set(bid, {
      title: (a.title ?? "").trim(),
      outcome: typeof a.metadata?.outcome === "string" ? (a.metadata.outcome as string) : null,
      contactId: a.contact_id,
    });
  }
  const analizi = await loadAnalizi(past.map((m) => m.id));
  return {
    rows: past.map((m) => ({ ...m, outcome: outcomeBy.get(m.id) ?? null, analiz: analizi.get(m.id) ?? null })),
    closers: cal.closers.map((c) => ({ id: c.id, name: c.name })),
  };
}

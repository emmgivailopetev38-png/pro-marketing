import "server-only";
/**
 * „🪫 Изчерпани · 7 опита“ (15.12.2026) — картоните, на които екипът е звънял 7 пъти без
 * отговор. Излизат от опашката, но не изпадат: тук ги виждат Ивайло, мениджърът и сетърът
 * (само гледа), и шефовете ги връщат с „↩ Върни в опашката“. Правилата: opiti-rules.ts.
 */
import { createServiceClient } from "@/lib/supabase/service";
import { allRows } from "@/lib/supabase/all-rows";
import { loadLeadCards } from "./queue";
import { ASSIGN_TYPE, ESCALATED_TYPE } from "./queue-rules";
import { IZCHERPAN_TYPE, SIGNAL_TYPES, VRNAT_REASON, opitiPoKontakt, type OpitRow } from "./opiti-rules";
import type { QueueLead } from "./types";

type Sb = ReturnType<typeof createServiceClient>;

const MAX_IZCHERPANI = 500;

/** Кои картони са изчерпани СЕГА (маркерът важи и никой не е звънял / връщал след него). */
export async function izcherpaniSega(sb: Sb = createServiceClient()): Promise<Map<string, string>> {
  const { data: marks, error } = await sb
    .from("contact_activities")
    .select("contact_id")
    .eq("activity_type", IZCHERPAN_TYPE)
    .order("occurred_at", { ascending: false })
    .limit(MAX_IZCHERPANI);
  if (error || !marks?.length) return new Map();
  const ids = [...new Set(marks.map((m) => String(m.contact_id)))];
  const { rows } = await allRows<OpitRow>((from, to) =>
    sb
      .from("contact_activities")
      .select("contact_id, activity_type, occurred_at, metadata")
      .in("contact_id", ids)
      .in("activity_type", ["call", ASSIGN_TYPE, ESCALATED_TYPE, IZCHERPAN_TYPE, ...SIGNAL_TYPES])
      .order("occurred_at", { ascending: false })
      .order("id", { ascending: true })
      .range(from, to)
  );
  const out = new Map<string, string>();
  for (const [id, info] of opitiPoKontakt(rows)) if (info.izcherpanAt) out.set(id, info.izcherpanAt);
  return out;
}

/** Картите на изчерпаните — най-скоро изчерпаните най-горе. */
export async function loadIzcherpani(): Promise<QueueLead[]> {
  const sega = await izcherpaniSega();
  const ids = [...sega.entries()].sort((a, b) => b[1].localeCompare(a[1])).map(([id]) => id);
  return loadLeadCards(ids);
}

/**
 * „↩ Върни в опашката“: маркер „дадено на екипа“ с vrnat = true (броячът и 7-те дни тръгват
 * отначало), чуване днес. Картата излиза в „🤝 От Ивайло“, докато екипът не звънне веднъж.
 */
export async function vrashtaneVOpashkata(args: { contactId: string; by: string; bySlug: string | null }): Promise<{ ok: boolean; error?: string }> {
  const sb = createServiceClient();
  const sega = await izcherpaniSega(sb);
  if (!sega.has(args.contactId)) return { ok: false, error: "Картонът вече не е в „Изчерпани“." };
  const nowIso = new Date().toISOString();
  const { error } = await sb.from("contact_activities").insert({
    contact_id: args.contactId,
    activity_type: ASSIGN_TYPE,
    title: "↩ Върнат в опашката след 7 опита",
    body: null,
    occurred_at: nowIso,
    created_by: args.by,
    metadata: { kind: "given", vrnat: true, reason: VRNAT_REASON, by_slug: args.bySlug },
  });
  if (error) return { ok: false, error: `Не се върна: ${error.message}` };
  const { error: cErr } = await sb.from("contacts").update({ followup_status: "needs_call", next_followup_at: nowIso }).eq("id", args.contactId);
  if (cErr) return { ok: false, error: `Маркерът е записан, но картонът не се обнови: ${cErr.message}` };
  return { ok: true };
}

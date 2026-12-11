import "server-only";
import { createServiceClient } from "@/lib/supabase/service";
import { otReda, type NovaOperativka, type Operativka } from "./operativki-rules";

/**
 * „🎥 Оперативки“ (11.12.2026) — таблица ekip_operativki, само през сървъра (service role).
 * Правилата са в lib/team/operativki-rules.ts. Няма ли още таблицата — празен списък,
 * а записът казва, че модулът още не е включен в базата.
 */

const POLETA = "id, held_at, title, recording_url, duration_min, summary, decisions, tasks, participants, source, hidden, created_by";

export async function loadOperativki({ sasSkritite = false }: { sasSkritite?: boolean } = {}): Promise<Operativka[]> {
  try {
    const sb = createServiceClient();
    let q = sb.from("ekip_operativki").select(POLETA).order("held_at", { ascending: false }).limit(500);
    if (!sasSkritite) q = q.eq("hidden", false);
    const { data, error } = await q;
    if (error) return [];
    return ((data ?? []) as Record<string, unknown>[]).map(otReda).filter((o): o is Operativka => !!o);
  } catch {
    return [];
  }
}

/** Последната видима — за лентата в „Табло“. */
export async function poslednaOperativka(): Promise<Operativka | null> {
  try {
    const sb = createServiceClient();
    const { data, error } = await sb.from("ekip_operativki").select(POLETA).eq("hidden", false).order("held_at", { ascending: false }).limit(1);
    if (error || !data?.length) return null;
    return otReda(data[0] as Record<string, unknown>);
  } catch {
    return null;
  }
}

const NE_E_VKLYUCHENO = "Оперативките още не са включени в базата. Кажи на Ивайло.";
const OPITAI_PAK = "Не се записа. Опитай пак след малко.";
const DVOEN = "Този запис вече е в списъка.";

function red(o: NovaOperativka) {
  return {
    held_at: o.heldAt,
    title: o.title,
    recording_url: o.recordingUrl,
    duration_min: o.durationMin,
    summary: o.summary,
    decisions: o.decisions,
    tasks: o.tasks,
    participants: o.participants,
  };
}

function greshka(code: string | undefined): string {
  if (code === "42P01" || code === "PGRST205") return NE_E_VKLYUCHENO;
  if (code === "23505") return DVOEN;
  return OPITAI_PAK;
}

export async function dobaviOperativka(o: NovaOperativka, kto: string): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  try {
    const sb = createServiceClient();
    if (o.recordingUrl) {
      const { data: ima } = await sb.from("ekip_operativki").select("id").eq("recording_url", o.recordingUrl).eq("hidden", false).limit(1);
      if (ima && ima.length > 0) return { ok: false, error: DVOEN };
    }
    const { data, error } = await sb
      .from("ekip_operativki")
      .insert({ ...red(o), source: "manual", created_by: kto.slice(0, 120) })
      .select("id")
      .single();
    if (error) return { ok: false, error: greshka(error.code) };
    return { ok: true, id: String(data.id) };
  } catch {
    return { ok: false, error: OPITAI_PAK };
  }
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function popraviOperativka(id: string, o: NovaOperativka): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!UUID.test(id)) return { ok: false, error: "Непознат запис. Опресни страницата." };
  try {
    const sb = createServiceClient();
    const { data, error } = await sb
      .from("ekip_operativki")
      .update({ ...red(o), updated_at: new Date().toISOString() })
      .eq("id", id)
      .select("id");
    if (error) return { ok: false, error: greshka(error.code) };
    if (!data?.length) return { ok: false, error: "Записът го няма. Опресни страницата." };
    return { ok: true };
  } catch {
    return { ok: false, error: OPITAI_PAK };
  }
}

/** „Скрий“ / „Върни“ — мека забрана, нищо не се трие. */
export async function skriiOperativka(id: string, hidden: boolean): Promise<{ ok: true; title: string } | { ok: false; error: string }> {
  if (!UUID.test(id)) return { ok: false, error: "Непознат запис. Опресни страницата." };
  try {
    const sb = createServiceClient();
    const { data, error } = await sb
      .from("ekip_operativki")
      .update({ hidden, updated_at: new Date().toISOString() })
      .eq("id", id)
      .select("title");
    if (error) return { ok: false, error: greshka(error.code) };
    if (!data?.length) return { ok: false, error: "Записът го няма. Опресни страницата." };
    return { ok: true, title: String(data[0].title) };
  } catch {
    return { ok: false, error: OPITAI_PAK };
  }
}

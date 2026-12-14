import "server-only";
import { createServiceClient } from "@/lib/supabase/service";
import { dayKey } from "@/lib/contacts/followup";
import { NACHALO_PODRAZBIRANE } from "./dashboard-rules";

/**
 * „От началото“ (15.12.2026) — денят (по София) на първия запис в CRM-а: най-ранният от
 * картоните (без личните контакти на Ивайло), срещите и обажданията/сделките.
 * Три заявки по един ред; паметта е за час — началото на бизнеса не мърда.
 */
const EXCLUDED_SOURCES = "(hermes,manual)";
const CHAS = 3_600_000;
let pamet: { den: string; koga: number } | null = null;

export async function nachaloNaBiznesa(now: Date = new Date()): Promise<string> {
  if (pamet && now.getTime() - pamet.koga < CHAS) return pamet.den;
  try {
    const sb = createServiceClient();
    const [c, b, a] = await Promise.all([
      sb.from("contacts").select("created_at").not("source", "in", EXCLUDED_SOURCES).order("created_at", { ascending: true }).limit(1),
      sb.from("bookings").select("created_at").order("created_at", { ascending: true }).limit(1),
      sb.from("contact_activities").select("occurred_at").order("occurred_at", { ascending: true }).limit(1),
    ]);
    const dati = [
      (c.data?.[0] as { created_at?: string } | undefined)?.created_at,
      (b.data?.[0] as { created_at?: string } | undefined)?.created_at,
      (a.data?.[0] as { occurred_at?: string } | undefined)?.occurred_at,
    ].filter((x): x is string => !!x && !Number.isNaN(Date.parse(x)));
    if (dati.length === 0) return NACHALO_PODRAZBIRANE;
    const den = dayKey(dati.sort()[0]);
    pamet = { den, koga: now.getTime() };
    return den;
  } catch (e) {
    console.error("[nachalo]", e);
    return NACHALO_PODRAZBIRANE;
  }
}

/** „От началото“ в „Напредък“ (плъзгащ прозорец в дни): колко дни назад е първият запис, поне 1. */
export async function dniOtNachaloto(now: Date = new Date()): Promise<number> {
  const den = await nachaloNaBiznesa(now);
  const ms = Date.parse(`${den}T00:00:00Z`);
  return Number.isFinite(ms) ? Math.max(1, Math.ceil((now.getTime() - ms) / 86_400_000)) : 1;
}

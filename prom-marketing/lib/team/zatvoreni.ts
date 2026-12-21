import "server-only";
import { allRows } from "@/lib/supabase/all-rows";
import type { createServiceClient } from "@/lib/supabase/service";
import { kluchoveNaChovek } from "./bukval-rules";
import { zatvorenChip, type ZatvorenChip } from "./zatvoren-rules";

/**
 * Чипът „✅ Затворен“ (+ „📆 разсрочено“) в списъците — Лийдове, Звънене → Срещите и
 * Календара (18.12.2026, Сезер). Затворен = картонът е на етап „won“; разсрочено — по
 * последната „🏆 Спечелен“ (metadata.plashtane). Правилата са в zatvoren-rules.ts.
 */

type Sb = ReturnType<typeof createServiceClient>;

export interface ZatvoreniIndex {
  poKarton(contactId: string): ZatvorenChip | null;
  poChovek(email: string | null | undefined, phone: string | null | undefined): ZatvorenChip | null;
}

export const PRAZNI_ZATVORENI: ZatvoreniIndex = { poKarton: () => null, poChovek: () => null };

export async function loadZatvoreni(sb: Sb): Promise<ZatvoreniIndex> {
  const won = await allRows<{ id: string; phone: string | null; email: string | null; stage: string | null }>((from, to) =>
    sb.from("contacts").select("id, phone, email, stage").eq("stage", "won").order("id", { ascending: true }).range(from, to)
  );
  if (won.error) {
    console.error("[zatvoreni] картоните:", won.error);
    return PRAZNI_ZATVORENI;
  }
  if (won.rows.length === 0) return PRAZNI_ZATVORENI;
  const akt = await allRows<{ id: string; contact_id: string; occurred_at: string; metadata: Record<string, unknown> | null }>((from, to) =>
    sb
      .from("contact_activities")
      .select("id, contact_id, occurred_at, metadata")
      .eq("activity_type", "stage_change")
      .eq("metadata->>to", "won")
      .order("id", { ascending: true })
      .range(from, to)
  );
  if (akt.error) console.error("[zatvoreni] активностите:", akt.error);
  const posleden = new Map<string, { at: string; metadata: Record<string, unknown> | null }>();
  for (const a of akt.rows) {
    const p = posleden.get(a.contact_id);
    if (!p || a.occurred_at > p.at) posleden.set(a.contact_id, { at: a.occurred_at, metadata: a.metadata });
  }
  const poId = new Map<string, ZatvorenChip>();
  const poKluch = new Map<string, ZatvorenChip>();
  for (const c of won.rows) {
    const chip = zatvorenChip(c.stage, posleden.get(c.id)?.metadata ?? null);
    if (!chip) continue;
    poId.set(c.id, chip);
    for (const k of kluchoveNaChovek(c.email, c.phone)) poKluch.set(k, chip);
  }
  return {
    poKarton: (id) => poId.get(id) ?? null,
    poChovek(email, phone) {
      for (const k of kluchoveNaChovek(email, phone)) {
        const c = poKluch.get(k);
        if (c) return c;
      }
      return null;
    },
  };
}

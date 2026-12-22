import "server-only";
import { afiliatIzvorLabel, eAfiliatLiid } from "@/lib/leads/afiliat";
import type { createServiceClient } from "@/lib/supabase/service";

type Sb = ReturnType<typeof createServiceClient>;
type Kontakt = { source: string | null; source_ref: string | null };

/**
 * Кой афилиейт е довел лийда: contacts.source_ref (id на афилиейта) → „🤝 Афилиейт · Име, град“.
 * Без лийдове от афилиейти няма заявка. При грешка остава общият етикет.
 */
export async function afiliatEtiketi(sb: Sb, kontakti: readonly Kontakt[]): Promise<Map<string, string>> {
  const m = new Map<string, string>();
  const ids = [...new Set(kontakti.filter((k) => eAfiliatLiid(k.source) && k.source_ref).map((k) => k.source_ref as string))];
  if (ids.length === 0) return m;
  try {
    for (let i = 0; i < ids.length; i += 100) {
      const { data } = await sb.from("afiliati").select("id, full_name, city").in("id", ids.slice(i, i + 100));
      for (const a of (data ?? []) as Array<{ id: string; full_name: string; city: string | null }>) m.set(a.id, afiliatIzvorLabel({ ime: a.full_name, grad: a.city }));
    }
  } catch (e) {
    console.error("[afiliat-izvori]", e instanceof Error ? e.message : e);
  }
  return m;
}

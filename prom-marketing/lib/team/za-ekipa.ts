import "server-only";
import { createServiceClient } from "@/lib/supabase/service";
import { allRows } from "@/lib/supabase/all-rows";
import { IZTOCHNICI_ZA_EKIPA } from "./karton-rules";
import { iztochnikZaEkipa, izklyucheniyaZaEkipa, type IzvanAkt, type IzvanKontakt } from "./za-ekipa-rules";

export { eZaEkipa, orZaEkipa } from "./za-ekipa-rules";

/** Правилата и защо — в za-ekipa-rules.ts и karton-rules.ts (17.12.2026: Meta, записаните от сайта, вписаните от екипа). */

type Sb = ReturnType<typeof createServiceClient>;

const KESH_MS = 60_000;
const NA_ZAYAVKA = 100;
let kesh: { at: number; ids: Set<string> } | null = null;

/**
 * Картоните с „чужд“ източник, които все пак са на екипа (роден от Meta заявка, даден изрично,
 * води го клоузър). Кеш 60 сек. При грешка — последното знайно или празно: по-добре скрит,
 * отколкото личен контакт на Ивайло при екипа.
 */
export async function izklyucheniyaNaEkipa(sb: Sb = createServiceClient(), svezh = false): Promise<Set<string>> {
  if (!svezh && kesh && Date.now() - kesh.at < KESH_MS) return kesh.ids;
  try {
    const [kontaktiR, ekipR] = await Promise.all([
      allRows<IzvanKontakt>((from, to) =>
        sb
          .from("contacts")
          .select("id, source, created_at, owner_id")
          .not("source", "in", `(${IZTOCHNICI_ZA_EKIPA.join(",")})`)
          .not("source", "like", "uebinar*")
          .order("id", { ascending: true })
          .range(from, to)
      ),
      sb.from("team_members").select("id, role"),
    ]);
    if (kontaktiR.error) throw new Error(kontaktiR.error);
    if (ekipR.error) throw new Error(ekipR.error.message);
    const ekip = new Set(((ekipR.data ?? []) as Array<{ id: string; role: string }>).filter((m) => m.role !== "owner").map((m) => m.id));
    const ids = kontaktiR.rows.map((c) => c.id);
    const parcheta: string[][] = [];
    for (let i = 0; i < ids.length; i += NA_ZAYAVKA) parcheta.push(ids.slice(i, i + NA_ZAYAVKA));
    const akt = await Promise.all(
      parcheta.map((part) =>
        allRows<IzvanAkt>((from, to) =>
          sb
            .from("contact_activities")
            .select("contact_id, activity_type, occurred_at, metadata")
            .in("contact_id", part)
            .in("activity_type", ["meta_lead", "team_assigned"])
            .order("id", { ascending: true })
            .range(from, to)
        )
      )
    );
    const greshka = akt.find((r) => r.error)?.error;
    if (greshka) throw new Error(greshka);
    const out = izklyucheniyaZaEkipa(kontaktiR.rows, akt.flatMap((r) => r.rows), ekip);
    kesh = { at: Date.now(), ids: out };
    return out;
  } catch (e) {
    console.error("[ekip] чии са лийдовете:", e instanceof Error ? e.message : e);
    return kesh?.ids ?? new Set();
  }
}

/** Един картон (картонът, записите, демо отметката, писмото „нов лийд“ — то със `svezh`, без кеша). */
export async function kartonZaEkipa(
  id: string,
  source: string | null | undefined,
  sb: Sb = createServiceClient(),
  svezh = false
): Promise<boolean> {
  if (iztochnikZaEkipa(source)) return true;
  return (await izklyucheniyaNaEkipa(sb, svezh)).has(id);
}

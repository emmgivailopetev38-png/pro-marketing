import "server-only";
import { allRows } from "@/lib/supabase/all-rows";
import type { createServiceClient } from "@/lib/supabase/service";
import { BEZPLATNO_OTGOVOR, kontaktiTarsyashtiBezplatno, tarsiBezplatno } from "./bezplatno";

type Sb = ReturnType<typeof createServiceClient>;
type Zayavka = { contact_id: string; meta_lead_id: string | null; occurred_at: string };

/**
 * Картоните, които по най-новата си Meta заявка търсят само безплатно (правилото е в
 * bezplatno.ts). Едно малко четене за всички екрани и за Ели: само заявките с отговор
 * „bezplatno“ (JSON съдържане в базата), после техните картони. Само чете.
 */
export async function loadBezplatnoIds(sb: Sb): Promise<Set<string>> {
  const { rows: ml, error } = await allRows<{ meta_lead_id: string; field_data: unknown }>((from, to) =>
    sb
      .from("meta_leads")
      .select("meta_lead_id, field_data")
      // jsonb: подава се JSON низ — масив postgrest-js кодира като „{…}“ (Postgres масив) → „invalid input syntax for type json“.
      .contains("field_data", JSON.stringify([{ values: [BEZPLATNO_OTGOVOR] }]))
      .order("id", { ascending: true })
      .range(from, to)
  );
  if (error) throw new Error(`безплатните заявки: ${error}`);
  const refs = new Set(ml.filter((m) => tarsiBezplatno(m.field_data)).map((m) => String(m.meta_lead_id)));
  if (refs.size === 0) return new Set();
  const refList = [...refs];

  const [{ data: poRef }, { data: poAkt }] = await Promise.all([
    sb.from("contacts").select("id, source_ref").in("source_ref", refList),
    sb
      .from("contact_activities")
      .select("contact_id")
      .eq("activity_type", "meta_lead")
      .in("metadata->>meta_lead_id", refList),
  ]);
  const ids = [
    ...new Set([
      ...((poRef ?? []) as Array<{ id: string }>).map((c) => String(c.id)),
      ...((poAkt ?? []) as Array<{ contact_id: string }>).map((a) => String(a.contact_id)),
    ]),
  ];
  if (ids.length === 0) return new Set();

  // Всички заявки на тези картони — решава най-новата.
  const [{ rows: zayavki }, { data: kontakti }] = await Promise.all([
    allRows<Zayavka>((from, to) =>
      sb
        .from("contact_activities")
        .select("contact_id, occurred_at, meta_lead_id:metadata->>meta_lead_id")
        .in("contact_id", ids)
        .eq("activity_type", "meta_lead")
        .order("occurred_at", { ascending: false })
        .order("id", { ascending: true })
        .range(from, to) as unknown as PromiseLike<{ data: Zayavka[] | null; error: { message: string } | null }>
    ),
    sb.from("contacts").select("id, source_ref").in("id", ids),
  ]);
  const sourceRef = new Map(((kontakti ?? []) as Array<{ id: string; source_ref: string | null }>).map((c) => [String(c.id), c.source_ref]));
  return kontaktiTarsyashtiBezplatno(zayavki, sourceRef, refs);
}

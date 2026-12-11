import "server-only";
import { allRows } from "@/lib/supabase/all-rows";
import type { createServiceClient } from "@/lib/supabase/service";
import { produktZaLiid, signaliOtAktivnosti, type Produkt, type ProduktAktivnost } from "./produkt";
import { RUCHEN_AKTIVNOST } from "./ruchen";

/**
 * Продуктът на лийдовете от базата — едно четене за всички екрани („Звънене“,
 * „Всички лийдове“, „💼 Продажби“, картона в CRM-а). Правилата са в produkt.ts.
 *
 * Чете само активностите, по които се познава: `meta_lead` (с продукта, който
 * уебхукът записва, или кампанията/формата), `uebinar_registration` и
 * `website_form` (/konsultacia и /programa), `ekip_ruchno` („➕ Нов лийд“ на ръка). От metadata — само нужните ключове,
 * не целите отговори.
 */

type Sb = ReturnType<typeof createServiceClient>;

const TIPOVE = ["meta_lead", "uebinar_registration", "website_form", RUCHEN_AKTIVNOST];
const KLYUCHOVE = ["produkt", "page_id", "form_id", "form_name", "campaign_name", "adset_name", "meta_lead_id"] as const;
const COLS = ["contact_id", "activity_type", "occurred_at", ...KLYUCHOVE.map((k) => `${k}:metadata->>${k}`)].join(", ");
/** id-та на заявка — `.in()` отива в адреса и дълъг списък го чупи */
const NA_ZAYAVKA = 150;

type Red = { contact_id: string; activity_type: string; occurred_at: string } & Partial<Record<(typeof KLYUCHOVE)[number], string | null>>;

function kamAktivnost(r: Red): ProduktAktivnost {
  const metadata: Record<string, unknown> = {};
  for (const k of KLYUCHOVE) if (r[k]) metadata[k] = r[k];
  return { activity_type: r.activity_type, occurred_at: r.occurred_at, metadata };
}

/** Активностите за продукта по човек — за тези id-та или (без ids) за всички в базата. */
export async function loadProduktAktivnosti(sb: Sb, ids?: readonly string[]): Promise<Map<string, ProduktAktivnost[]>> {
  const page = (chunk: readonly string[] | null) =>
    allRows<Red>((from, to) => {
      let q = sb.from("contact_activities").select(COLS).in("activity_type", TIPOVE);
      if (chunk) q = q.in("contact_id", [...chunk]);
      return q.order("id", { ascending: true }).range(from, to) as unknown as PromiseLike<{ data: Red[] | null; error: { message: string } | null }>;
    });

  const chunks: Array<readonly string[] | null> = [];
  if (ids === undefined) chunks.push(null);
  else for (let i = 0; i < ids.length; i += NA_ZAYAVKA) chunks.push(ids.slice(i, i + NA_ZAYAVKA));

  const out = new Map<string, ProduktAktivnost[]>();
  const results = await Promise.all(chunks.map(page));
  for (const { rows, error } of results) {
    if (error) console.error("[produkt] активностите:", error);
    for (const r of rows) {
      const list = out.get(r.contact_id) ?? [];
      list.push(kamAktivnost(r));
      out.set(r.contact_id, list);
    }
  }
  return out;
}

export interface KontaktZaProdukt {
  id: string;
  source?: string | null;
  company?: string | null;
  business?: string | null;
}

/** Продуктът на всеки от тези хора. `all` — четат се активностите на всички (за „Всички лийдове“). При грешка — по източника. */
export async function produktZaKontakti(
  sb: Sb,
  contacts: readonly KontaktZaProdukt[],
  opts: { all?: boolean } = {}
): Promise<Map<string, Produkt | null>> {
  const out = new Map<string, Produkt | null>();
  if (contacts.length === 0) return out;
  let akt = new Map<string, ProduktAktivnost[]>();
  try {
    akt = await loadProduktAktivnosti(sb, opts.all ? undefined : [...new Set(contacts.map((c) => c.id))]);
  } catch (e) {
    console.error("[produkt]", e instanceof Error ? e.message : e);
  }
  for (const c of contacts) {
    out.set(c.id, produktZaLiid({ source: c.source, company: c.company, business: c.business, ...signaliOtAktivnosti(akt.get(c.id) ?? []) }));
  }
  return out;
}

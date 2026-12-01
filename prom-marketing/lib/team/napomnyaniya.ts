import "server-only";
import { createServiceClient } from "@/lib/supabase/service";
import { allRows } from "@/lib/supabase/all-rows";
import { NA_ZHIVO } from "@/lib/uebinar/na-zhivo";
import { OTPISVANE_TYPE } from "@/lib/uebinar/otpisvane";
import {
  sastaviSpisaka,
  tabloNapomnyaniya,
  type KontaktRow,
  type NapomnyaneCall,
  type NapomnyaniyaSpisak,
  type NapomnyaniyaTablo,
  type PrisastvieRow,
  type RegRow,
} from "./napomnyaniya-rules";

/**
 * Изданията за напомнянията. Новото е текущото от na-zhivo.ts; миналото е
 * записано тук (slug в metadata.uebinar на записването + ключът в
 * uebinar_prisastvie). За следващо издание: МИНАЛО става сегашното NA_ZHIVO.
 */
export const MINALO = { slug: "pokazhi-ne-prodavai", kluch: "2026-11-29", label: "29.11" } as const;

export function novoLabel(): string {
  return new Intl.DateTimeFormat("bg-BG", { timeZone: "Europe/Sofia", day: "2-digit", month: "2-digit" }).format(new Date(NA_ZHIVO.dateISO));
}

/**
 * Списъкът + суровите обаждания (за таблото). `sIzpusnali: false` (ролята
 * „napomnyane“ и таблото) — миналото издание и присъствието му изобщо не се четат.
 */
async function zaredi(sIzpusnali: boolean): Promise<{ spisak: NapomnyaniyaSpisak; obazhdaniya: NapomnyaneCall[] }> {
  const sb = createServiceClient();
  const slugove = sIzpusnali ? [NA_ZHIVO.slug, MINALO.slug] : [NA_ZHIVO.slug];
  const [regsRes, prisRes, otpRes, callsRes] = await Promise.all([
    allRows<{ contact_id: string; occurred_at: string; metadata: { uebinar?: unknown; prati_ot?: unknown } | null }>((from, to) =>
      sb
        .from("contact_activities")
        .select("contact_id, occurred_at, metadata")
        .eq("activity_type", "uebinar_registration")
        .in("metadata->>uebinar", slugove)
        .order("id")
        .range(from, to)
    ),
    sIzpusnali
      ? allRows<PrisastvieRow>((from, to) =>
          sb.from("uebinar_prisastvie").select("contact_id, segment, zapisal_chas_at").eq("uebinar", MINALO.kluch).order("id").range(from, to)
        )
      : Promise.resolve({ rows: [] as PrisastvieRow[], error: null as string | null }),
    allRows<{ contact_id: string }>((from, to) =>
      sb.from("contact_activities").select("contact_id").eq("activity_type", OTPISVANE_TYPE).order("id").range(from, to)
    ),
    allRows<{ contact_id: string; occurred_at: string; created_by: string | null; metadata: { outcome?: unknown } | null }>((from, to) =>
      sb
        .from("contact_activities")
        .select("contact_id, occurred_at, created_by, metadata")
        .eq("activity_type", "call")
        .eq("metadata->>napomnyane_za", NA_ZHIVO.slug)
        .order("id")
        .range(from, to)
    ),
  ]);
  const err = regsRes.error ?? prisRes.error ?? otpRes.error ?? callsRes.error;
  if (err) throw new Error(err);

  const regs: RegRow[] = regsRes.rows.map((r) => ({
    contact_id: r.contact_id,
    occurred_at: r.occurred_at,
    uebinar: typeof r.metadata?.uebinar === "string" ? r.metadata.uebinar : null,
    prati_ot: typeof r.metadata?.prati_ot === "string" ? r.metadata.prati_ot : null,
  }));
  const ids = [...new Set(regs.map((r) => r.contact_id))];
  // Парчетата по 200 се четат успоредно (30.11.2026: бяха едно след друго); редът е същият.
  const parcheta: string[][] = [];
  for (let i = 0; i < ids.length; i += 200) parcheta.push(ids.slice(i, i + 200));
  const otgovori = await Promise.all(
    parcheta.map((part) => sb.from("contacts").select("id, full_name, phone, email, stage, followup_status").in("id", part))
  );
  const kontakti: KontaktRow[] = [];
  for (const { data, error } of otgovori) {
    if (error) throw new Error(error.message);
    kontakti.push(...((data ?? []) as KontaktRow[]));
  }
  const obazhdaniya: NapomnyaneCall[] = callsRes.rows.map((c) => ({
    contact_id: c.contact_id,
    occurred_at: c.occurred_at,
    created_by: c.created_by,
    outcome: typeof c.metadata?.outcome === "string" ? c.metadata.outcome : null,
  }));

  const spisak = sastaviSpisaka({
    novSlug: NA_ZHIVO.slug,
    starSlug: sIzpusnali ? MINALO.slug : null,
    regs,
    kontakti,
    prisastvie: prisRes.rows,
    otpisani: otpRes.rows.map((r) => r.contact_id),
    obazhdaniya,
  });
  return { spisak, obazhdaniya };
}

export async function zarediNapomnyaniya(opts: { sIzpusnali?: boolean } = {}): Promise<NapomnyaniyaSpisak> {
  return (await zaredi(opts.sIzpusnali ?? true)).spisak;
}

/** Блокът „🔔 Напомняния за уебинара“ в таблото — само текущото издание. */
export async function zarediNapomnyaniyaTablo(now: Date = new Date()): Promise<NapomnyaniyaTablo> {
  const { spisak, obazhdaniya } = await zaredi(false);
  return tabloNapomnyaniya(spisak.novi, obazhdaniya, now);
}

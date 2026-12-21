import "server-only";
import { createServiceClient } from "@/lib/supabase/service";
import { allRows } from "@/lib/supabase/all-rows";
import { NA_ZHIVO } from "@/lib/uebinar/na-zhivo";
import { OTPISVANE_TYPE } from "@/lib/uebinar/otpisvane";
import { kluchNa } from "@/lib/uebinar/izdaniya";
import {
  izdaniyaZaNapomnyaniya,
  sastaviSpisaka,
  tabloNapomnyaniya,
  type KontaktRow,
  type NapomnyaneCall,
  type NapomnyaniyaSpisak,
  type NapomnyaniyaTablo,
  type PrisastvieRow,
  type RegRow,
} from "./napomnyaniya-rules";

/*
 * Изданията за напомнянията (04.12.2026 — вече не са заковани): izdaniyaZaNapomnyaniya.
 * „Новото“ = предстоящото издание (или null, ако датата не е обявена), „изпуснаха
 * миналия“ = предишното на новото, а без ново — последното минало. Изходите на бутоните
 * се пишат с napomnyane_za = NA_ZHIVO.slug (app/ekip/napomnyaniya/actions.ts).
 */

/**
 * Списъкът + суровите обаждания (за таблото). `sIzpusnali: false` (ролята
 * „napomnyane“ и таблото) — миналото издание и присъствието му изобщо не се четат.
 */
async function zaredi(sIzpusnali: boolean, now: Date = new Date()): Promise<{ spisak: NapomnyaniyaSpisak; obazhdaniya: NapomnyaneCall[] }> {
  const sb = createServiceClient();
  const { novo, minalo } = izdaniyaZaNapomnyaniya(now);
  const star = sIzpusnali ? minalo : null;
  const slugove = [novo?.slug, star?.slug].filter((s): s is string => !!s);
  if (slugove.length === 0) return { spisak: sastaviSpisaka({ novSlug: null, starSlug: null, regs: [], kontakti: [], prisastvie: [], otpisani: [], obazhdaniya: [] }), obazhdaniya: [] };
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
    star
      ? allRows<PrisastvieRow>((from, to) =>
          sb.from("uebinar_prisastvie").select("contact_id, segment, zapisal_chas_at").eq("uebinar", kluchNa(star)).order("id").range(from, to)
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
  // Без ново издание старите напомняния (преди миналия уебинар) не са статус за „изпуснаха“ —
  // броят се само обажданията след началото му.
  const otKoga = novo ? "" : (minalo?.dateISO ? new Date(minalo.dateISO).toISOString() : "");
  const obazhdaniya: NapomnyaneCall[] = callsRes.rows
    .filter((c) => !otKoga || new Date(c.occurred_at).toISOString() >= otKoga)
    .map((c) => ({
      contact_id: c.contact_id,
      occurred_at: c.occurred_at,
      created_by: c.created_by,
      outcome: typeof c.metadata?.outcome === "string" ? c.metadata.outcome : null,
    }));

  const spisak = sastaviSpisaka({
    novSlug: novo?.slug ?? null,
    starSlug: star?.slug ?? null,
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
  const { spisak, obazhdaniya } = await zaredi(false, now);
  return tabloNapomnyaniya(spisak.novi, obazhdaniya, now);
}

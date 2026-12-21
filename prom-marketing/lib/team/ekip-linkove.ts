import "server-only";
import { createServiceClient } from "@/lib/supabase/service";
import type { NovZatoplyasht, ZatoplyashtLink } from "./zatoplyane-rules";

/**
 * Външните линкове на екипа (30.11.2026) — таблица ekip_linkove.
 * 'sesia' — записване за лична сесия за разбор при RevStream (Рей и екипа му),
 * 'skript' — скриптовете за продажби,
 * 'zatoplyane' — „🔥 Затоплящи материали“ за follow-up (07.12.2026): с категория,
 *   „кога да го пратиш“ (opisanie) и кой го е добавил. Правилата — lib/team/zatoplyane-rules.ts.
 * Няма ли още таблицата (или колоните) — празен списък.
 */

export type EkipLinkVid = "sesia" | "skript" | "zatoplyane";

export interface EkipLink {
  id: string;
  vid: EkipLinkVid;
  ime: string;
  url: string;
  opisanie: string | null;
  red: number;
}

export async function loadEkipLinkove(vid: EkipLinkVid): Promise<EkipLink[]> {
  try {
    const sb = createServiceClient();
    const { data, error } = await sb
      .from("ekip_linkove")
      .select("id, vid, ime, url, opisanie, red")
      .eq("vid", vid)
      .eq("active", true)
      .order("red", { ascending: true })
      .order("created_at", { ascending: true });
    if (error) return [];
    return ((data ?? []) as EkipLink[]).filter((l) => /^https?:\/\//i.test(l.url));
  } catch {
    return [];
  }
}

/** „🔥 Затоплящи материали“ — активните, по реда в категорията; добавените от екипа са след засетите. */
export async function loadZatoplyane(): Promise<ZatoplyashtLink[]> {
  try {
    const sb = createServiceClient();
    const { data, error } = await sb
      .from("ekip_linkove")
      .select("id, ime, url, opisanie, kategoriya, red, dobavil")
      .eq("vid", "zatoplyane")
      .eq("active", true)
      .order("red", { ascending: true })
      .order("created_at", { ascending: true });
    if (error) return [];
    return (data ?? [])
      .filter((l) => /^https?:\/\//i.test(String(l.url)))
      .map((l) => ({
        id: String(l.id),
        ime: String(l.ime),
        url: String(l.url),
        koga: l.opisanie ?? null,
        kategoriya: l.kategoriya ?? null,
        red: Number(l.red ?? 0),
        dobavil: l.dobavil ?? null,
      }));
  } catch {
    return [];
  }
}

/** Добавените от екипа идват след засетите (те са с red 1–9 в категорията си). */
const RED_OT_EKIPA = 100;

const DVOEN = "Този линк вече е в списъка.";

export async function dobaviZatoplyasht(l: NovZatoplyasht, dobavil: string): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  try {
    const sb = createServiceClient();
    const { data: ima } = await sb.from("ekip_linkove").select("id").eq("vid", "zatoplyane").eq("url", l.url).eq("active", true).limit(1);
    if (ima && ima.length > 0) return { ok: false, error: DVOEN };
    const { data, error } = await sb
      .from("ekip_linkove")
      .insert({ vid: "zatoplyane", kategoriya: l.kategoriya, ime: l.ime, url: l.url, opisanie: l.koga, red: RED_OT_EKIPA, dobavil: dobavil.slice(0, 120) })
      .select("id")
      .single();
    if (error) return { ok: false, error: error.code === "23505" ? DVOEN : "Не се записа — опитай пак след малко." };
    return { ok: true, id: String(data.id) };
  } catch {
    return { ok: false, error: "Не се записа — опитай пак след малко." };
  }
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Скрива (active = false) — само затоплящ линк; сесиите и скриптовете не се пипат оттук. */
export async function skriiZatoplyasht(id: string): Promise<{ ok: true; ime: string } | { ok: false; error: string }> {
  if (!UUID.test(id)) return { ok: false, error: "Непознат линк — опресни страницата." };
  try {
    const sb = createServiceClient();
    const { data, error } = await sb
      .from("ekip_linkove")
      .update({ active: false })
      .eq("id", id)
      .eq("vid", "zatoplyane")
      .eq("active", true)
      .select("ime");
    if (error) return { ok: false, error: "Не се скри — опитай пак след малко." };
    if (!data || data.length === 0) return { ok: false, error: "Линкът вече е скрит или го няма — опресни страницата." };
    return { ok: true, ime: String(data[0].ime) };
  } catch {
    return { ok: false, error: "Не се скри — опитай пак след малко." };
  }
}

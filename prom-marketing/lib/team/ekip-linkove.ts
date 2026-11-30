import "server-only";
import { createServiceClient } from "@/lib/supabase/service";

/**
 * Външните линкове на екипа (30.11.2026) — таблица ekip_linkove.
 * 'sesia' — записване за лична сесия за разбор при RevStream (Рей и екипа му),
 * 'skript' — скриптовете за продажби. Няма ли още таблицата — празен списък.
 */

export type EkipLinkVid = "sesia" | "skript";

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

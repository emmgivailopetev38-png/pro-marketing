import "server-only";
import { cache } from "react";
import { createServiceClient } from "@/lib/supabase/service";
import { EKIP_VIDEO_BUCKET } from "@/lib/team/obuchenie-video";
import { SRESHTI_KLIPOVE, SRESHTI_PAPKA, type SreshtiKlip } from "./otzivi-sreshti";

export interface NalichenKlip extends SreshtiKlip {
  /** има ли лек файл (<id>-leko.mp4) за пращане във Viber */
  leko: boolean;
}

/**
 * Кои клипове ги има в бъкета (едно четене на папката). Клип без <id>.mp4 не се показва.
 * Ако папката не се прочете (бъкетът не отговаря), връща всички: по-добре един
 * неработещ клип, отколкото празна страница.
 */
export const nalichniKlipove = cache(async (): Promise<NalichenKlip[]> => {
  let imena: Set<string> | null = null;
  try {
    const sb = createServiceClient();
    // Със срок: ако бъкетът виси, без да върне грешка, билдът не чака до лимита на Next.
    const spisak = sb.storage.from(EKIP_VIDEO_BUCKET).list(SRESHTI_PAPKA, { limit: 1000 });
    const srok = new Promise<null>((gotovo) => setTimeout(() => gotovo(null), 5000));
    const otg = await Promise.race([spisak, srok]);
    if (otg && !otg.error && otg.data) imena = new Set(otg.data.map((f) => f.name));
  } catch {
    imena = null;
  }
  if (!imena) return SRESHTI_KLIPOVE.map((k) => ({ ...k, leko: true }));
  const ima = imena;
  return SRESHTI_KLIPOVE.filter((k) => ima.has(`${k.id}.mp4`)).map((k) => ({ ...k, leko: ima.has(`${k.id}-leko.mp4`) }));
});

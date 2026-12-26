import "server-only";
import { cache } from "react";
import { createServiceClient } from "@/lib/supabase/service";
import { EKIP_VIDEO_BUCKET } from "@/lib/team/obuchenie-video";
import { SRESHTI_KLIPOVE, SRESHTI_PAPKA, nameriKlip, type SreshtiKlip } from "./otzivi-sreshti";

export interface NalichenKlip extends SreshtiKlip {
  /** има ли лек файл (<id>-leko.mp4) за пращане във Viber */
  leko: boolean;
}

/** Имената на файловете в бъкета (едно четене на папката); null = бъкетът не отговаря. */
const failoveVBaketa = cache(async (): Promise<Set<string> | null> => {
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
  return imena;
});

/**
 * Кои от видимите клипове ги има в бъкета. Клип без <id>.mp4 не се показва.
 * Ако папката не се прочете, връща всички: по-добре един неработещ клип,
 * отколкото празна страница.
 */
export async function nalichniKlipove(): Promise<NalichenKlip[]> {
  return sFailove(SRESHTI_KLIPOVE, await failoveVBaketa());
}

/** Един клип по id, и скрит: старите преки линкове продължават да работят. */
export async function nalichenKlip(id: string): Promise<NalichenKlip | null> {
  const k = nameriKlip(id);
  return k ? (sFailove([k], await failoveVBaketa())[0] ?? null) : null;
}

function sFailove(klipove: SreshtiKlip[], ima: Set<string> | null): NalichenKlip[] {
  if (!ima) return klipove.map((k) => ({ ...k, leko: true }));
  return klipove.filter((k) => ima.has(`${k.id}.mp4`)).map((k) => ({ ...k, leko: ima.has(`${k.id}-leko.mp4`) }));
}

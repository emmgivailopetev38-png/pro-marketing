/**
 * Насрочените постове от Post for Me, само за четене. Страницата зарежда само последните 15,
 * а с тях календарът би показвал празни дни, които не са празни.
 */
import "server-only";

import { unstable_cache } from "next/cache";

import type { Nasrocheni, NasrochenPost } from "./social";

const NA_STRANICA = 100;
const NAI_MNOGO_STRANICI = 3;
/** За трите страници заедно, не за всяка. */
const NAI_DALGO_MS = 6000;
const KESH_SEK = 300;

/** Хвърля при всяка грешка: паднало четене не бива да остане в кеша. */
async function prochetiNasrocheni(): Promise<Nasrocheni> {
  const signal = AbortSignal.timeout(NAI_DALGO_MS);
  const postove: NasrochenPost[] = [];
  for (let s = 0; s < NAI_MNOGO_STRANICI; s++) {
    const r = await fetch(`https://api.postforme.dev/v1/social-posts?status=scheduled&limit=${NA_STRANICA}&offset=${s * NA_STRANICA}`, {
      headers: { Authorization: `Bearer ${process.env.POSTFORME_API_KEY}` },
      cache: "no-store",
      signal,
    });
    if (!r.ok) throw new Error(`Post for Me: ${r.status}`);
    const j = (await r.json()) as { data?: Array<Record<string, unknown>>; meta?: { next?: unknown } };
    for (const p of j.data ?? []) {
      if (p.status !== "scheduled") continue;
      /* от акаунтите се взима само номерът: отговорът може да носи и токени, а те не бива да влязат в кеша */
      const akaunti = Array.isArray(p.social_accounts) ? p.social_accounts : [];
      postove.push({
        scheduled_at: typeof p.scheduled_at === "string" ? p.scheduled_at : null,
        social_accounts: akaunti.map((a) => (typeof a === "string" ? a : String((a as { id?: unknown })?.id ?? ""))).filter(Boolean),
      });
    }
    if (!j.meta?.next) return { postove, vsichki: true };
  }
  return { postove, vsichki: false };
}

/*
 * Страницата е force-dynamic, затова кешът на fetch не работи в нея и се кешира готовият резултат.
 * `petMinuti` влиза в ключа: само с revalidate първото отваряне след дълга пауза би върнало
 * стария списък (Next го обновява чак след това) и минали постове биха стояли като насрочени.
 */
const otKesha = unstable_cache(async (petMinuti: number) => ({ petMinuti, ...(await prochetiNasrocheni()) }), ["admin-social-nasrocheni"], { revalidate: KESH_SEK });

/** null = няма ключ или Post for Me не отговори навреме. */
export async function nasrocheniPostove(): Promise<Nasrocheni | null> {
  if (!process.env.POSTFORME_API_KEY) return null;
  try {
    const { postove, vsichki } = await otKesha(Math.floor(Date.now() / (KESH_SEK * 1000)));
    return { postove, vsichki };
  } catch {
    return null;
  }
}

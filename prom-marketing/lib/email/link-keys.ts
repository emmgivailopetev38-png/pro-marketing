import { timingSafeEqual } from "node:crypto";

/**
 * Ключовете за подписаните линкове в писмата (отписване, съгласие).
 *
 *   EMAIL_LINK_SECRET      подписва новите линкове; отделен е от API токена
 *   EMAIL_LINK_SECRET_OLD  старият, ИЗТЕКЪЛ ключ: само за отписване от вече пратени писма
 *   „старата верига“       INTERNAL_SEND_TOKEN / CRON_SECRET — докато новите ги няма
 *
 * С изтеклия ключ най-лошото е някой да отпише човек от писмата. Затова той не
 * важи за съгласие и с него не се подписва нищо ново.
 */
export function klyuchZaPodpis(staraVeriga: string | null): string | null {
  return process.env.EMAIL_LINK_SECRET || staraVeriga;
}

/** Всички ключове, с които линкът за отписване се приема. */
export function klyuchoveZaOtpisvane(staraVeriga: string | null): string[] {
  const vsichki = [process.env.EMAIL_LINK_SECRET, process.env.EMAIL_LINK_SECRET_OLD, staraVeriga];
  return [...new Set(vsichki.filter((k): k is string => !!k))];
}

/** Сравнение за постоянно време; различната дължина (в байтове) е „не“. */
export function ednakvi(ochakvan: string, daden: string): boolean {
  const a = Buffer.from(ochakvan);
  const b = Buffer.from(daden);
  return a.length > 0 && a.length === b.length && timingSafeEqual(a, b);
}

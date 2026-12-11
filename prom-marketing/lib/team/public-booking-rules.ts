/**
 * Чистите правила на записа от /booking (без Supabase — за тестовете).
 *
 * `?v=` (11.12.2026): писмата водят към /booking?v=<ключа на писмото>, за да
 * се види кое писмо доведе часа. Стойността стига до `bookings.raw_payload.v`.
 */

/** `?v=<ключа на писмото>` (11.12.2026): от полето или от адреса на страницата. Само безопасни знаци, до 64. */
export function vOtZapisa(v: string | null | undefined, sourceUrl: string | null | undefined): string | null {
  let raw = (v ?? "").trim();
  if (!raw) {
    try {
      raw = new URL(sourceUrl ?? "").searchParams.get("v")?.trim() ?? "";
    } catch {
      raw = "";
    }
  }
  return /^[\w.:-]{1,64}$/.test(raw) ? raw : null;
}

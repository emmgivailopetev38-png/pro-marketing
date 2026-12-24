/**
 * Еднократният код за подпис (24.12.2026). В базата стои само HMAC, вързан с договора и с точния
 * текст: код за един договор не важи за друг, нито след смяна на текста. Само на сървъра.
 */
import { createHmac, randomInt } from "node:crypto";

export const KOD_VALIDEN_MIN = 10;
export const KOD_OPITI = 5;

export const novKod = () => String(randomInt(0, 1_000_000)).padStart(6, "0");

/** „123 456“, „123-456“ → „123456“; друго → null. */
export function chistKod(s: unknown): string | null {
  if (typeof s !== "string") return null;
  const k = s.replace(/[\s\u00a0-]/g, "");
  return /^\d{6}$/.test(k) ? k : null;
}

/** Ключът за HMAC. Няма ли го (≥ 32 знака), кодът не се праща. */
export function klyuchZaKod(env: Record<string, string | undefined> = process.env): string | null {
  for (const k of [env.DOGOVOR_KOD_SECRET, env.ADMIN_SESSION_SECRET]) {
    const s = k?.trim();
    if (s && s.length >= 32) return s;
  }
  return null;
}

export function heshNaKod(a: { klyuch: string; dogovorId: string; tekstSha256: string; kod: string }): string {
  return createHmac("sha256", a.klyuch).update(`dogovor-kod:${a.dogovorId}:${a.tekstSha256}:${a.kod}`, "utf8").digest("hex");
}

/** ivan@firma.bg → i***@firma.bg */
export function skritImeil(s: string): string {
  const i = s.lastIndexOf("@");
  return i < 1 ? "***" : `${s[0]}***${s.slice(i)}`;
}

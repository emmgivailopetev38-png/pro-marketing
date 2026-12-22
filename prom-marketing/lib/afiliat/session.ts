import { createHmac, timingSafeEqual } from "node:crypto";

/* Сесията на афилиейта. Същата тайна като /admin (ADMIN_SESSION_SECRET), но друга бисквитка,
   друг префикс в подписа и паролният хеш вътре в него: смяна на паролата изхвърля всички
   стари входове, а токен оттук никога не важи за /admin или /ekip (и обратното). */

export const AFILIAT_COOKIE = "pm_afiliat";
export const AFILIAT_MAX_AGE = 60 * 24 * 60 * 60; // 60 дни
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function podpis(ts: string, id: string, passwordHash: string): string {
  const s = process.env.ADMIN_SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("ADMIN_SESSION_SECRET missing or too short");
  return createHmac("sha256", s).update(`afiliat|v1|${ts}|${id}|${passwordHash}`).digest("hex");
}

export function izdaiToken(id: string, passwordHash: string, now = Date.now()): string {
  if (!UUID_RE.test(id)) throw new Error("invalid afiliat id");
  return `afiliat.${now}.${id.toLowerCase()}.${podpis(String(now), id.toLowerCase(), passwordHash)}`;
}

/** Само формата и срока. Подписът се проверява с `podpisatVazhi` след четенето на профила. */
export function razcheti(token: string | null | undefined, now = Date.now()): { id: string; ts: string; sig: string } | null {
  const p = (token ?? "").split(".");
  if (p.length !== 4 || p[0] !== "afiliat" || !/^\d{13}$/.test(p[1]) || !UUID_RE.test(p[2]) || !/^[0-9a-f]{64}$/.test(p[3])) return null;
  const vazrast = (now - Number(p[1])) / 1000;
  if (vazrast < 0 || vazrast > AFILIAT_MAX_AGE) return null;
  return { id: p[2].toLowerCase(), ts: p[1], sig: p[3] };
}

export function podpisatVazhi(t: { id: string; ts: string; sig: string }, passwordHash: string): boolean {
  try {
    const a = Buffer.from(t.sig, "hex");
    const b = Buffer.from(podpis(t.ts, t.id, passwordHash), "hex");
    return a.length === b.length && timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

import { createHash, randomBytes } from "node:crypto";
import type { TeamMember } from "./types";

/**
 * Личният линк за вход /ekip/v/<токен> (01.12.2026, Ивайло — Росенка: „да не си
 * прави сама вход — да влиза наготово“). Чистите правила, без база.
 *
 * - Токенът е 32 случайни байта (base64url, 43 знака). В базата стои само
 *   sha256 hex от него (login_token_hash) и срокът (login_token_expires_at).
 * - Линкът важи САМО за ролята „napomnyane“: за всяка друга роля — отказ, дори
 *   с верен токен (който има по-широк достъп, влиза с имейл и парола).
 * - Спрян човек, изтекъл или изтрит линк → отказ, без подробности към човека.
 */

export const LICHEN_LINK_ROLE = "napomnyane" as const;
/** Колко дни важи нов линк. */
export const LICHEN_LINK_DNI = 21;

const TOKEN_RE = /^[A-Za-z0-9_-]{43}$/;

/** Нов случаен токен (32 байта → 43 знака base64url). */
export function newLoginToken(): string {
  return randomBytes(32).toString("base64url");
}

/** Само токен с точната форма се търси в базата — останалото е отказ веднага. */
export function isLoginTokenShape(token: unknown): token is string {
  return typeof token === "string" && TOKEN_RE.test(token);
}

/** sha256 hex — по него се търси в базата; самият токен не се пази никъде. */
export function hashLoginToken(token: string): string {
  return createHash("sha256").update(token, "utf8").digest("hex");
}

export function loginTokenExpiry(now: Date = new Date(), dni: number = LICHEN_LINK_DNI): string {
  return new Date(now.getTime() + dni * 86_400_000).toISOString();
}

export type LinkMember = Pick<TeamMember, "id" | "role" | "active"> & { login_token_expires_at?: string | null };

export type LinkReshenie = { ok: true; memberId: string } | { ok: false; prichina: "nyama" | "sprian" | "rolya" | "iztekal" };

/** Може ли човекът, намерен по хеша, да влезе с линка сега. */
export function reshenieZaLink(member: LinkMember | null | undefined, now: Date = new Date()): LinkReshenie {
  if (!member) return { ok: false, prichina: "nyama" };
  if (!member.active) return { ok: false, prichina: "sprian" };
  if (member.role !== LICHEN_LINK_ROLE) return { ok: false, prichina: "rolya" };
  const exp = member.login_token_expires_at ? Date.parse(member.login_token_expires_at) : NaN;
  if (!Number.isFinite(exp) || exp <= now.getTime()) return { ok: false, prichina: "iztekal" };
  return { ok: true, memberId: member.id };
}

/** Може ли на този човек да се издаде личен линк (бутонът в /admin/ekip). */
export function mozheLichenLink(member: Pick<TeamMember, "role"> | null | undefined): boolean {
  return member?.role === LICHEN_LINK_ROLE;
}

/**
 * Имейл за член без имейл (ролята „napomnyane“, добавена само с име и телефон).
 * team_members.email е задължителен и уникален; домейнът `.invalid` е запазен
 * (RFC 2606) — никое писмо не тръгва натам.
 */
export function placeholderEmail(slug: string): string {
  return `${slug}@napomnyane.invalid`;
}

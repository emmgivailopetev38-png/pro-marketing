import "server-only";
import { createServiceClient } from "@/lib/supabase/service";
import {
  hashLoginToken,
  isLoginTokenShape,
  loginTokenExpiry,
  mozheLichenLink,
  newLoginToken,
  type LinkMember,
} from "./lichen-link-rules";

/**
 * Личният линк в базата (виж lichen-link-rules.ts). Тук не се логва нищо —
 * нито токенът, нито хешът.
 */

/** Човекът по токена от линка; грешна форма или няма такъв → null. */
export async function findMemberByLoginToken(token: string): Promise<LinkMember | null> {
  if (!isLoginTokenShape(token)) return null;
  const sb = createServiceClient();
  const { data } = await sb
    .from("team_members")
    .select("id, role, active, login_token_expires_at")
    .eq("login_token_hash", hashLoginToken(token))
    .maybeSingle();
  return (data as LinkMember | null) ?? null;
}

/**
 * Нов линк за човека (старият спира да важи). Само за ролята „napomnyane“.
 * Връща токена ЕДИН път — в базата остава само хешът.
 */
export async function issueLoginToken(memberId: string, now: Date = new Date()): Promise<{ token: string; expiresAt: string } | { error: string }> {
  const sb = createServiceClient();
  const { data: m } = await sb.from("team_members").select("id, role").eq("id", memberId).maybeSingle();
  if (!m) return { error: "Няма такъв човек." };
  if (!mozheLichenLink(m as { role: LinkMember["role"] })) return { error: "Личен линк има само ролята „Напомняния“." };
  const token = newLoginToken();
  const expiresAt = loginTokenExpiry(now);
  const { error } = await sb
    .from("team_members")
    .update({ login_token_hash: hashLoginToken(token), login_token_expires_at: expiresAt, updated_at: now.toISOString() })
    .eq("id", memberId)
    .eq("role", "napomnyane");
  if (error) return { error: error.message };
  return { token, expiresAt };
}

/** „Спри линка“ — хешът и срокът се изтриват; линкът веднага спира. */
export async function stopLoginToken(memberId: string): Promise<{ error: string | null }> {
  const sb = createServiceClient();
  const { error } = await sb
    .from("team_members")
    .update({ login_token_hash: null, login_token_expires_at: null, updated_at: new Date().toISOString() })
    .eq("id", memberId);
  return { error: error?.message ?? null };
}

import type { NextResponse } from "next/server";
import { ADMIN_COOKIE, ADMIN_MAX_AGE, issueMemberSession } from "@/lib/admin/session";

/**
 * Сесията на човек от екипа — ЕДНО място за бисквитката (01.12.2026): входът с
 * имейл + парола (/api/ekip/auth) и личният линк (/ekip/v/<токен>) я правят
 * еднакво, нищо паралелно.
 */
export function setMemberSessionCookie(res: NextResponse, memberId: string): NextResponse {
  res.cookies.set(ADMIN_COOKIE, issueMemberSession(memberId), {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: ADMIN_MAX_AGE,
  });
  return res;
}

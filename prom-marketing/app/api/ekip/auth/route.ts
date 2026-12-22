import { NextResponse } from "next/server";
import { ADMIN_COOKIE } from "@/lib/admin/session";
import { otgovorMnogoOpiti, vhodSpryan, vhodUspeshen } from "@/lib/security/vhod-limit";
import { setMemberSessionCookie } from "@/lib/team/session-cookie";
import { verifyPassword } from "@/lib/team/password";
import { findMemberForLogin, touchLogin } from "@/lib/team/repository";
import { clientIp } from "@/lib/uebinar/capi";

export const dynamic = "force-dynamic";

/**
 * Вход за екипа — POST { email, password }.
 * Същата бисквитка като /admin (`pm_admin`), но токенът носи id-то на човека,
 * така че /admin остава затворен за него, а /ekip знае кой е.
 */
export async function POST(request: Request) {
  let body: { email?: string; password?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const email = String(body?.email ?? "").trim().toLowerCase();
  const password = String(body?.password ?? "");

  const ip = clientIp(request.headers.get("x-forwarded-for"), request.headers.get("x-real-ip")) ?? "bez-ip";
  const akaunt = email.slice(0, 200);
  if (vhodSpryan("ekip", akaunt, ip)) return otgovorMnogoOpiti();

  const member = email && password ? await findMemberForLogin(email) : null;
  const ok = !!member && verifyPassword(password, member.password_hash);
  if (!ok || !member) {
    // Забавяне срещу налучкване — както при /api/admin/auth.
    await new Promise((r) => setTimeout(r, 500));
    return NextResponse.json({ error: "Грешен имейл или парола" }, { status: 401 });
  }

  vhodUspeshen("ekip", akaunt, ip);
  await touchLogin(member.id).catch(() => {});
  return setMemberSessionCookie(NextResponse.json({ ok: true, name: member.full_name, role: member.role }), member.id);
}

// Изход — DELETE
export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(ADMIN_COOKIE, "", {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return res;
}

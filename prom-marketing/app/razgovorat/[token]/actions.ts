"use server";

import { cookies, headers } from "next/headers";
import {
  SHARE_COOKIE,
  SHARE_MAX_AGE,
  codeFingerprint,
  safeEqual,
  unlockCookieValue,
  verifyShareToken,
} from "@/lib/share/link";
import { VHOD_MNOGO, vhodSpryan, vhodUspeshen } from "@/lib/security/vhod-limit";
import { clientIp } from "@/lib/uebinar/capi";

/**
 * Отключва споделен линк с код за достъп.
 *
 * Кодът се сверява с отпечатъка, който самият линк носи — никъде не се
 * пази списък с кодове. Успешният опит оставя бисквитка само за
 * /razgovorat, тъй че тя не е ключ за нищо друго в сайта.
 */
export async function unlockShare(token: string, code: string): Promise<{ ok: boolean; greshka?: string }> {
  const payload = verifyShareToken(token);
  if (!payload?.p || !code.trim()) {
    await new Promise((r) => setTimeout(r, 500));
    return { ok: false };
  }

  const h = await headers();
  const ip = clientIp(h.get("x-forwarded-for"), h.get("x-real-ip")) ?? "bez-ip";
  if (vhodSpryan("razgovorat", token, ip)) return { ok: false, greshka: VHOD_MNOGO };

  if (!safeEqual(codeFingerprint(code), payload.p)) {
    // Лека забавка — брутфорсът по код става безсмислен.
    await new Promise((r) => setTimeout(r, 500));
    return { ok: false };
  }

  vhodUspeshen("razgovorat", token, ip);
  const cookieStore = await cookies();
  cookieStore.set(SHARE_COOKIE, unlockCookieValue(token), {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/razgovorat",
    maxAge: SHARE_MAX_AGE,
  });
  return { ok: true };
}

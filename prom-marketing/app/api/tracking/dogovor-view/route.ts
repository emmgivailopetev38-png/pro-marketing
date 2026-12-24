import { NextResponse } from "next/server";
import { otvori } from "@/lib/dogovori/za-stranicite";
import { eDogovorToken } from "@/lib/dogovori/status-rules";
import { nadLimit } from "@/lib/afiliat/limiti";
import { isOwnOrigin } from "@/lib/security/form-guard";
import { eBot } from "@/lib/site/chastni-patishta";
import { clientIp } from "@/lib/uebinar/capi";

export const dynamic = "force-dynamic";

/**
 * POST /api/tracking/dogovor-view: маякът от /dogovor/<token> (24.12.2026). Без вход по дизайн:
 * единственото, което може, е да премести ИЗПРАТЕН договор в „отворен“. Отговорът е винаги един и
 * същ, за да не издава кои линкове съществуват.
 */
export async function POST(request: Request) {
  const tyalo = (await request.json().catch(() => null)) as { token?: unknown } | null;
  const token = tyalo?.token;
  const ua = request.headers.get("user-agent");
  const ip = clientIp(request.headers.get("x-forwarded-for"), request.headers.get("x-real-ip"));
  if (eDogovorToken(token) && isOwnOrigin(request) && !eBot(ua) && !nadLimit(`dogovor-otvoren:${ip ?? "?"}`, 60, 10 * 60_000)) {
    await otvori(token, { ip, ua }).catch(() => false);
  }
  return NextResponse.json({ ok: true });
}

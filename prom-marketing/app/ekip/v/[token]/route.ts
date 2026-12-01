import { NextResponse } from "next/server";
import { findMemberByLoginToken } from "@/lib/team/lichen-link";
import { reshenieZaLink } from "@/lib/team/lichen-link-rules";
import { touchLogin } from "@/lib/team/repository";
import { setMemberSessionCookie } from "@/lib/team/session-cookie";

export const dynamic = "force-dynamic";

/**
 * /ekip/v/<токен> — личният линк за вход без парола (01.12.2026, Росенка).
 * Верен, неизтекъл линк на активен човек с роля „napomnyane“ → същата сесия като
 * нормалния вход → /ekip/napomnyaniya. Всичко друго → спокойна страница без
 * подробности. Токенът не се логва; търси се по sha256. Без кеш, без индекс,
 * без Referer към следващата страница.
 */
const HEADERS: Record<string, string> = {
  "Cache-Control": "no-store, max-age=0",
  "Referrer-Policy": "no-referrer",
  "X-Robots-Tag": "noindex, nofollow",
};

function withHeaders<T extends NextResponse>(res: T): T {
  for (const [k, v] of Object.entries(HEADERS)) res.headers.set(k, v);
  return res;
}

const NEAKTIVEN_HTML = `<!doctype html>
<html lang="bg"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow"><meta name="referrer" content="no-referrer"><title>Линкът не е активен</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0b0f17;color:#e8edf5;font:18px/1.5 system-ui,-apple-system,sans-serif;padding:16px}
main{max-width:420px;text-align:center;border:1px solid rgba(255,255,255,.12);border-radius:16px;padding:28px 22px;background:rgba(255,255,255,.03)}
h1{font-size:22px;margin:0 0 8px}p{margin:0;color:#aab4c3}</style></head>
<body><main><h1>Линкът не е активен.</h1><p>Пиши на Ивайло.</p></main></body></html>`;

export async function GET(request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const member = await findMemberByLoginToken(token).catch(() => null);
  const r = reshenieZaLink(member);
  if (!r.ok) {
    return withHeaders(new NextResponse(NEAKTIVEN_HTML, { status: 404, headers: { "Content-Type": "text/html; charset=utf-8" } }));
  }
  await touchLogin(r.memberId).catch(() => {});
  // 303 → следващата заявка е GET към чист адрес (токенът не остава в адресната лента).
  const res = NextResponse.redirect(new URL("/ekip/napomnyaniya", request.url), 303);
  return withHeaders(setMemberSessionCookie(res, r.memberId));
}

import { after, NextResponse, type NextRequest } from "next/server";
import { CEL_PREZENTACIA, ePrezentacia, linkPoKod } from "@/lib/afiliat/baza";
import { celPoPat } from "@/lib/afiliat/celi";
import { CEL_POKANA, ePokana } from "@/lib/afiliat/ekip-rules";
import { REF_COOKIE, REF_MAX_AGE } from "@/lib/afiliat/zakachi";
import { eRobot } from "@/lib/afiliat/rules";
import { createServiceClient } from "@/lib/supabase/service";

export const dynamic = "force-dynamic";

/** Линкът на афилиейта: promarketing.pw/r/<код> → страницата, с бисквитка за 90 дни.
    Поканата за екипа води към регистрацията и е без бисквитка: поканеният не е клиент. */
export async function GET(request: NextRequest, { params }: { params: Promise<{ kod: string }> }) {
  const { kod } = await params;
  const n = await linkPoKod(kod.toLowerCase()).catch(() => null);
  const kam = (path: string) => {
    const r = NextResponse.redirect(new URL(path, request.nextUrl.origin), 302);
    r.headers.set("X-Robots-Tag", "noindex, nofollow");
    r.headers.set("Cache-Control", "no-store");
    return r;
  };
  if (!n) return kam("/");

  // Само страница от списъка: стар или сменен път води към началната, никога навън.
  // Старите линкове към календара отиват в презентацията.
  const pokana = ePokana(n.link.cel);
  const res = kam(pokana ? `${CEL_POKANA}?ot=${n.link.kod}` : ePrezentacia(n.link.cel) ? CEL_PREZENTACIA : (celPoPat(n.link.cel)?.path ?? "/"));
  if (eRobot(request.headers.get("user-agent"))) return res;
  if (!pokana) res.cookies.set(REF_COOKIE, n.link.kod, { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: REF_MAX_AGE });
  after(async () => {
    const { error } = await createServiceClient().rpc("afiliat_klik", { p_link: n.link.id });
    if (error) console.error("[afiliat] кликът:", error.message);
  });
  return res;
}

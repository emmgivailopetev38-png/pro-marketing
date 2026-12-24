import { NextResponse } from "next/server";
import { nadLimit } from "@/lib/afiliat/limiti";
import { logGreshka } from "@/lib/dogovori/sreda";
import { eDogovorToken } from "@/lib/dogovori/status-rules";
import { kanonichenZaKlienta } from "@/lib/dogovori/za-stranicite";
import { clientIp } from "@/lib/uebinar/capi";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const HEDARI = { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow" };
const greshka = (t: string, status: number) => new NextResponse(t, { status, headers: HEDARI });

/** GET /dogovor/<token>/tekst: точно байтовете, върху които е изчислен отпечатъкът SHA-256 от удостоверителния лист. */
export async function GET(request: Request, ctx: { params: Promise<{ token: string }> }) {
  const { token } = await ctx.params;
  if (!eDogovorToken(token)) return greshka("Няма такъв договор.", 404);
  if (nadLimit(`dogovor-tekst:${clientIp(request.headers.get("x-forwarded-for"), request.headers.get("x-real-ip")) ?? "?"}`, 30, 10 * 60_000)) return greshka("Твърде много опити. Опитайте отново след 10 минути.", 429);
  try {
    const r = await kanonichenZaKlienta(token);
    if (!r) return greshka("Няма такъв договор.", 404);
    return new NextResponse(r.tekst, { headers: { ...HEDARI, "Content-Disposition": `attachment; filename="Dogovor-${r.nomer.replace("Д", "D")}.txt"` } });
  } catch (e) {
    logGreshka("текст на клиента", null, e);
    return greshka("Текстът не можа да се отвори. Опитайте отново след минута.", 503);
  }
}

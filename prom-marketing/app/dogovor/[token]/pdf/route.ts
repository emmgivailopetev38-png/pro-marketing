import { NextResponse } from "next/server";
import { nadLimit } from "@/lib/afiliat/limiti";
import { dogovorPoToken, dogovorZaKlienta, pdfIme, pdfZaDogovor } from "@/lib/dogovori/za-stranicite";
import { logGreshka } from "@/lib/dogovori/sreda";
import { eDogovorToken } from "@/lib/dogovori/status-rules";
import { clientIp } from "@/lib/uebinar/capi";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 60;

const tekst = (t: string, status: number) => new NextResponse(t, { status, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "private, no-store" } });

/** GET /dogovor/<token>/pdf: само докато клиентът вижда и текста (не при изтекъл, отказан или заменен). */
export async function GET(request: Request, ctx: { params: Promise<{ token: string }> }) {
  const { token } = await ctx.params;
  if (!eDogovorToken(token)) return tekst("Няма такъв договор.", 404);
  if (nadLimit(`dogovor-pdf:${clientIp(request.headers.get("x-forwarded-for"), request.headers.get("x-real-ip")) ?? "?"}`, 30, 10 * 60_000)) return tekst("Твърде много опити. Опитайте отново след 10 минути.", 429);
  try {
    if (!(await dogovorZaKlienta(token))?.tekst) return tekst("Няма такъв договор.", 404);
    const d = await dogovorPoToken(token);
    const pdf = d && (await pdfZaDogovor(d));
    if (!d || !pdf) return tekst("Няма такъв договор.", 404);
    return new NextResponse(new Uint8Array(pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="${pdfIme(d)}"`,
        "Cache-Control": "private, no-store",
        "X-Robots-Tag": "noindex, nofollow",
      },
    });
  } catch (e) {
    logGreshka("PDF на клиента", null, e);
    return tekst("PDF-ът не можа да се отвори. Опитайте отново след минута.", 503);
  }
}

import { NextResponse } from "next/server";
import { pravoDogovori } from "@/lib/dogovori/dostap";
import { OBRAZCI } from "@/lib/dogovori/obrazci";
import { logGreshka } from "@/lib/dogovori/sreda";
import type { DogovorVid } from "@/lib/dogovori/tipove";
import { pdfBlanka } from "@/lib/dogovori/za-stranicite";
import { getTeamActor } from "@/lib/team/session";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 60;

const tekst = (t: string, status: number) => new NextResponse(t, { status, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "private, no-store" } });

/** GET /ekip/dogovori/obrazec/<вид>/pdf: празната бланка с точки за попълване на ръка. */
export async function GET(_request: Request, ctx: { params: Promise<{ vid: string }> }) {
  try {
    const actor = await getTeamActor();
    if (!actor) return tekst("Влез отново в профила си.", 401);
    if (pravoDogovori(actor)) return tekst("Нямаш достъп до „Договори“.", 403);
    const { vid } = await ctx.params;
    if (!Object.hasOwn(OBRAZCI, vid)) return tekst("Няма такъв образец.", 404);
    const pdf = await pdfBlanka(vid as DogovorVid);
    return new NextResponse(new Uint8Array(pdf), {
      headers: { "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="Blanka-${vid}.pdf"`, "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow" },
    });
  } catch (e) {
    logGreshka("бланка", null, e);
    return tekst("PDF-ът не стана. Опитай пак след минута.", 503);
  }
}

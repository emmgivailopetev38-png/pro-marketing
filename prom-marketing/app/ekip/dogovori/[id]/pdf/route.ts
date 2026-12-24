import { NextResponse } from "next/server";
import { logGreshka } from "@/lib/dogovori/sreda";
import { dogovorZaEkipa, pdfIme, pdfZaDogovor } from "@/lib/dogovori/za-stranicite";
import { getTeamActor } from "@/lib/team/session";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 60;

const tekst = (t: string, status: number) => new NextResponse(t, { status, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "private, no-store" } });

/** GET /ekip/dogovori/<id>/pdf: черновата с воден знак, изпратения текст или подписания файл. */
export async function GET(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const actor = await getTeamActor();
    if (!actor) return tekst("Влез отново в профила си.", 401);
    const r = await dogovorZaEkipa(actor, (await ctx.params).id);
    if (!r.ok) return tekst(r.greshka, 404);
    const pdf = await pdfZaDogovor(r.d, actor);
    if (!pdf) return tekst("За този договор няма PDF.", 404);
    return new NextResponse(new Uint8Array(pdf), {
      headers: { "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="${pdfIme(r.d)}"`, "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow" },
    });
  } catch (e) {
    logGreshka("PDF в екипа", null, e);
    return tekst("PDF-ът не стана. Опитай пак след минута.", 503);
  }
}

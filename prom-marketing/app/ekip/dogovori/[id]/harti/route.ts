import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { logGreshka, ne } from "@/lib/dogovori/sreda";
import { SKAN_MAX, dogovorZaEkipa, otbelezhiHarti, skanZaEkipa } from "@/lib/dogovori/za-stranicite";
import { isOwnOrigin } from "@/lib/security/form-guard";
import { getTeamActor } from "@/lib/team/session";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 60;

const otg = (r: unknown, status = 200) => NextResponse.json(r, { status, headers: { "Cache-Control": "private, no-store" } });
const niz = (f: FormData, k: string) => {
  const v = f.get(k);
  return typeof v === "string" ? v.slice(0, 1000) : "";
};

/** POST: „Подписан на хартия“ със скана. Маршрут, а не server action, защото файлът е над 1 MB. */
export async function POST(request: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!isOwnOrigin(request)) return otg(ne("Презареди страницата и опитай пак."), 403);
  try {
    const actor = await getTeamActor();
    if (!actor) return otg(ne("Сесията ти изтече. Влез отново в профила си."), 401);
    if (Number(request.headers.get("content-length") ?? 0) > SKAN_MAX + 64 * 1024) return otg(ne("Файлът е над 4 MB. Качи по-малък."), 413);
    const { id } = await ctx.params;
    const f = await request.formData();
    const skan = f.get("skan");
    const zv = niz(f, "zapochni_vednaga");
    const r = await otbelezhiHarti(
      actor,
      id,
      { data: niz(f, "data"), belezhka: niz(f, "belezhka"), podpisal_klient: niz(f, "podpisal_klient"), podpisal_nie: niz(f, "podpisal_nie"), zapochni_vednaga: zv === "da" ? true : zv === "ne" ? false : undefined },
      skan instanceof File && skan.size <= SKAN_MAX ? Buffer.from(await skan.arrayBuffer()) : null,
    );
    if (r.ok) revalidatePath("/ekip/dogovori", "layout");
    return otg(r, r.ok ? 200 : 400);
  } catch (e) {
    logGreshka("хартия", null, e);
    return otg(ne("Не стана. Опитай пак след минута."), 500);
  }
}

/** GET: каченият скан, за хората, които виждат договора. */
export async function GET(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const actor = await getTeamActor();
    if (!actor) return otg(ne("Влез отново в профила си."), 401);
    const r = await dogovorZaEkipa(actor, (await ctx.params).id);
    if (!r.ok) return otg(r, 404);
    const f = await skanZaEkipa(r.d);
    if (!f) return otg(ne("Няма качен скан."), 404);
    return new NextResponse(new Uint8Array(f.buf), {
      headers: { "Content-Type": f.mime, "Content-Disposition": `inline; filename="${f.ime}"`, "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow", "X-Content-Type-Options": "nosniff" },
    });
  } catch (e) {
    logGreshka("скан", null, e);
    return otg(ne("Сканът не се отвори. Опитай пак."), 503);
  }
}

import { NextResponse } from "next/server";
import { ekipVideoUrl } from "@/lib/team/obuchenie-video";
import { imeZaSvalyane, mediaFail } from "@/lib/site/otzivi-sreshti";

export const dynamic = "force-dynamic";

/**
 * GET /otzivi/sreshti/media/<id>.mp4 · /<id>-leko.mp4 · ?svali=1 (сваляне с човешко име).
 *
 * Стабилният адрес на видеата „Отзиви от срещите“. Бъкетът ekip-video остава частен:
 * минават само файловете на клиповете от otzivi-sreshti.json (бял списък), всичко
 * друго е 404, без да се пита бъкетът. Липсва файлът → 404. Иначе пренасочване към
 * подписан линк (4 ч), което може да се пази в кеша до 50 минути.
 */
export async function GET(request: Request, { params }: { params: Promise<{ fail: string }> }) {
  const { fail } = await params;
  const f = mediaFail(fail);
  if (!f) return new NextResponse("Not found", { status: 404 });
  const svali = new URL(request.url).searchParams.has("svali");
  const url = await ekipVideoUrl(f.path, svali ? imeZaSvalyane(f.klip) : undefined);
  if (!url) return new NextResponse("Not found", { status: 404 });
  const res = NextResponse.redirect(url, 302);
  res.headers.set("Cache-Control", "public, max-age=600, s-maxage=3000");
  return res;
}

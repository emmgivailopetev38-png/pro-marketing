import { NextResponse } from "next/server";
import { getTeamActor } from "@/lib/team/session";
import { OFERTA_3900_HTML } from "@/lib/team/dokumenti/oferta-3900";
import { B2B_PROCES_HTML } from "@/lib/team/dokumenti/b2b-proces";
import { FOLLOW_UP_KARTA_HTML } from "@/lib/team/dokumenti/follow-up-karta";

export const dynamic = "force-dynamic";

/**
 * Вътрешните документи на екипа (цялата оферта и т.н.) — само след вход в
 * /ekip. Не стоят в public/, за да не се отварят от случаен линк.
 */
const DOCS: Record<string, string> = {
  "oferta-3900": OFERTA_3900_HTML,
  // Процесът за фирми (02.12.2026) — без цени и без линкове към записите.
  "b2b-proces": B2B_PROCES_HTML,
  // Follow-up картата (05.12.2026): правилата, графикът и „той казва → пращаш“. Без цени.
  "follow-up": FOLLOW_UP_KARTA_HTML,
};

export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const actor = await getTeamActor();
  if (!actor) return NextResponse.redirect(new URL("/ekip/login", request.url));
  // Офертата е с цени — ролята „напомняне“ (само звъни преди уебинара) не я отваря.
  if (actor.kind === "member" && actor.member.role === "napomnyane") return new NextResponse("Няма такъв документ.", { status: 404 });
  const { slug } = await params;
  const html = DOCS[slug];
  if (!html) return new NextResponse("Няма такъв документ.", { status: 404 });
  return new NextResponse(html, {
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "private, no-store",
      "x-robots-tag": "noindex, nofollow",
    },
  });
}

import { NextResponse } from "next/server";
import { broiNeprocheteni } from "@/lib/puls/baza";
import { spisakPuls } from "@/lib/puls/chetene";
import { greshka, samoSobstvenik } from "@/lib/puls/dostap";
import { PULS_TEMI, type PulsTema } from "@/lib/puls/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /api/puls/lenta?tema=&predi=&limit= — лентата, най-новите първи. */
export async function GET(request: Request) {
  const spri = await samoSobstvenik();
  if (spri) return spri;
  const q = new URL(request.url).searchParams;
  const tema = q.get("tema") || null;
  if (tema && !(PULS_TEMI as readonly string[]).includes(tema)) return greshka("Непозната тема");
  const predi = q.get("predi") || null;
  if (predi && Number.isNaN(Date.parse(predi))) return greshka("Невалидна дата");
  const limit = q.get("limit") ? Number(q.get("limit")) : undefined;
  if (limit !== undefined && !Number.isFinite(limit)) return greshka("Невалиден limit");
  const [sabitia, neprocheteni] = await Promise.all([
    spisakPuls({ tema: tema as PulsTema | null, predi, limit }),
    broiNeprocheteni(),
  ]);
  return NextResponse.json({ sabitia, neprocheteni });
}

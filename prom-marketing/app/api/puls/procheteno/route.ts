import { NextResponse } from "next/server";
import { z } from "zod";
import { broiNeprocheteni } from "@/lib/puls/baza";
import { greshka, samoSobstvenik } from "@/lib/puls/dostap";
import { createServiceClient } from "@/lib/supabase/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const vhod = z.object({ id: z.string().uuid().optional() });

/** POST /api/puls/procheteno — { id } за едно събитие, празно тяло за всички. */
export async function POST(request: Request) {
  const spri = await samoSobstvenik();
  if (spri) return spri;
  const tekst = await request.text();
  let raw: unknown = {};
  try {
    if (tekst.trim()) raw = JSON.parse(tekst);
  } catch {
    return greshka("Невалидни данни");
  }
  const p = vhod.safeParse(raw);
  // Счупено id не бива да се чете като „всички“.
  if (!p.success) return greshka("Невалидни данни");
  let q = createServiceClient().from("puls_sabitia").update({ procheteno_at: new Date().toISOString() }).is("procheteno_at", null);
  if (p.data.id) q = q.eq("id", p.data.id);
  const { error } = await q;
  if (error) {
    console.error("[puls] прочетено:", error.message);
    return greshka("Не се записа", 500);
  }
  return NextResponse.json({ ok: true, neprocheteni: await broiNeprocheteni() });
}

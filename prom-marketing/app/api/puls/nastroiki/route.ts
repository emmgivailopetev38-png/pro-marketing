import { NextResponse } from "next/server";
import { z } from "zod";
import { chistiNastroiki } from "@/lib/puls/baza";
import { pulsNastroiki, pulsUstroistva } from "@/lib/puls/chetene";
import { greshka, samoSobstvenik } from "@/lib/puls/dostap";
import { createServiceClient } from "@/lib/supabase/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const chas = z.number().int().min(0).max(23);
const vhod = z.object({ temi: z.record(z.string(), z.boolean()), tih_ot: chas, tih_do: chas });

export async function GET() {
  const spri = await samoSobstvenik();
  if (spri) return spri;
  const [nastroiki, ustroistva] = await Promise.all([pulsNastroiki(), pulsUstroistva()]);
  return NextResponse.json({ nastroiki, ustroistva });
}

export async function POST(request: Request) {
  const spri = await samoSobstvenik();
  if (spri) return spri;
  const p = vhod.safeParse(await request.json().catch(() => null));
  if (!p.success) return greshka("Невалидни настройки");
  const { error } = await createServiceClient()
    .from("puls_nastroiki")
    .upsert({ id: 1, ...chistiNastroiki(p.data), updated_at: new Date().toISOString() }, { onConflict: "id" });
  if (error) {
    console.error("[puls] настройките не се записаха:", error.message);
    return greshka("Не се записа", 500);
  }
  return NextResponse.json({ ok: true });
}

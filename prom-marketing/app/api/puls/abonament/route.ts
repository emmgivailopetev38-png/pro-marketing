import { NextResponse } from "next/server";
import { z } from "zod";
import { greshka, samoSobstvenik } from "@/lib/puls/dostap";
import { pulsUstroistvoOt } from "@/lib/puls/types";
import { createServiceClient } from "@/lib/supabase/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const nov = z.object({
  endpoint: z.string().url().max(2000).refine((u) => u.startsWith("https://")),
  keys: z.object({ p256dh: z.string().min(1).max(300), auth: z.string().min(1).max(100) }),
  ustroistvo: z.string().trim().max(120).nullish(),
});

const mahni = z
  .object({ endpoint: z.string().min(1).max(2000).optional(), id: z.string().uuid().optional() })
  .refine((x) => x.endpoint || x.id);

/** POST — включва известията на това устройство (същият endpoint се обновява). */
export async function POST(request: Request) {
  const spri = await samoSobstvenik();
  if (spri) return spri;
  const p = nov.safeParse(await request.json().catch(() => null));
  if (!p.success) return greshka("Невалиден абонамент");
  const { endpoint, keys, ustroistvo } = p.data;
  const { error } = await createServiceClient()
    .from("puls_abonamenti")
    .upsert(
      {
        endpoint,
        p256dh: keys.p256dh,
        auth: keys.auth,
        ustroistvo: ustroistvo || pulsUstroistvoOt(request.headers.get("user-agent")),
        greshki: 0,
      },
      { onConflict: "endpoint" }
    );
  if (error) {
    console.error("[puls] абонаментът не се записа, код:", error.code);
    return greshka("Не се записа", 500);
  }
  return NextResponse.json({ ok: true });
}

/** DELETE — изключва устройство по endpoint (това) или по id (от списъка). */
export async function DELETE(request: Request) {
  const spri = await samoSobstvenik();
  if (spri) return spri;
  const p = mahni.safeParse(await request.json().catch(() => null));
  if (!p.success) return greshka("Кажи кое устройство");
  const q = createServiceClient().from("puls_abonamenti").delete();
  const { error } = await (p.data.id ? q.eq("id", p.data.id) : q.eq("endpoint", p.data.endpoint!));
  if (error) {
    console.error("[puls] абонаментът не се махна, код:", error.code);
    return greshka("Не се махна", 500);
  }
  return NextResponse.json({ ok: true });
}

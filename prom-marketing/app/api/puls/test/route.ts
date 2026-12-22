import { NextResponse } from "next/server";
import { broiNeprocheteni } from "@/lib/puls/baza";
import { samoSobstvenik } from "@/lib/puls/dostap";
import { pratiPush } from "@/lib/puls/push";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** POST /api/puls/test — пробно известие до всички устройства, без запис в лентата. */
export async function POST() {
  const spri = await samoSobstvenik();
  if (spri) return spri;
  const prateni = await pratiPush(
    {
      id: "proba",
      tema: "sistema",
      zaglavie: "✅ Известията работят",
      tekst: "Така ще изглежда всяко събитие от бизнеса.",
      otvori: "/puls",
      neprocheteni: await broiNeprocheteni(),
    },
    { vazhnost: "vazhno" }
  );
  return NextResponse.json({ ok: true, prateni });
}

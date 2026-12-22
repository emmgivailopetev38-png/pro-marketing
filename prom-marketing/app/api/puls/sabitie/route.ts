import { NextResponse } from "next/server";
import { checkHermesAuth } from "@/lib/crm/auth";
import { greshka } from "@/lib/puls/dostap";
import { validiraiSabitie } from "@/lib/puls/rules";
import { zapishiPuls } from "@/lib/puls/zapis";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** POST /api/puls/sabitie — задачите и Хермес записват събитие (Bearer токенът на CRM API-то). */
export async function POST(request: Request) {
  if (!checkHermesAuth(request)) return greshka("Forbidden", 403);
  const v = validiraiSabitie(await request.json().catch(() => null));
  if (!v.ok) return greshka(v.greshka);
  const r = await zapishiPuls({ ...v.s, izvor: v.s.izvor ?? "hermes" });
  if (!r.id && !r.dublirano) return greshka("Не се записа", 500);
  return NextResponse.json({ ok: true, ...r });
}

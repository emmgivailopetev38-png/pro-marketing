import { NextRequest, NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/service";
import { isoToSofiaLocal, sofiaLocalToIso } from "@/lib/team/time";

/**
 * Живите записвания от /razgovor за суфльора на уебинара (пултът на сцената).
 * Суфльорът върви от file:// (origin null), затова CORS е отворен; пази го
 * постоянният ключ по-долу (същият е записан в суфльора). Връща само малко
 * име и час — нищо лично повече не излиза оттук.
 */
export const dynamic = "force-dynamic";

const KLYUCH = "sufler-uebinar-k7m3x9";

const CORS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Cache-Control": "no-store",
};

export function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS });
}

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams;
  if (q.get("key") !== KLYUCH) {
    return NextResponse.json({ ok: false }, { status: 401, headers: CORS });
  }
  // Откога се броят: ?ot=2026-12-03T18:50 (софийско време) · без него — от 00:00 днес.
  const otParam = (q.get("ot") ?? "").trim();
  const ot =
    (otParam ? sofiaLocalToIso(otParam) : null) ??
    sofiaLocalToIso(`${isoToSofiaLocal(new Date()).slice(0, 10)}T00:00`);
  if (!ot) return NextResponse.json({ ok: false }, { status: 400, headers: CORS });
  try {
    const { data, count, error } = await createServiceClient()
      .from("bookings")
      .select("attendee_name, scheduled_at, created_at", { count: "exact" })
      .gte("created_at", ot)
      // Бележките не са колона — пише ги upsertBooking в raw_payload JSON-а.
      .ilike("raw_payload->>notes", "%Записа се сам от /razgovor%")
      .not("status", "in", "(cancelled,rejected)")
      .order("created_at", { ascending: false })
      .limit(12);
    if (error) throw error;
    const posledni = (data ?? []).map((b) => ({
      ime: (b.attendee_name ?? "").trim().split(/\s+/)[0] || "Някой",
      chas: isoToSofiaLocal(b.scheduled_at).slice(11, 16),
      koga: b.created_at,
    }));
    return NextResponse.json({ ok: true, broi: count ?? posledni.length, posledni }, { headers: CORS });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500, headers: CORS });
  }
}

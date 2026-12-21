import { NextResponse } from "next/server";
import { checkHermesAuth } from "@/lib/crm/auth";
import { createServiceClient } from "@/lib/supabase/service";
import { findContactByEmailOrPhone } from "@/lib/team/cancelled";

export const dynamic = "force-dynamic";

/**
 * /api/crm/razgovor-analiz — разборите на разговорите за /ekip/razgovori (30.11.2026).
 * Вика го планираната задача на Claude, която прави разборите от преписите.
 * Автентикация: както /api/crm/activity — `Authorization: Bearer <HERMES_API_TOKEN | INTERNAL_SEND_TOKEN>`.
 *
 * GET  ?status=pending (по подразбиране) → чакащите разбори със срещата (запис, име, час).
 * POST {booking_id, obobshtenie, dobre[], za_podobrenie[], ocenki{}, citati[], sledvashta_stapka, model, status?}
 *      → upsert по booking_id; status по подразбиране „done“ („failed“ при неуспех).
 */

const isUuid = (s: unknown): s is string => typeof s === "string" && /^[0-9a-f-]{36}$/i.test(s.trim());
const strList = (v: unknown, max = 12): string[] | null =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && !!x.trim()).map((x) => x.trim().slice(0, 2000)).slice(0, max) : null;
const text = (v: unknown, max = 8000): string | null => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null);

export async function GET(request: Request) {
  if (!checkHermesAuth(request)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const status = new URL(request.url).searchParams.get("status") || "pending";
  const sb = createServiceClient();
  const { data, error } = await sb
    .from("razgovor_analizi")
    .select("id, booking_id, contact_id, team_member_id, status, requested_by, created_at, updated_at")
    .eq("status", status)
    .order("created_at", { ascending: true })
    .limit(100);
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  const ids = (data ?? []).map((r) => r.booking_id as string);
  const { data: bookings } = ids.length
    ? await sb.from("bookings").select("id, attendee_name, attendee_email, attendee_phone, scheduled_at, recording_url, meeting_url").in("id", ids)
    : { data: [] as Array<Record<string, unknown>> };
  const byId = new Map((bookings ?? []).map((b) => [String(b.id), b]));
  return NextResponse.json({
    ok: true,
    count: data?.length ?? 0,
    items: (data ?? []).map((r) => ({ ...r, booking: byId.get(String(r.booking_id)) ?? null })),
  });
}

export async function POST(request: Request) {
  if (!checkHermesAuth(request)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const raw = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!raw || !isUuid(raw.booking_id)) return NextResponse.json({ error: "booking_id (uuid) е задължителен." }, { status: 400 });
  const bookingId = raw.booking_id.trim();
  const status = raw.status === "failed" || raw.status === "pending" ? raw.status : "done";

  const sb = createServiceClient();
  const { data: b } = await sb.from("bookings").select("id, attendee_email, attendee_phone").eq("id", bookingId).maybeSingle();
  if (!b) return NextResponse.json({ error: "Няма такава среща (booking_id)." }, { status: 404 });

  // Картонът и водещият — подадени или намерени по срещата.
  let contactId = isUuid(raw.contact_id) ? raw.contact_id.trim() : null;
  let teamMemberId = isUuid(raw.team_member_id) ? raw.team_member_id.trim() : null;
  if (!contactId || !teamMemberId) {
    const c = await findContactByEmailOrPhone(b.attendee_email, b.attendee_phone).catch(() => null);
    if (c && !contactId) contactId = c.id;
    if (c && !teamMemberId) {
      const { data: o } = await sb.from("contacts").select("owner_id").eq("id", c.id).maybeSingle();
      teamMemberId = (o?.owner_id as string | null) ?? null;
    }
  }

  let ocenki: Record<string, number> | null = null;
  if (raw.ocenki && typeof raw.ocenki === "object" && !Array.isArray(raw.ocenki)) {
    ocenki = {};
    for (const [k, v] of Object.entries(raw.ocenki as Record<string, unknown>)) {
      const n = Number(v);
      if (Number.isFinite(n)) ocenki[k.slice(0, 40)] = Math.max(0, Math.min(10, n));
    }
  }

  const row: Record<string, unknown> = {
    booking_id: bookingId,
    contact_id: contactId,
    team_member_id: teamMemberId,
    status,
    updated_at: new Date().toISOString(),
  };
  const opt: Array<[string, unknown]> = [
    ["obobshtenie", text(raw.obobshtenie)],
    ["dobre", strList(raw.dobre)],
    ["za_podobrenie", strList(raw.za_podobrenie)],
    ["ocenki", ocenki],
    ["citati", strList(raw.citati, 8)],
    ["sledvashta_stapka", text(raw.sledvashta_stapka, 1000)],
    ["model", text(raw.model, 100)],
    ["requested_by", text(raw.requested_by, 100)],
  ];
  for (const [k, v] of opt) if (v !== null) row[k] = v;

  const { data, error } = await sb.from("razgovor_analizi").upsert(row, { onConflict: "booking_id" }).select("id, booking_id, status").maybeSingle();
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, id: data?.id ?? null, booking_id: bookingId, status: data?.status ?? status });
}

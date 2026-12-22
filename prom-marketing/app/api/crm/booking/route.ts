import { NextResponse } from "next/server";
import { z } from "zod";
import { checkHermesAuth } from "@/lib/crm/auth";
import { upsertBooking, updateBooking } from "@/lib/crm/repository";
import { clampLimit, parseOffset, parseCsv, listBookings } from "@/lib/crm/list-read";
import { createServiceClient } from "@/lib/supabase/service";
import { handleCancelledBooking } from "@/lib/team/cancelled";
import { sreshtaPremestena, sreshtaZapisana } from "@/lib/puls/sreshti";
import { zapishiPuls } from "@/lib/puls/zapis";
import { handleNoShowBooking } from "@/lib/team/noshow";

export const dynamic = "force-dynamic";

/** `no_show` = човекът не се е явил (проверката по Fathom/календара или Ивайло) — екипът звъни и записва нов час. */
const BOOKING_STATUSES = ["accepted", "pending", "cancelled", "rejected", "completed", "no_show"] as const;

/**
 * GET /api/crm/booking — срещите.
 *   ?when=upcoming|today|past · ?status=accepted,cancelled · ?q= · ?from= &to=
 *
 * Дотук Hermes нямаше как да види нито една среща: таблицата се пълнеше само
 * от Cal.com webhook-а и се четеше само от админ таблото.
 */
export async function GET(request: Request) {
  if (!checkHermesAuth(request)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const p = new URL(request.url).searchParams;

  const status = parseCsv(p.get("status"), BOOKING_STATUSES);
  if (status?.length === 0) {
    return NextResponse.json({ error: "Invalid status filter" }, { status: 400 });
  }
  const whenRaw = p.get("when");
  if (whenRaw && !["upcoming", "today", "past"].includes(whenRaw)) {
    return NextResponse.json({ error: "when must be upcoming, today or past" }, { status: 400 });
  }

  const limit = clampLimit(p.get("limit"));
  const offset = parseOffset(p.get("offset"));
  const r = await listBookings({
    status: status ?? undefined,
    when: (whenRaw as "upcoming" | "today" | "past" | null) ?? undefined,
    q: p.get("q") ?? undefined,
    from: p.get("from") ?? undefined,
    to: p.get("to") ?? undefined,
    limit,
    offset,
  });
  if (r.error) return NextResponse.json({ ok: false, error: r.error }, { status: 500 });
  return NextResponse.json({ ok: true, total: r.total, count: r.items.length, limit, offset, items: r.items });
}

const bookingInput = z.object({
  cal_booking_id: z.string().trim().min(1).optional(),
  attendee_name: z.string().trim().min(1),
  attendee_email: z.string().email(),
  attendee_phone: z.string().trim().optional(),
  scheduled_at: z.string().min(4),
  duration_minutes: z.coerce.number().int().positive().max(24 * 60).optional(),
  status: z.enum(BOOKING_STATUSES).optional(),
  business: z.string().trim().optional(),
  automation_goal: z.string().trim().optional(),
  timeline: z.string().trim().optional(),
  meeting_url: z.string().trim().optional(),
  services_interested: z.unknown().optional(),
  notes: z.string().optional(),
  /** „ivailo“ = в календара на Ивайло (Cal.com consultation) — 50/50, клоузърът не я получава */
  vodi: z.enum(["ivailo"]).optional(),
});

/**
 * POST /api/crm/booking — записва среща, уговорена по телефона или на място.
 * Идемпотентно: същият час + същият имейл не прави втори запис.
 * Не изпраща покана и не създава Meet линк — само описва уговореното.
 */
export async function POST(request: Request) {
  if (!checkHermesAuth(request)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const raw = await request.json().catch(() => null);
  const parsed = bookingInput.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payload", issues: parsed.error.issues }, { status: 400 });
  }
  const result = await upsertBooking(parsed.data);
  if (result.error) {
    return NextResponse.json({ ok: false, error: result.error }, { status: 400 });
  }
  // Само новите бъдещи срещи: синхронът на календара вписва и минали, и вече известени.
  const b = parsed.data;
  const at = Date.parse(b.scheduled_at);
  if (result.created && at > Date.now() && !["cancelled", "rejected"].includes(b.status ?? "")) {
    await zapishiPuls(
      sreshtaZapisana({
        ime: b.attendee_name,
        email: b.attendee_email,
        phone: b.attendee_phone,
        iso: new Date(at).toISOString(),
        biznes: b.business,
        otkade: "Влезе от календара",
      })
    );
  }
  return NextResponse.json({ ok: true, id: result.id, created: result.created });
}

const bookingPatch = z.object({
  id: z.string().uuid(),
  scheduled_at: z.string().min(4).optional(),
  duration_minutes: z.coerce.number().int().positive().max(24 * 60).optional(),
  status: z.enum(BOOKING_STATUSES).optional(),
  meeting_url: z.string().trim().optional(),
  notes: z.string().optional(),
});

/** PATCH /api/crm/booking — местене на час, отмяна, потвърждение, проведена / не се яви. */
export async function PATCH(request: Request) {
  if (!checkHermesAuth(request)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const raw = await request.json().catch(() => null);
  const parsed = bookingPatch.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payload", issues: parsed.error.issues }, { status: 400 });
  }
  const predi = parsed.data.scheduled_at ? await procheti(parsed.data.id) : null;
  const result = await updateBooking(parsed.data);
  if (result.error === "booking not found") {
    return NextResponse.json({ ok: false, error: result.error }, { status: 404 });
  }
  if (result.error) {
    return NextResponse.json({ ok: false, error: result.error }, { status: 400 });
  }
  const { id, ...fields } = parsed.data;
  // Преместена е само ако часът наистина се е сменил — синхронът праща и същия час.
  const nov = Date.parse(parsed.data.scheduled_at ?? "");
  if (predi && !parsed.data.status?.match(/cancelled|rejected/) && nov > Date.now() && nov !== Date.parse(predi.scheduled_at)) {
    await zapishiPuls(
      sreshtaPremestena({
        ime: predi.attendee_name ?? "Без име",
        email: predi.attendee_email,
        phone: predi.attendee_phone,
        iso: new Date(nov).toISOString(),
        otIso: predi.scheduled_at,
        koy: "През CRM-а",
      })
    );
  }
  // Отмяна = същата последица като през Cal.com: екипът получава картона и
  // известие, за да звънне и да премести срещата.
  if (parsed.data.status === "cancelled") {
    await notifyCancelledFromCrm(id, parsed.data.notes ?? null);
  }
  // Не се яви = картонът отива при екипа с готово съобщение; Ивайло научава.
  if (parsed.data.status === "no_show") {
    await handleNoShowBooking({ bookingId: id, by: "проверката на срещите" });
  }
  return NextResponse.json({ ok: true, id, updated: Object.keys(fields) });
}

interface RedSreshta {
  attendee_name: string | null;
  attendee_email: string | null;
  attendee_phone: string | null;
  scheduled_at: string;
}

/** Срещата преди промяната; null при грешка — преместването пак минава. */
async function procheti(bookingId: string): Promise<RedSreshta | null> {
  try {
    const { data } = await createServiceClient()
      .from("bookings")
      .select("attendee_name, attendee_email, attendee_phone, scheduled_at")
      .eq("id", bookingId)
      .maybeSingle();
    return data as RedSreshta | null;
  } catch {
    return null;
  }
}

/**
 * Прочита отменената среща и пуска общия път: картонът отива при човека за
 * срещите и двамата получават известие. Тихо е — отмяната вече е записана.
 */
async function notifyCancelledFromCrm(bookingId: string, note: string | null): Promise<void> {
  try {
    const sb = createServiceClient();
    const { data } = await sb
      .from("bookings")
      .select("attendee_name, attendee_email, attendee_phone, scheduled_at")
      .eq("id", bookingId)
      .maybeSingle();
    if (!data) return;
    await handleCancelledBooking({
      attendeeName: (data.attendee_name as string | null) ?? null,
      attendeeEmail: (data.attendee_email as string | null) ?? null,
      attendeePhone: (data.attendee_phone as string | null) ?? null,
      scheduledAtIso: String(data.scheduled_at),
      reason: note,
      by: "Ивайло",
    });
  } catch {
    // известието не бива да вали отмяната
  }
}

import { NextResponse } from "next/server";
import type { z } from "zod";
import {
  calBookingSchema,
  extractPhone,
  extractString,
  extractStringArray,
  extractMeetingUrl,
  statusFromTrigger,
  durationMinutes,
  isKnownTrigger,
  rescheduledFromUid,
} from "@/lib/cal/types";
import { verifyCalSignature } from "@/lib/cal/verify-webhook";
import { applyCalCancel, applyCalReschedule, type CalChangeResult } from "@/lib/cal/booking-changes";
import { createServiceClient } from "@/lib/supabase/service";
import { sendCapiEvent, isCapiConfigured } from "@/lib/meta/conversions-api";
import { upsertContactAndLog } from "@/lib/contacts/repository";
import { eRuchenKontakt } from "@/lib/team/ruchen-liid";
import { sreshtaPremestena, sreshtaZapisana } from "@/lib/puls/sreshti";
import { zapishiPuls } from "@/lib/puls/zapis";
import { handleCancelledBooking } from "@/lib/team/cancelled";

export const dynamic = "force-dynamic";

/**
 * BOOKING_CREATED се обработва само с `CAL_PROCESS_CREATED=1` (виж бележката в
 * POST) — пуснат, той праща и CAPI събития към Meta, а това чака решение.
 */
function createdHeld(): boolean {
  return process.env.CAL_PROCESS_CREATED !== "1";
}

export async function POST(request: Request) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-cal-signature-256");
  const secret = process.env.CAL_WEBHOOK_SECRET;

  if (!secret) {
    return NextResponse.json({ error: "Server misconfigured" }, { status: 500 });
  }

  const valid = verifyCalSignature(rawBody, signature, secret);

  const supabase = createServiceClient();

  if (!valid) {
    await supabase.from("cal_webhook_log").insert({
      event_type: null,
      payload: safeParse(rawBody),
      signature_valid: false,
      error: "invalid_signature",
    });
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  const json = safeParse(rawBody);
  const parsed = calBookingSchema.safeParse(json);

  if (!parsed.success) {
    await supabase.from("cal_webhook_log").insert({
      event_type:
        typeof json === "object" && json && "triggerEvent" in json
          ? String((json as { triggerEvent: unknown }).triggerEvent)
          : null,
      payload: json,
      signature_valid: true,
      error: `schema:${parsed.error.message.slice(0, 240)}`,
    });
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  const { triggerEvent, payload } = parsed.data;

  // Trigger events Cal.com sends that we don't act on (e.g. MEETING_ENDED,
  // BOOKING_REQUESTED, BOOKING_PAID...). Log and 200 so Cal doesn't retry.
  if (!isKnownTrigger(triggerEvent)) {
    await supabase.from("cal_webhook_log").insert({
      event_type: triggerEvent,
      payload: parsed.data,
      signature_valid: true,
    });
    return NextResponse.json({ ok: true, skipped: true });
  }

  // BOOKING_CREATED остава спрян, както е на практика от 17.09.2026 (схемата
  // падаше на `cancellationReason: null`): пуснат, той праща и CAPI събития към
  // Meta за всяка резервация, а това чака решение на Ивайло. Срещите през сайта
  // влизат в CRM-а от синхрона на календара. Отмяната и преместването минават —
  // от тях зависят напомнянията към хората. Пуска се с CAL_PROCESS_CREATED=1.
  // Пулс научава веднага и когато записът чака синхрона (ключът човек + час пази от повторение).
  if (triggerEvent === "BOOKING_CREATED" && createdHeld()) {
    await supabase.from("cal_webhook_log").insert({
      event_type: triggerEvent,
      payload: parsed.data,
      signature_valid: true,
      error: "held:BOOKING_CREATED — срещата влиза от синхрона на календара; CAPI чака решение",
    });
    await zapishiPuls(calZapisana(payload));
    return NextResponse.json({ ok: true, held: true });
  }

  const row = {
    cal_booking_id: payload.uid,
    attendee_name: payload.attendees[0]?.name ?? "Unknown",
    attendee_email: payload.attendees[0]?.email ?? "unknown@unknown",
    attendee_phone: extractPhone(payload),
    scheduled_at: new Date(payload.startTime).toISOString(),
    duration_minutes: durationMinutes(payload.startTime, payload.endTime),
    status: statusFromTrigger(triggerEvent),
    // Custom booking questions → typed columns for stats
    business: extractString(payload, "business"),
    automation_goal: extractString(payload, "automation_goal"),
    services_interested: extractStringArray(payload, "services_interested"),
    timeline: extractString(payload, "timeline"),
    // Live video conferencing URL (Google Meet / Cal Video / Zoom...).
    meeting_url: extractMeetingUrl(payload),
    raw_payload: parsed.data,
    updated_at: new Date().toISOString(),
  };

  // Отмяна и преместване — върху истинския ред (виж lib/cal/booking-changes.ts):
  // по uid, после по човек и час. Не се ли намери ред, остава старото поведение.
  const calData = parsed.data as unknown as Record<string, unknown>;
  const who = { email: row.attendee_email, phone: row.attendee_phone };
  const cancelReason = payload.cancellationReason ?? extractString(payload, "cancellationReason");
  let change: CalChangeResult | null = null;
  if (triggerEvent === "BOOKING_CANCELLED") {
    change = await applyCalCancel(supabase, {
      uid: payload.uid,
      startIso: row.scheduled_at,
      who,
      calData,
      reason: cancelReason,
    });
  } else if (triggerEvent === "BOOKING_RESCHEDULED") {
    change = await applyCalReschedule(supabase, {
      uid: payload.uid,
      oldUid: rescheduledFromUid(payload),
      oldStartIso: payload.rescheduleStartTime ?? null,
      startIso: row.scheduled_at,
      durationMinutes: row.duration_minutes,
      meetingUrl: row.meeting_url,
      who,
      calData,
    });
  }

  // Среща с наши покани (преместена с „🕐“ или минала при друг клоузър с „🔁“): и те научават
  // новия час — иначе календарите на клоузъра и на човека остават на стария. Без наши покани — нищо.
  if (triggerEvent === "BOOKING_RESCHEDULED" && change?.matched && change.id && change.fromIso && !change.error) {
    try {
      const { syncCloserInvite } = await import("@/lib/team/closer-calendar");
      await syncCloserInvite(change.id);
    } catch (e) {
      console.error("[cal/webhook] поканите след новия час:", e instanceof Error ? e.message : e);
    }
  }

  let dbError: string | null = change?.matched ? change.error : null;
  if (!change?.matched) {
    const { error } = await supabase.from("bookings").upsert(row, { onConflict: "cal_booking_id" });
    dbError = error?.message ?? null;
  }

  if (dbError) {
    await supabase.from("cal_webhook_log").insert({
      event_type: triggerEvent,
      payload: parsed.data,
      signature_valid: true,
      error: `db:${dbError.slice(0, 240)}`,
    });
    return NextResponse.json({ error: "DB error" }, { status: 500 });
  }

  await supabase.from("cal_webhook_log").insert({
    event_type: triggerEvent,
    payload: parsed.data,
    signature_valid: true,
  });

  // Mirror into contacts dashboard — upsert by email, log a booking activity.
  const kontakt = await upsertContactAndLog({
    full_name: row.attendee_name,
    email: row.attendee_email,
    phone: row.attendee_phone,
    source: "cal_booking",
    source_ref: row.cal_booking_id,
    initial_stage: "discovery",
    bump_stage_to: "discovery",
    activity: {
      type: "booking",
      title: `Cal.com среща — ${new Date(row.scheduled_at).toLocaleString("bg-BG", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Sofia" })}`,
      occurred_at: row.scheduled_at,
      body: [
        row.business && `Бизнес: ${row.business}`,
        row.automation_goal && `Цел: ${row.automation_goal}`,
        row.meeting_url && `Линк за срещата: ${row.meeting_url}`,
      ]
        .filter(Boolean)
        .join("\n") || null,
      metadata: {
        cal_booking_id: row.cal_booking_id,
        status: row.status,
        duration_minutes: row.duration_minutes,
        scheduled_at: row.scheduled_at,
        meeting_url: row.meeting_url,
        trigger: triggerEvent,
      },
      dedupe_key: `cal:${row.cal_booking_id}:${triggerEvent}`,
    },
  }).catch(() => null);

  // Човекът сам си отмени часа от писмото на Cal.com. Дотук това минаваше
  // мълчаливо — срещата изчезваше от календара и никой не звънеше. Вече
  // решена среща (отменена, преместена, проведена) не вдига известия втори път.
  if (triggerEvent === "BOOKING_CANCELLED" && (change?.wasLive ?? true)) {
    await handleCancelledBooking({
      attendeeName: row.attendee_name,
      attendeeEmail: row.attendee_email,
      attendeePhone: row.attendee_phone,
      scheduledAtIso: row.scheduled_at,
      reason: cancelReason,
      by: "човекът (през Cal.com)",
    });
  }

  // Mirror the conversion to Meta's Conversions API for accurate ad attribution.
  // Only fire on the first creation, not on reschedules/cancellations.
  // Вписаният на ръка от екипа („➕ Нов лийд“) не е от реклама — към Meta не отива нищо.
  if (triggerEvent === "BOOKING_CREATED" && isCapiConfigured() && !(await eRuchenKontakt(supabase, kontakt?.contact_id))) {
    const [firstName, ...rest] = (row.attendee_name ?? "").split(/\s+/);
    const user_data = {
      email: row.attendee_email,
      phone: row.attendee_phone,
      firstName,
      lastName: rest.join(" ") || null,
      external_id: row.cal_booking_id,
    };
    const custom_data = {
      content_name: "Cal.com consultation",
      content_category: "lead",
      status: row.status,
    };
    // Three events, one booking. The event ids match the ones the browser
    // sends from trackBookingSuccess (lib/cal/embed), so Meta deduplicates
    // each pair instead of counting the booking twice.
    //   Schedule — the clean "meeting booked" number.
    //   Lead     — what the ad sets optimise on; it carries the volume history.
    //   CompleteRegistration — kept, so the existing event history stays intact.
    const events: Array<[string, string]> = [
      ["Schedule", `cal_sched_${row.cal_booking_id}`],
      ["Lead", `cal_lead_${row.cal_booking_id}`],
      ["CompleteRegistration", `cal_${row.cal_booking_id}`],
    ];
    for (const [event_name, event_id] of events) {
      void sendCapiEvent({
        event_name,
        event_id,
        event_source_url: `${process.env.NEXT_PUBLIC_SITE_URL ?? ""}/booking`,
        action_source: "website",
        user_data,
        custom_data,
      });
    }
  }

  // „Пулс“ — последно, след Meta (не хвърля).
  if (triggerEvent === "BOOKING_CREATED") await zapishiPuls(calZapisana(payload));
  if (triggerEvent === "BOOKING_RESCHEDULED") {
    await zapishiPuls(
      sreshtaPremestena({
        ime: row.attendee_name,
        email: row.attendee_email,
        phone: row.attendee_phone,
        iso: row.scheduled_at,
        otIso: change?.fromIso ?? payload.rescheduleStartTime ?? null,
        koy: "През Cal.com",
        url: kontakt?.contact_id ? `/admin/clients/${kontakt.contact_id}` : null,
        izvor: "cal",
      })
    );
  }

  return NextResponse.json({ ok: true });
}

function calZapisana(payload: z.infer<typeof calBookingSchema>["payload"]) {
  return sreshtaZapisana({
    ime: payload.attendees[0]?.name ?? "Без име",
    email: payload.attendees[0]?.email,
    phone: extractPhone(payload),
    iso: new Date(payload.startTime).toISOString(),
    biznes: extractString(payload, "business"),
    otkade: "През Cal.com",
    izvor: "cal",
  });
}

function safeParse(s: string): unknown {
  try {
    return JSON.parse(s);
  } catch {
    return null;
  }
}

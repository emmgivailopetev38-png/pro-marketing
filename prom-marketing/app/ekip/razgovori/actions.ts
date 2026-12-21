"use server";
import { revalidatePath } from "next/cache";
import { createServiceClient } from "@/lib/supabase/service";
import { requireTeamActor } from "@/lib/team/session";
import { allowed } from "@/lib/team/nav";
import { pravoNa } from "@/lib/team/prava";
import { findContactByEmailOrPhone } from "@/lib/team/cancelled";
import type { EkipActionResult } from "@/lib/team/types";

/**
 * „🧠 Поискай анализ“ — ражда pending ред в razgovor_analizi. Разбора го прави
 * планираната задача на Claude от преписа и го пише през POST /api/crm/razgovor-analiz.
 * Има ли вече ред (чакащ или готов) — не се пипа.
 */
export async function requestAnalizAction(_prev: EkipActionResult | null, formData: FormData): Promise<EkipActionResult> {
  let actor;
  try {
    actor = await requireTeamActor();
  } catch {
    return { ok: false, error: "Сесията е изтекла. Влез отново." };
  }
  if (!allowed(actor, "razgovori")) return { ok: false, error: "Нямаш достъп до разговорите." };
  const zabrana = pravoNa(actor, "analiz");
  if (zabrana) return { ok: false, error: zabrana };
  const bookingId = String(formData.get("booking_id") ?? "").trim();
  if (!bookingId) return { ok: false, error: "Липсва срещата." };

  const sb = createServiceClient();
  const { data: b } = await sb.from("bookings").select("id, recording_url, attendee_email, attendee_phone").eq("id", bookingId).maybeSingle();
  if (!b) return { ok: false, error: "Срещата не е намерена." };
  if (!String(b.recording_url ?? "").trim()) return { ok: false, error: "Срещата още няма запис. Първо сложи линка от записа." };

  const contact = await findContactByEmailOrPhone(b.attendee_email, b.attendee_phone).catch(() => null);
  let teamMemberId: string | null = null;
  if (contact) {
    const { data: c } = await sb.from("contacts").select("owner_id").eq("id", contact.id).maybeSingle();
    teamMemberId = (c?.owner_id as string | null) ?? null;
  }

  try {
    const { error } = await sb.from("razgovor_analizi").upsert(
      {
        booking_id: bookingId,
        contact_id: contact?.id ?? null,
        team_member_id: teamMemberId,
        status: "pending",
        requested_by: actor.name,
      },
      { onConflict: "booking_id", ignoreDuplicates: true }
    );
    if (error) {
      console.error("[ekip/razgovori] анализ:", error.message);
      return { ok: false, error: "Анализите още не са включени в базата. Кажи на Ивайло." };
    }
  } catch (e) {
    console.error("[ekip/razgovori] анализ:", e instanceof Error ? e.message : e);
    return { ok: false, error: "Не успях да поискам анализа. Пробвай пак след малко." };
  }
  revalidatePath("/ekip/razgovori");
  return { ok: true, message: "Анализът идва. Ще се появи тук." };
}

/**
 * „📚 Покажи на екипа“ / „🙈 Скрий от екипа“ (07.12.2026, Ивайло: „качи го в системата
 * при селсовете да видят и те“) — собственикът отваря своя среща със запис за целия екип
 * като пример. Пази се в bookings.raw_payload.za_ekipa; другото в raw_payload не се пипа.
 */
export async function spodeliRazgovorAction(_prev: EkipActionResult | null, formData: FormData): Promise<EkipActionResult> {
  let actor;
  try {
    actor = await requireTeamActor();
  } catch {
    return { ok: false, error: "Сесията е изтекла. Влез отново." };
  }
  if (actor.kind !== "owner") return { ok: false, error: "Само Ивайло споделя своите разговори." };
  const bookingId = String(formData.get("booking_id") ?? "").trim();
  const on = String(formData.get("on") ?? "") === "1";
  if (!bookingId) return { ok: false, error: "Липсва срещата." };

  const sb = createServiceClient();
  const { data: b } = await sb.from("bookings").select("id, raw_payload, recording_url").eq("id", bookingId).maybeSingle();
  if (!b) return { ok: false, error: "Срещата не е намерена." };
  if (on && !String(b.recording_url ?? "").trim()) return { ok: false, error: "Първо сложи линка от записа." };
  const raw = b.raw_payload && typeof b.raw_payload === "object" && !Array.isArray(b.raw_payload) ? (b.raw_payload as Record<string, unknown>) : {};
  const { error } = await sb
    .from("bookings")
    .update({ raw_payload: { ...raw, za_ekipa: on, za_ekipa_at: new Date().toISOString() } })
    .eq("id", bookingId);
  if (error) return { ok: false, error: `Не се записа: ${error.message}` };
  revalidatePath("/ekip/razgovori");
  return { ok: true, message: on ? "📚 Екипът вече го вижда." : "🙈 Скрито от екипа." };
}

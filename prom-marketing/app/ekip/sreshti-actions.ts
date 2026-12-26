"use server";
import { revalidatePath } from "next/cache";
import { createServiceClient } from "@/lib/supabase/service";
import { updateBooking } from "@/lib/crm/repository";
import { isLiveBooking } from "@/lib/crm/booking-status";
import { requireTeamActor } from "@/lib/team/session";
import { cancelMeetingByTeam, changeMeetingNoteByTeam, markMessageSent, saveMeetingNote } from "@/lib/team/sreshti";
import { otkazSreshta } from "@/lib/team/sreshti-dostap";
import { findContactByEmailOrPhone } from "@/lib/team/cancelled";
import { handleNoShowBooking } from "@/lib/team/noshow";
import { fmtSofia, sofiaLocalToIso } from "@/lib/team/time";
import { MEETING_MSG_KINDS, type MeetingMsgKind } from "@/lib/team/sreshta-saobshtenia";
import type { EkipActionResult } from "@/lib/team/types";
import { saveRecording, syncContactNotes } from "@/lib/team/zapisi";
import { alignStage } from "@/lib/contacts/followup";
import { canMarkOutcome, salesNaDrugKarton } from "@/lib/team/visyashti-rules";
import { isMeetingOutcome, outcomePlan, pregovoriTitle, type MeetingOutcomeKey } from "@/lib/team/izhodi-rules";
import { isServiceType } from "@/lib/team/service-types";
import { salesAction } from "@/app/ekip/prodazhbi/actions";
import { proveriPlashtane } from "@/lib/team/zatvoren-rules";
import { isKonsultant } from "@/lib/team/types";
import { pravoNa } from "@/lib/team/prava";
import { activeCloserIds } from "@/lib/team/visyashti";
import { ZVAN_IZHODI, zvanZaSreshta, type ZvanIzhod } from "@/lib/team/sreshti-filtar-rules";
import { readZamrazenCloser } from "@/lib/team/sreshta-closer-rules";

/**
 * Изходът от минала среща, от водещия ѝ — петте изхода на клоузърите (Тео, 02.12.2026):
 *   💰 Затворена · сделка   → срещата „completed“ + същият път като „🏆 Спечелен“ в 💼 Продажби (сума, вид услуга, комисионна);
 *   📄 Проведена · оферта   → „completed“ + същият път като „💎 Пратих оферта“ (етап „Оферта“, чуване след 3 дни);
 *   🤝 Проведена · в преговори → „completed“ (16.12.2026, оперативката с Рей): квалифициран, оферта още няма,
 *                             предстои втори разговор. Картонът → етап „Преговори“, next_followup_at = вторият
 *                             разговор (излиза на клоузъра в чуванията в този ден). Не е DQ, оферта или сделка.
 *                             Нищо към човека, без Ели;
 *   🚫 Проведена · без оферта (DQ) → „completed“ + картонът се затваря „не се интересува“;
 *   🙈 Не се яви            → „no_show“; звъни се САМО ако е отметнато „да го потърси екипът/Ели пак“
 *                             (тогава — сегашният път: Ели или опашката „🙈 Не се яви“, lib/team/noshow.ts);
 *   ❌ Отменена от мен      → „cancelled“ + причината в историята; никакво звънене, нищо към човека.
 *   🙋 Пропусната от нас    → „cancelled“ (15.12.2026, никой от нас не влезе): не е неявяване на човека,
 *                             не разваля явяването на клоузъра, нищо не се праща на човека; картонът
 *                             влиза за обаждане от екипа веднага (извинение + нов час), без Ели.
 * Член на екипа отбелязва срещите на свои картони и тези, които води (замразеният клоузър в срещата);
 * мениджърът — и на екипа; Ивайло — всички.
 * „📝 Какво се случи на срещата“ (note, 04.12.2026, Тео) — при DQ задължително; за 💰/📄 отива през
 * Продажби (в тяхната активност), за останалите — в тялото на meeting_outcome; цялото, без рязане на 300.
 */
export async function meetingOutcomeAction(_prev: EkipActionResult | null, formData: FormData): Promise<EkipActionResult> {
  let actor;
  try {
    actor = await requireTeamActor();
  } catch {
    return { ok: false, error: "Сесията е изтекла — влез отново." };
  }
  const zabrana = pravoNa(actor, "izhod_sreshta");
  if (zabrana) return { ok: false, error: zabrana };
  const bookingId = String(formData.get("booking_id") ?? "").trim();
  const outcomeRaw = String(formData.get("outcome") ?? "").trim();
  // Стар бутон „✅ Проведена“ от отворена преди деплоя страница → „оферта дадена“ не е сигурно: питаме наново.
  if (!bookingId || !isMeetingOutcome(outcomeRaw)) return { ok: false, error: "Непознат изход — опресни страницата." };
  const outcome: MeetingOutcomeKey = outcomeRaw;
  const plan = outcomePlan(outcome, formData.get("call_again") === "1");
  const reasonChip = String(formData.get("reason_chip") ?? "").trim();
  const reasonText = String(formData.get("reason") ?? "").trim().slice(0, 300);
  const reason = [reasonChip && reasonChip !== "друго" ? reasonChip : "", reasonText].filter(Boolean).join(" — ");
  if (outcome === "cancelled" && !reason) return { ok: false, error: "Напиши защо я отмени — един ред (или избери готова причина)." };
  const note = String(formData.get("note") ?? "").trim().slice(0, 8000);
  if (outcome === "dq" && !note) return { ok: false, error: "Напиши накратко какво се случи — защо не е за програмата." };
  // 🤝 В преговори: денят и часът на втория разговор са задължителни (datetime-local, София).
  const secondCallIso = outcome === "negotiating" ? sofiaLocalToIso(String(formData.get("second_call_at") ?? "")) : null;
  if (outcome === "negotiating") {
    if (!secondCallIso) return { ok: false, error: "Избери ден и час за втория разговор." };
    if (Date.parse(secondCallIso) <= Date.now()) return { ok: false, error: "Вторият разговор трябва да е напред във времето." };
  }
  if (outcome === "closed" && !isServiceType(String(formData.get("service_type") ?? ""))) {
    return { ok: false, error: "Избери вид услуга — по нея се смята комисионната." };
  }
  // Начинът на плащане (18.12.2026, Сезер) — проверява се преди всичко, за да не остане срещата с половин запис.
  if (outcome === "closed") {
    const v = Number(String(formData.get("deal_value") ?? "").replace(",", "."));
    const pl = proveriPlashtane({
      plashtane: String(formData.get("plashtane") ?? ""),
      depozit: String(formData.get("depozit_eur") ?? ""),
      srok: String(formData.get("srok_meseci") ?? ""),
      vnoski: String(formData.get("vnoski") ?? ""),
      suma: Number.isFinite(v) && v > 0 ? Math.round(v) : null,
    });
    if (!pl.ok) return { ok: false, error: pl.error };
  }

  const sb = createServiceClient();
  const { data: b } = await sb
    .from("bookings")
    .select("id, status, scheduled_at, attendee_email, attendee_phone, raw_payload")
    .eq("id", bookingId)
    .maybeSingle();
  if (!b) return { ok: false, error: "Срещата не е намерена." };
  if (!isLiveBooking(b.status as string | null)) return { ok: false, error: "Срещата вече има резултат — опресни страницата." };
  if (new Date(String(b.scheduled_at)).getTime() > Date.now()) return { ok: false, error: "Срещата още не е минала." };

  const contact = await findContactByEmailOrPhone(b.attendee_email as string | null, b.attendee_phone as string | null);
  const { data: c } = contact ? await sb.from("contacts").select("owner_id").eq("id", contact.id).maybeSingle() : { data: null };
  const ownerId = (c as { owner_id?: string | null } | null)?.owner_id ?? null;
  if (actor.kind === "member") {
    // Мениджърът отбелязва и висящите срещи на екипа (30.11.2026); консултантът само гледа.
    if (isKonsultant(actor.member)) return { ok: false, error: "Консултантът само гледа — изхода го отбелязва водещият срещата." };
    const vodi = readZamrazenCloser(b.raw_payload)?.id ?? null;
    if (!canMarkOutcome({ kind: "member", role: actor.member.role, id: actor.member.id }, ownerId, await activeCloserIds(), vodi)) {
      return {
        ok: false,
        error: actor.member.role === "manager" ? "Тази среща не е на екипа (води я Ивайло) — изхода ѝ го отбелязва той." : "Тази среща не е на твой картон.",
      };
    }
  }

  // 💰 / 📄 — същото действие като „🏆 Спечелен“ / „💎 Пратих оферта“ в 💼 Продажби (сделката, комисионната и
  // етапът се смятат само там). Първо то: откаже ли (картонът не е твой, липсва услуга), срещата остава без изход.
  let salesMsg = "";
  if (plan.salesKind) {
    if (!contact) return { ok: false, error: "Картон в CRM-а няма — сделката/офертата няма къде да се запише. Отбележи я от картата на човека." };
    if (actor.kind === "member" && ownerId !== actor.member.id) {
      // Водещият срещата с картон при сетъра: salesAction пише сделката и комисионната по картона —
      // не я местим тихо, а казваме на кого да се обади.
      const { data: om } = ownerId ? await sb.from("team_members").select("full_name").eq("id", ownerId).maybeSingle() : { data: null };
      return { ok: false, error: salesNaDrugKarton((om as { full_name?: string | null } | null)?.full_name ?? null) };
    }
    const fd = new FormData();
    fd.set("contact_id", contact.id);
    fd.set("action", plan.salesKind);
    fd.set("deal_value", String(formData.get("deal_value") ?? ""));
    fd.set("note", note);
    if (plan.salesKind === "won") {
      fd.set("service_type", String(formData.get("service_type") ?? ""));
      for (const k of ["plashtane", "depozit_eur", "srok_meseci", "vnoski"]) fd.set(k, String(formData.get(k) ?? ""));
    } else fd.set("remind_preset", "3d");
    const sr = await salesAction(null, fd);
    if (!sr.ok) return { ok: false, error: sr.error ?? "Не се записа." };
    salesMsg = sr.message ?? "";
  }

  // Срещата вече е минала (проверено горе) — изходът ѝ не праща нищо на човека, и „Срещата отпада“ не.
  const r = await updateBooking({ id: bookingId, status: plan.bookingStatus, bezPismoKamLead: true });
  if (r.error) return { ok: false, error: `Не се записа: ${r.error}` };
  // Изходът и в самата среща — за числата (Затворени / Оферта / DQ / Отменени от клоузъра), и без картон.
  // Прясно четене: updateBooking може да е записал в raw_payload (поканите) — не се връща старото.
  const { data: fresh } = await sb.from("bookings").select("raw_payload").eq("id", bookingId).maybeSingle();
  const raw = ((fresh?.raw_payload ?? b.raw_payload ?? {}) as Record<string, unknown>) ?? {};
  await sb
    .from("bookings")
    .update({ raw_payload: { ...raw, outcome, outcome_by: actor.name, outcome_at: new Date().toISOString(), ...(reason ? { outcome_reason: reason } : {}), ...(note ? { outcome_note: note } : {}), ...(secondCallIso ? { second_call_at: secondCallIso } : {}) } })
    .eq("id", bookingId);

  const when = fmtSofia(String(b.scheduled_at));
  if (contact) {
    if (plan.closeAsDq) {
      const { data: cs } = await sb.from("contacts").select("stage").eq("id", contact.id).maybeSingle();
      const stage = String((cs as { stage?: string | null } | null)?.stage ?? "lead");
      await sb
        .from("contacts")
        .update({ stage: alignStage(stage as Parameters<typeof alignStage>[0], "not_interested"), followup_status: "not_interested", next_followup_at: null })
        .eq("id", contact.id);
    }
    if (plan.secondCall && secondCallIso) {
      // Етап „Преговори“ (спечеленият не се връща назад) и чуване в деня на втория разговор.
      const { data: cs } = await sb.from("contacts").select("stage").eq("id", contact.id).maybeSingle();
      const stage = String((cs as { stage?: string | null } | null)?.stage ?? "lead");
      await sb
        .from("contacts")
        .update({
          stage: stage === "won" ? "won" : "negotiating",
          ...(stage === "won" ? {} : { followup_status: "interested", next_followup_at: secondCallIso }),
          last_heard_from_at: new Date().toISOString(),
        })
        .eq("id", contact.id);
    }
    if (plan.callUsNow) {
      // Никой лийд не изпада: картонът е за обаждане сега — извинение и нов час, звъни човек от екипа.
      await sb.from("contacts").update({ followup_status: "needs_call", next_followup_at: new Date().toISOString() }).eq("id", contact.id);
    }
    const TITLE: Record<MeetingOutcomeKey, string> = {
      closed: `💰 Срещата се проведе · затворена, сделка · ${when}`,
      offered: `📄 Срещата се проведе · дадена оферта · ${when}`,
      negotiating: secondCallIso ? pregovoriTitle(secondCallIso) : `🤝 В преговори · ${when}`,
      dq: `🚫 Срещата се проведе · без оферта, неквалифициран (DQ) · ${when}`,
      no_show: `🙈 Не се яви на срещата · ${when}${plan.callAgain ? "" : " · без звънене"}`,
      cancelled: `❌ Срещата е отменена от ${actor.name} · ${when}`,
      missed_by_us: `🙋 Срещата не се проведе по наша вина (никой от нас не влезе) · ${when}`,
    };
    // Преди бележката за неявилия се (kind: noshow) — иначе Ели би я сметнала за „говорили след пропуснатия час“.
    await sb.from("contact_activities").insert({
      contact_id: contact.id,
      activity_type: "meeting_outcome",
      title: TITLE[outcome],
      // 💰/📄: разказът вече е в активността от Продажби — тук не се дублира.
      body: outcome === "cancelled" ? [`Причина: ${reason}`, note].filter(Boolean).join("\n\n") : plan.salesKind ? null : note || null,
      occurred_at: new Date(Date.now() - 2_000).toISOString(),
      created_by: actor.name,
      metadata: {
        team: true,
        team_member_id: actor.member?.id ?? null,
        booking_id: bookingId,
        outcome,
        ...(outcome === "dq" ? { dq: true } : {}),
        ...(outcome === "cancelled" ? { reason } : {}),
        ...(outcome === "no_show" ? { call_again: plan.callAgain } : {}),
        ...(outcome === "missed_by_us" ? { nasha_vina: true } : {}),
        ...(outcome === "negotiating" ? { second_call_at: secondCallIso } : {}),
      },
    });
  }

  let message: string;
  if (outcome === "closed") message = `Записано: затворена, сделка. ${salesMsg}`.trim();
  else if (outcome === "offered") message = `Записано: проведена, дадена оферта. ${salesMsg}`.trim();
  else if (outcome === "negotiating") {
    const sc = secondCallIso ? fmtSofia(secondCallIso) : "";
    message = contact
      ? `Записано: проведена, в преговори. Картонът е в етап „Преговори“, вторият разговор (${sc}) ще ти излезе в чуванията в този ден. Не влиза в DQ.`
      : `Записано: проведена, в преговори (втори разговор ${sc}). ⚠️ Картон в CRM-а няма, сложи си напомняне сам.`;
  } else if (outcome === "dq") message = "Записано: проведена, без оферта (DQ). Описанието е в историята на картона; той е затворен и влиза в DQ процента на срещите.";
  else if (outcome === "missed_by_us") {
    message = contact
      ? "Записано: пропусната от нас. Не се брои като неявяване и нищо не се праща на човека. Картонът е за обаждане сега: звънни, извини се и запиши нов час."
      : "Записано: пропусната от нас. Не се брои като неявяване и нищо не се праща на човека. ⚠️ Картон в CRM-а няма, звънни му по телефона от срещата.";
  } else if (outcome === "cancelled") message = "Записано: отменена от теб. Никой не звъни и нищо не се праща на човека — причината е в историята на картона.";
  else if (!plan.callAgain) {
    message = "Записано: не се яви. Никой не му звъни автоматично — ако искаш нов час, звънни ти или го отбележи пак с „да го потърси екипът/Ели“.";
  } else {
    const n = await handleNoShowBooking({ bookingId, by: actor.name });
    message = !n.contactId
      ? "Записано: не се яви. ⚠️ Картон с телефон в CRM-а няма — няма на кого да се звъни."
      : n.eli === false
        ? `Записано: не се яви. Излезе в „🙈 Не се яви“ в опашката за звънене${n.callerName ? ` на ${n.callerName}` : ""} — звъни се за нов час. Запише ли час, ще го видиш тук.`
        : "Записано: не се яви. Ели му звъни за нов час до минути — и пак на другия ден, до 4 опита за 7 дни. Запише ли час, ще го видиш тук.";
  }
  revalidatePath("/ekip/prodazhbi");
  revalidatePath("/ekip/kalendar");
  revalidatePath("/ekip");
  revalidatePath("/admin/bookings");
  if (contact) revalidatePath(`/admin/clients/${contact.id}`);
  return { ok: true, message };
}

/** „Изпратих“ под готовото съобщение за срещата — записва, че е пратено, и къде. */
export async function viberSentAction(_prev: EkipActionResult | null, formData: FormData): Promise<EkipActionResult> {
  let actor;
  try {
    actor = await requireTeamActor();
  } catch {
    return { ok: false, error: "Сесията е изтекла — влез отново." };
  }
  const zabrana = pravoNa(actor, "sreshta");
  if (zabrana) return { ok: false, error: zabrana };
  const kind = String(formData.get("kind") ?? "") as MeetingMsgKind;
  if (!(MEETING_MSG_KINDS as readonly string[]).includes(kind)) return { ok: false, error: "Непознато съобщение" };
  const bookingId = String(formData.get("booking_id") ?? "").trim() || null;
  const contactId = String(formData.get("contact_id") ?? "").trim() || null;
  if (!bookingId && !contactId) return { ok: false, error: "Няма към коя среща да се запише." };
  const text = String(formData.get("text") ?? "");
  const r = await markMessageSent({ actor, bookingId, contactId, kind, text });
  if (!r.ok) return { ok: false, error: r.error ?? "Не се записа" };
  revalidatePath("/ekip");
  if (contactId) revalidatePath(`/admin/clients/${contactId}`);
  return { ok: true, message: "Записано като изпратено." };
}

/**
 * 📝 Бележка към срещата (07.12.2026, Сезер) — от „💜 Срещите“ в Звънене и от
 * „📅 Календар“. Отива в срещата и в историята на картона, ако го има.
 */
export async function meetingNoteAction(_prev: EkipActionResult | null, formData: FormData): Promise<EkipActionResult> {
  let actor;
  try {
    actor = await requireTeamActor();
  } catch {
    return { ok: false, error: "Сесията е изтекла — влез отново." };
  }
  const zabrana = pravoNa(actor, "sreshta");
  if (zabrana) return { ok: false, error: zabrana };
  const bookingId = String(formData.get("booking_id") ?? "").trim();
  if (!bookingId) return { ok: false, error: "Липсва срещата." };
  const r = await saveMeetingNote({ actor, bookingId, text: String(formData.get("note") ?? "") });
  if (!r.ok) return { ok: false, error: r.error ?? "Не се записа." };
  if (r.contactId) await syncContactNotes(r.contactId);
  revalidatePath("/ekip");
  revalidatePath("/ekip/kalendar");
  revalidatePath("/ekip/prodazhbi");
  if (r.contactId) revalidatePath(`/admin/clients/${r.contactId}`);
  return {
    ok: true,
    message: r.contactId ? "Бележката е записана — стои на срещата и в картона." : "Бележката е записана на срещата (картон в CRM-а няма).",
  };
}

/**
 * ✏️ / 🗑 бележка към срещата (07.12.2026, Сезер) — авторът ѝ, мениджърът и Ивайло.
 * op=edit (с новия текст) или op=delete; ключът е `at` — часът на бележката.
 */
export async function meetingNoteChangeAction(_prev: EkipActionResult | null, formData: FormData): Promise<EkipActionResult> {
  let actor;
  try {
    actor = await requireTeamActor();
  } catch {
    return { ok: false, error: "Сесията е изтекла — влез отново." };
  }
  const zabrana = pravoNa(actor, "sreshta");
  if (zabrana) return { ok: false, error: zabrana };
  const bookingId = String(formData.get("booking_id") ?? "").trim();
  const at = String(formData.get("at") ?? "").trim();
  const op = String(formData.get("op") ?? "");
  if (!bookingId || !at || (op !== "edit" && op !== "delete")) return { ok: false, error: "Невалидно действие." };
  const r = await changeMeetingNoteByTeam({ actor, bookingId, at, op, text: String(formData.get("note") ?? "") });
  if (!r.ok) return { ok: false, error: r.error ?? "Не се записа." };
  revalidatePath("/ekip");
  revalidatePath("/ekip/kalendar");
  revalidatePath("/ekip/prodazhbi");
  if (r.contactId) revalidatePath(`/admin/clients/${r.contactId}`);
  return { ok: true, message: op === "delete" ? "Бележката е изтрита." : "Бележката е поправена." };
}

/**
 * „❌ Отказа срещата“ до напомнянето: човекът каза (по телефона, във Viber), че
 * няма да дойде. Срещата става „отменена“ — напомнянията за нея спират сами, —
 * картонът влиза в „❌ Отказаха срещата“ за нов час, Ивайло научава.
 */
export async function meetingCancelAction(_prev: EkipActionResult | null, formData: FormData): Promise<EkipActionResult> {
  let actor;
  try {
    actor = await requireTeamActor();
  } catch {
    return { ok: false, error: "Сесията е изтекла — влез отново." };
  }
  const zabrana = pravoNa(actor, "sreshta");
  if (zabrana) return { ok: false, error: zabrana };
  const bookingId = String(formData.get("booking_id") ?? "").trim();
  if (!bookingId) return { ok: false, error: "Няма коя среща да се отмени." };
  const r = await cancelMeetingByTeam(actor, bookingId);
  if (!r.ok) return { ok: false, error: r.error ?? "Не се отмени" };
  revalidatePath("/ekip");
  revalidatePath("/ekip/kalendar");
  revalidatePath("/ekip/prodazhbi");
  revalidatePath("/admin/bookings");
  revalidatePath("/admin");
  return {
    ok: true,
    message: `Срещата${r.whenIso ? ` за ${fmtSofia(r.whenIso)}` : ""} е отменена — часът е свободен за друг, напомнянията спряха. ${
      r.hasCard
        ? "Картата е в „❌ Отказаха срещата“ (За повторно): запиши нов час, когато се разберете."
        : "Картон с телефон в CRM-а няма — Ивайло е уведомен; нов час уговаряте с него."
    }`,
  };
}

/**
 * 🎥 Линкът от записа на срещата (10.11.2026, Ивайло: „Георги след всеки разговор да добавя линковете
 * от записаните срещи, за да ги анализираме“). Член на екипа — само за срещи на свои картони; Ивайло — всички.
 */
export async function meetingRecordingAction(_prev: EkipActionResult | null, formData: FormData): Promise<EkipActionResult> {
  let actor;
  try {
    actor = await requireTeamActor();
  } catch {
    return { ok: false, error: "Сесията е изтекла — влез отново." };
  }
  const zabrana = pravoNa(actor, "sreshta");
  if (zabrana) return { ok: false, error: zabrana };
  const bookingId = String(formData.get("booking_id") ?? "").trim();
  const url = String(formData.get("url") ?? "").trim();
  if (!bookingId) return { ok: false, error: "Липсва срещата." };
  const r = await saveRecording({ bookingId, url, by: actor.name, memberId: actor.kind === "member" ? actor.member.id : null });
  if (!r.ok) return { ok: false, error: r.error ?? "Не се записа." };
  revalidatePath("/ekip/prodazhbi");
  revalidatePath("/ekip/zadachi");
  revalidatePath("/ekip");
  if (r.contact_id) revalidatePath(`/admin/clients/${r.contact_id}`);
  return { ok: true, message: "Записът е добавен — ще го анализираме. Задачата е отметната." };
}

/**
 * „📵 Не вдигна“ / „✅ Вдигна“ на срещата (09.12.2026, Сезер: „и тука да има и графа
 * „не вдигна““) — обаждането за потвърждение преди часа. Записва обикновено обаждане
 * (`call`, изходът от Звънене) в картона; срещата излиза в „📵 Не вдигна“, докато
 * последното обаждане след записването е без отговор. Картонът и срещата не мърдат.
 */
export async function meetingCallAction(_prev: EkipActionResult | null, formData: FormData): Promise<EkipActionResult> {
  let actor;
  try {
    actor = await requireTeamActor();
  } catch {
    return { ok: false, error: "Сесията е изтекла — влез отново." };
  }
  const zabrana = pravoNa(actor, "sreshta");
  if (zabrana) return { ok: false, error: zabrana };
  const bookingId = String(formData.get("booking_id") ?? "").trim();
  const izhod = String(formData.get("izhod") ?? "").trim();
  if (!bookingId || !(ZVAN_IZHODI as readonly string[]).includes(izhod)) return { ok: false, error: "Непознат избор — опресни страницата." };
  const otkaz = await otkazSreshta(actor, bookingId);
  if (otkaz) return { ok: false, error: otkaz };
  const sb = createServiceClient();
  const { data: b } = await sb
    .from("bookings")
    .select("id, status, scheduled_at, attendee_email, attendee_phone")
    .eq("id", bookingId)
    .maybeSingle();
  if (!b) return { ok: false, error: "Срещата не е намерена." };
  if (!isLiveBooking(b.status as string | null)) return { ok: false, error: "Срещата вече има резултат — опресни страницата." };
  const contact = await findContactByEmailOrPhone(b.attendee_email as string | null, b.attendee_phone as string | null).catch(() => null);
  if (!contact) return { ok: false, error: "Картон в CRM-а няма — обаждането няма къде да се запише." };
  const when = fmtSofia(String(b.scheduled_at));
  const z = zvanZaSreshta({
    izhod: izhod as ZvanIzhod,
    bookingId,
    when,
    actor: { name: actor.name, memberId: actor.member?.id ?? null, slug: actor.slug },
  });
  const { error } = await sb.from("contact_activities").insert({
    contact_id: contact.id,
    activity_type: z.activity_type,
    title: z.title,
    body: null,
    occurred_at: new Date().toISOString(),
    created_by: z.created_by,
    metadata: z.metadata,
  });
  if (error) return { ok: false, error: `Не се записа: ${error.message}` };
  revalidatePath("/ekip");
  revalidatePath(`/admin/clients/${contact.id}`);
  return {
    ok: true,
    message:
      izhod === "no_answer"
        ? `Записано: не вдигна. Срещата (${when}) е в „📵 Не вдигна“, докато не се чуете — пробвай пак или прати съобщението по Viber.`
        : `Записано: вдигна. Срещата (${when}) излезе от „📵 Не вдигна“.`,
  };
}

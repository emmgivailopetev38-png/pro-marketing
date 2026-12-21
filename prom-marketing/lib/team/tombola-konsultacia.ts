import "server-only";
import { createServiceClient } from "@/lib/supabase/service";
import { upsertContactAndLog } from "@/lib/contacts/repository";
import { upsertBooking } from "@/lib/crm/repository";
import { sendEmail } from "@/lib/email/resend";
import { buildInviteIcs } from "@/lib/cal/ics";
import { escapeHtml } from "@/lib/email/escape";
import { inviteOrganizer } from "./closer-calendar";
import { notifyOwnerBooking } from "./notify";
import { isLive } from "./kalendar-rules";
import { fmtSofia, sofiaLocalToIso } from "./time";
import { TOMBOLA_MEET, tombolaKey, zaetoZaIvailo } from "./tombola-konsultacia-rules";
import { notifyOfferApplication } from "@/lib/uebinar/notifier-offer";

/**
 * Томболата от уебинара „Допълнителен доход с AI“ (29.11.2026): тримата
 * печеливши си запазват 30 минути лично с Ивайло. Ивайло, 29.11: „само след
 * обяд… до сряда“. Страницата е /podaraci/konsultacia; записва направо в
 * CRM-а (без клоузър) и праща покани на човека и на Ивайло.
 */

export const TOMBOLA_MINUTI = 30;
/** Нов прозорец за двете томболи (Ивайло, 03.12 вечерта): пон 07.12 – ср 09.12, само следобед. */
export const TOMBOLA_DNI = ["2026-12-07", "2026-12-08", "2026-12-09"] as const;
const PROZOREC: readonly string[] = ["13:00", "13:30", "14:00", "14:30", "15:00", "15:30", "16:00", "16:30", "17:00", "17:30"];
/** Най-късно 2 часа преди часа — като останалите записвания. */
const LEAD_MS = 120 * 60_000;

/** Печелившите (по телефона): тримата от 29.11 (не записаха в първия прозорец) + тримата от 03.12. */
const PECHELIVSHI_TEL = ["888929876", "887027947", "878773144", "896727214", "889196539", "878213202"] as const;

/** Последните 9 цифри — така съвпадат 0888… и +359888… */
export function tel9(s: string): string {
  return (s ?? "").replace(/\D/g, "").slice(-9);
}

export function ePechelivsh(phone: string): boolean {
  const t = tel9(phone);
  return !!t && (PECHELIVSHI_TEL as readonly string[]).includes(t);
}

function ownerEmail(): string {
  return (
    process.env.EMAIL_REPLY_TO?.trim() ||
    (process.env.ALLOWED_ADMIN_EMAILS ?? "").split(",").map((x) => x.trim()).filter(Boolean)[0] ||
    "emmgivailopetev38@gmail.com"
  );
}

/** Заетите томбола-часове: живи 30-минутни срещи в прозореца (никой друг не записва 30 мин там). */
async function zaeti(): Promise<Set<string>> {
  const sb = createServiceClient();
  const { data } = await sb
    .from("bookings")
    .select("scheduled_at, status, duration_minutes")
    .gte("scheduled_at", "2026-12-06T22:00:00Z")
    .lte("scheduled_at", "2026-12-09T22:00:00Z");
  const out = new Set<string>();
  for (const b of (data ?? []) as Array<{ scheduled_at: string; status: string | null; duration_minutes: number | null }>) {
    if (b.duration_minutes === TOMBOLA_MINUTI && isLive(b.status ?? "")) out.add(new Date(b.scheduled_at).toISOString());
  }
  return out;
}

export interface TombolaDen {
  day: string;
  /** „2026-11-30T13:00“ — местни, като при /razgovor */
  slots: string[];
}

export async function tombolaSlots(now: Date = new Date()): Promise<TombolaDen[]> {
  const busy = await zaeti();
  return TOMBOLA_DNI.map((day) => ({
    day,
    slots: PROZOREC.map((h) => `${day}T${h}`).filter((s) => {
      const iso = sofiaLocalToIso(s);
      if (!iso) return false;
      const t = new Date(iso).getTime();
      return t - now.getTime() >= LEAD_MS && !busy.has(new Date(iso).toISOString()) && !zaetoZaIvailo(s, TOMBOLA_MINUTI);
    }),
  })).filter((d) => d.slots.length > 0);
}

export interface TombolaInput {
  slot: string;
  name: string;
  email: string;
  phone: string;
}

export type TombolaResult =
  | { ok: true; when: string }
  | { ok: false; error: string; code: "ne_pechelivsh" | "taken" | "invalid" | "server" };

export async function bookTombola(input: TombolaInput, now: Date = new Date()): Promise<TombolaResult> {
  const name = (input.name ?? "").trim();
  const email = (input.email ?? "").trim().toLowerCase();
  const phone = (input.phone ?? "").trim();
  if (!name || !email || !phone) return { ok: false, error: "Попълни име, телефон и имейл.", code: "invalid" };
  if (!ePechelivsh(phone)) {
    return { ok: false, error: "Този телефон не е сред печелившите. Пиши с номера, с който се записа за обучението.", code: "ne_pechelivsh" };
  }
  const startIso = sofiaLocalToIso(input.slot);
  if (!startIso) return { ok: false, error: "Невалиден час.", code: "invalid" };
  const fresh = (await tombolaSlots(now)).some((d) => d.slots.includes(input.slot));
  if (!fresh) return { ok: false, error: "Този час вече е зает. Избери друг.", code: "taken" };

  const when = fmtSofia(startIso);
  const contact = await upsertContactAndLog({
    full_name: name,
    email,
    phone,
    source: "tombola_uebinar",
    initial_stage: "discovery",
    bump_stage_to: "discovery",
  });
  if (!contact.contact_id) return { ok: false, error: "Записът не мина. Опитай пак.", code: "server" };

  const booking = await upsertBooking({
    // Свой ключ: среща в същия час от общия календар не се презаписва.
    cal_booking_id: tombolaKey(startIso, email),
    attendee_name: name,
    attendee_email: email,
    attendee_phone: phone,
    scheduled_at: startIso,
    duration_minutes: TOMBOLA_MINUTI,
    status: "accepted",
    meeting_url: TOMBOLA_MEET,
    notes: "🎟 Томбола от обучението · безплатна консултация с Ивайло · 30 мин",
    source: "tombola",
    // Води я Ивайло: без клоузър (иначе картонът и срещата отиват при Георги/Тео).
    vodi: "ivailo",
  });
  if (booking.error || !booking.id) return { ok: false, error: "Записът не мина. Опитай пак.", code: "server" };

  const org = inviteOrganizer();
  const opisanie = [
    "Печелиш от томболата на обучението „Допълнителен доход с AI“.",
    "30 минути лично с Ивайло: правим твоя план за първия клиент.",
    `Линк за разговора (Google Meet): ${TOMBOLA_MEET}`,
    "Подаръците: https://ivailopetev.com/podaraci",
  ].join("\n");

  // Поканата до човека — влиза в календара му от .ics файла.
  await sendEmail({
    to: email,
    subject: `🎟 Консултацията с Ивайло · ${when}`,
    html: `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6;color:#0d1221;">
<p>Здравей, ${escapeHtml(name.split(/\s+/)[0] || name)}!</p>
<p>Часът ти е записан: <strong>${escapeHtml(when)}</strong> (София), 30 минути, онлайн.</p>
<p>Линк за разговора (Google Meet): <a href="${TOMBOLA_MEET}">${TOMBOLA_MEET}</a><br/>Влез 2–3 минути по-рано, от компютър или телефон.</p>
<p>Дотогава: виж подаръците на <a href="https://ivailopetev.com/podaraci">ivailopetev.com/podaraci</a> и ако можеш, мини теста. Така за 30-те минути правим повече.</p>
<p>До скоро!<br/>Ивайло</p>
</div>`,
    text: `Здравей, ${name}! Часът ти е записан: ${when} (София), 30 минути, онлайн.\n${opisanie}`,
    attachments: [
      {
        filename: "sreshta.ics",
        content: Buffer.from(
          buildInviteIcs({
            uid: `tombola-${booking.id}@promarketing.pw`,
            sequence: 0,
            method: "REQUEST",
            startISO: startIso,
            minutes: TOMBOLA_MINUTI,
            summary: "🎟 Консултация с Ивайло · 30 минути",
            description: opisanie,
            location: TOMBOLA_MEET,
            url: TOMBOLA_MEET,
            organizer: org,
            attendee: { name, email },
            alarmMinutes: 60,
          }),
          "utf8"
        ).toString("base64"),
        contentType: "text/calendar; charset=utf-8; method=REQUEST",
      },
    ],
  }).catch(() => null);

  // Копие в календара на Ивайло (свободно време, както срещите на екипа).
  const own = ownerEmail();
  await sendEmail({
    to: own,
    subject: `🎟 Томбола · ${name} · ${when}`,
    html: `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6;color:#0d1221;">
<p><strong>🎟 Томбола · ${escapeHtml(name)} · ${escapeHtml(when)}</strong></p>
<p>Печеливш от уебинара си записа безплатната консултация (30 мин, водиш я ти).</p>
<p>Телефон: ${escapeHtml(phone)} · Имейл: ${escapeHtml(email)}</p>
<p>Линкът е в поканата му (стаята за томболата): <a href="${TOMBOLA_MEET}">${TOMBOLA_MEET}</a>. Влизаш в часа и го пускаш с „Admit“.</p>
</div>`,
    text: `🎟 Томбола · ${name} · ${when}\nТелефон: ${phone} · Имейл: ${email}\nЛинкът е в поканата му: ${TOMBOLA_MEET}`,
    attachments: [
      {
        filename: "sreshta.ics",
        content: Buffer.from(
          buildInviteIcs({
            uid: `tombola-own-${booking.id}@promarketing.pw`,
            sequence: 0,
            method: "REQUEST",
            startISO: startIso,
            minutes: TOMBOLA_MINUTI,
            summary: `🎟 Томбола · ${name} · 30 мин`,
            description: `Телефон: ${phone}\nИмейл: ${email}\nБезплатната консултация от томболата. Линкът е в поканата му: ${TOMBOLA_MEET}`,
            location: TOMBOLA_MEET,
            url: TOMBOLA_MEET,
            organizer: org,
            attendee: { name: "Ивайло", email: own },
            // Водиш я ти → заето време (не „свободно“ като копията на екипните срещи).
            transparent: false,
            alarmMinutes: 30,
          }),
          "utf8"
        ).toString("base64"),
        contentType: "text/calendar; charset=utf-8; method=REQUEST",
      },
    ],
  }).catch(() => null);

  await notifyOwnerBooking({
    actorName: "Томболата (/podaraci/konsultacia)",
    contactId: contact.contact_id,
    contactName: name,
    phone,
    email,
    business: null,
    note: `🎟 Безплатна консултация от томболата · 30 мин · водиш я ти. Линкът е в поканата му: ${TOMBOLA_MEET}`,
    scheduledAtIso: startIso,
    calendarInviteSent: true,
  }).catch(() => {});

  // Записът е от уебинара → кандидатура за офертата в Notifier (никога не чупи записа).
  await notifyOfferApplication({ name, phone, email });

  return { ok: true, when };
}

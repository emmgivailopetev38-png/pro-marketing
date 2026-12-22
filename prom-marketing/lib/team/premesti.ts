import "server-only";
import { createServiceClient } from "@/lib/supabase/service";
import { updateBooking } from "@/lib/crm/repository";
import { sameInstant } from "@/lib/crm/booking-status";
import { sendTelegram } from "@/lib/notifications/telegram";
import { sreshtaPremestena } from "@/lib/puls/sreshti";
import { loadCalendar, type CalendarData } from "./kalendar";
import { isLive, isTeamMeeting, type CalMeeting } from "./kalendar-rules";
import { canBookLate, fitsGrafikOrLate, freeSlots, grafikMessage, lateSlots, type Grafik } from "./grafik-rules";
import { tooEarly } from "./sreshti-zastapvane";
import { realEmail } from "./closer-calendar-rules";
import { sendCloserInvite, sendLeadInvite, sendOwnerInvite } from "./closer-calendar";
import { findContactByEmailOrPhone } from "./cancelled";
import { fmtSofia, sofiaLocalToIso } from "./time";
import type { TeamActor } from "./session";
import { isKonsultant } from "./types";

/**
 * „🕐 Премести“ на предстояща среща (30.11.2026 — Теодор премести среща за утре, а в /ekip
 * нямаше как): същият ред в bookings получава новия час, поканите се ОБНОВЯВАТ (същият UID,
 * sequence + 1) — при човека, при клоузъра и копието при Ивайло. Без нова среща и без CAPI.
 *
 * Кой мести: клоузърът — срещите, които води; сетърът, мениджърът и Ивайло — срещите на екипа
 * (същият кръг, който ги вижда в „📅 Календар“).
 */

/** Минималното предизвестие — като свободните часове под „Записах среща“. */
export const MOVE_LEAD_MINUTES = 30;
const MOVABLE = new Set(["accepted", "pending"]);

interface Ctx {
  data: CalendarData;
  m: CalMeeting;
  closer: { id: string; name: string; grafik: Grafik | null; email: string | null } | null;
}

async function context(actor: TeamActor, bookingId: string, now: Date): Promise<{ ok: true; ctx: Ctx } | { ok: false; error: string }> {
  const data = await loadCalendar(now, 2.1, 45, true);
  const m = data.meetings.find((x) => x.id === bookingId);
  if (!m) return { ok: false, error: "Срещата не е намерена (или вече е отменена) — опресни страницата." };
  const closerIds = new Set(data.closers.map((c) => c.id));
  if (actor.kind === "member") {
    const role = actor.member.role;
    // Консултантът само гледа — не мести срещи (30.11.2026).
    const may = isKonsultant(actor.member) ? false : role === "sales" ? m.closerId === actor.member.id : role === "setter" || role === "manager" ? isTeamMeeting(m, closerIds) : false;
    if (!may) return { ok: false, error: role === "sales" ? "Местиш само срещите, които водиш ти." : "Тази среща не е на екипа — мести я Ивайло." };
  }
  if (!MOVABLE.has(m.status)) return { ok: false, error: "Срещата вече има отбелязан изход (или не е активна) — опресни страницата." };
  const c = m.closerId ? data.closers.find((x) => x.id === m.closerId) ?? null : null;
  const member = c ? data.members.find((x) => x.id === c.id) ?? null : null;
  return { ok: true, ctx: { data, m, closer: c ? { id: c.id, name: c.name, grafik: c.grafik, email: member?.email ?? null } : null } };
}

/** Срещите, които пречат на същия водещ (без самата среща). */
function busyOf(ctx: Ctx) {
  return ctx.data.meetings
    .filter((x) => x.id !== ctx.m.id && isLive(x.status))
    .filter((x) => (ctx.m.closerId ? x.closerId === ctx.m.closerId : !x.closerId));
}

export interface MoveSlots {
  ok: boolean;
  error?: string;
  name?: string;
  whenIso?: string;
  closer?: string | null;
  /** има ли водещият график; без график — всеки час от 10:00, който не е зает */
  scheduled?: boolean;
  slots?: string[];
  /** 🌙 късните часове до 20:00 (делник, след графика) — само за сетър, мениджър и Ивайло (както при „Записах среща“) */
  late?: string[];
}

const allowLateFor = (actor: TeamActor) => canBookLate(actor.kind === "owner" ? "owner" : actor.member.role);

/** Свободните часове на водещия клоузър — за избора в „🕐 Премести“. */
export async function moveSlotsFor(actor: TeamActor, bookingId: string, now: Date = new Date()): Promise<MoveSlots> {
  const r = await context(actor, bookingId, now);
  if (!r.ok) return { ok: false, error: r.error };
  const { ctx } = r;
  const busy = busyOf(ctx).map((x) => ({ at: x.at, minutes: x.minutes }));
  return {
    ok: true,
    name: ctx.m.name,
    whenIso: ctx.m.at,
    closer: ctx.closer?.name ?? null,
    scheduled: !!ctx.closer?.grafik,
    slots: ctx.closer?.grafik ? freeSlots(ctx.closer.grafik, busy, now, { days: 7, limit: 16, minutes: ctx.m.minutes, leadMinutes: MOVE_LEAD_MINUTES }) : [],
    late:
      ctx.closer?.grafik && allowLateFor(actor)
        ? lateSlots(ctx.closer.grafik, busy, now, { days: 7, limit: 6, minutes: ctx.m.minutes, leadMinutes: MOVE_LEAD_MINUTES })
        : [],
  };
}

export interface MoveResult {
  ok: boolean;
  error?: string;
  message?: string;
}

export async function moveMeeting(actor: TeamActor, bookingId: string, local: string, now: Date = new Date()): Promise<MoveResult> {
  const r = await context(actor, bookingId, now);
  if (!r.ok) return { ok: false, error: r.error };
  const { ctx } = r;
  const { m, closer } = ctx;
  const iso = sofiaLocalToIso(local);
  if (!iso) return { ok: false, error: "Избери новия ден и час." };
  if (sameInstant(iso, m.at)) return { ok: false, error: "Това е същият час — избери друг." };
  if (new Date(iso).getTime() < now.getTime() + MOVE_LEAD_MINUTES * 60_000) {
    return { ok: false, error: `Новият час трябва да е поне ${MOVE_LEAD_MINUTES} минути напред.` };
  }
  if (tooEarly(iso)) return { ok: false, error: "Срещите са от 10:00 нататък — избери 10:00 или по-късно." };

  const busy = busyOf(ctx);
  // Клоузърът, който мести своя среща, може и извън графика си (както при „Записах среща“).
  const self = actor.kind === "member" && !!closer && actor.member.id === closer.id;
  // Сетърът, мениджърът и Ивайло — и в късните часове до 20:00 (същото правило като записването, #420).
  if (closer?.grafik && !self && !fitsGrafikOrLate(closer.grafik, iso, allowLateFor(actor), m.minutes)) {
    const slots = freeSlots(closer.grafik, busy.map((x) => ({ at: x.at, minutes: x.minutes })), now, { days: 7, limit: 6, minutes: m.minutes, leadMinutes: MOVE_LEAD_MINUTES });
    return { ok: false, error: grafikMessage(closer.name, iso, slots) };
  }
  const s = new Date(iso).getTime();
  const e = s + m.minutes * 60_000;
  const hit = busy.find((x) => {
    const bs = new Date(x.at).getTime();
    return bs < e && s < bs + Math.max(1, x.minutes) * 60_000;
  });
  if (hit) {
    return { ok: false, error: `В този час ${closer?.name ?? "Ивайло"} вече има среща с ${hit.name} (${fmtSofia(hit.at)}). Избери друг свободен час.` };
  }

  const sb = createServiceClient();
  const { data: before } = await sb.from("bookings").select("raw_payload, attendee_email").eq("id", m.id).maybeSingle();
  const raw0 = ((before?.raw_payload ?? {}) as Record<string, unknown>) ?? {};
  const oldIso = m.at;

  // Новият час + обновените покани (updateBooking → syncCloserInvite: същият UID, sequence + 1).
  const up = await updateBooking({ id: m.id, scheduled_at: iso });
  if (up.error) return { ok: false, error: `Не се премести: ${up.error}` };

  // Покана, която срещата още няма (напр. записана през Cal.com — там часът не се мести),
  // тръгва сега с новия час, за да го научат клоузърът, човекът и Ивайло.
  const leadEmail = realEmail((before?.attendee_email as string | null) ?? m.email);
  const viaCal = typeof raw0.cal_uid === "string" && !!raw0.cal_uid;
  if (!raw0.closer_invite && closer?.email) {
    await sendCloserInvite({ bookingId: m.id, recipient: { name: closer.name, email: closer.email }, leadInvited: !!leadEmail && (viaCal || !!raw0.lead_invite) }).catch(() => null);
  }
  if (!raw0.lead_invite && viaCal && leadEmail) await sendLeadInvite(m.id).catch(() => null);
  if (!raw0.owner_invite && closer) await sendOwnerInvite(m.id, { closerName: closer.name, bookedBy: m.bookedBy }).catch(() => null);

  // Кой реално има новия час в календара си.
  const { data: after } = await sb.from("bookings").select("raw_payload").eq("id", m.id).maybeSingle();
  const raw1 = ((after?.raw_payload ?? {}) as Record<string, unknown>) ?? {};
  const fresh = (k: string) => {
    const st = raw1[k] as { start?: string; cancelled_at?: string | null } | undefined;
    return !!st?.start && !st.cancelled_at && sameInstant(st.start, iso);
  };
  const got = [
    fresh("lead_invite") ? "човекът (на имейла си)" : null,
    fresh("closer_invite") ? (self ? "ти" : closer?.name ?? "клоузърът") : null,
    fresh("owner_invite") ? "Ивайло (копието)" : null,
  ].filter(Boolean) as string[];

  const contact = await findContactByEmailOrPhone(leadEmail, m.phone).catch(() => null);
  const title = `🕐 Срещата преместена: ${fmtSofia(oldIso)} → ${fmtSofia(iso)} (от ${actor.name})`;
  if (contact?.id) {
    await sb.from("contact_activities").insert({
      contact_id: contact.id,
      activity_type: "note",
      title,
      body: [
        closer ? `Води: ${closer.name}` : null,
        got.length ? `Обновена покана за новия час: ${got.join(", ")}.` : "Покана по имейл с новия час не е пращана — човекът го научава по телефона / Viber.",
        viaCal ? "Срещата беше записана през Cal.com — старото събитие там не се мести." : null,
      ]
        .filter(Boolean)
        .join("\n"),
      occurred_at: now.toISOString(),
      created_by: actor.name,
      metadata: { team: true, team_member_id: actor.member?.id ?? null, booking_id: m.id, moved_from: oldIso, moved_to: iso },
    });
  }

  if (actor.kind !== "owner") {
    const SITE = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://promarketing.pw").replace(/\/$/, "");
    const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    await sendTelegram(
      [
        `🕐 <b>${esc(actor.name)} премести среща</b>`,
        `${esc(m.name)}: ${esc(fmtSofia(oldIso))} → <b>${esc(fmtSofia(iso))}</b>`,
        closer ? `Води: ${esc(closer.name)}` : null,
        m.phone ? `📞 ${esc(m.phone)}` : null,
      ]
        .filter(Boolean)
        .join("\n"),
      {
        buttons: [{ text: "Календарът на екипа", url: `${SITE}/ekip/kalendar` }],
        puls: sreshtaPremestena({ ime: m.name, email: m.email, phone: m.phone, iso, otIso: oldIso, koy: `Премести я ${actor.name}${closer ? ` · води ${closer.name}` : ""}` }),
      }
    ).catch(() => false);
  }

  const parts = [`Срещата с ${m.name} е преместена за ${fmtSofia(iso)}.`];
  parts.push(got.length ? `Обновена покана получиха: ${got.join(", ")}.` : "");
  if (!fresh("lead_invite")) {
    parts.push(
      leadEmail
        ? "Човекът няма наша покана по имейл — кажи му новия час по телефона или Viber (напомнянето с новия час излиза в „💜 Съобщения за срещите“)."
        : "Човекът няма имейл — кажи му новия час по телефона или Viber (напомнянето с новия час излиза в „💜 Съобщения за срещите“)."
    );
  }
  if (viaCal) parts.push("Срещата беше през Cal.com — старото събитие от Cal.com може да остане в календарите; новият час е този.");
  return { ok: true, message: parts.filter(Boolean).join(" ") };
}

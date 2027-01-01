import "server-only";
import { upsertContactAndLog } from "@/lib/contacts/repository";
import { upsertBooking } from "@/lib/crm/repository";
import { sendCapiEvent, isCapiConfigured } from "@/lib/meta/conversions-api";
import { bezAvtomatiki } from "@/lib/leads/afiliat";
import { zakachiOtLink } from "@/lib/afiliat/zakachi";
import { assignContactToCloser, listClosers, meetUrlFor } from "./closer";
import { sendCloserInvite, sendLeadInvite, sendOwnerInvite } from "./closer-calendar";
import { CLOSER_MEETING_MINUTES } from "./closer-calendar-rules";
import { createServiceClient } from "@/lib/supabase/service";
import { chooseCloser } from "./closer-balans";
import { samoPriFiltar } from "./samo-pri-rules";
import { freeSlots, readGrafik } from "./grafik-rules";
import { loadCalendar, type CalendarData } from "./kalendar";
import { isLive } from "./kalendar-rules";
import { notifyOwnerBooking } from "./notify";
import { bezSledaOtUebinara, otKadeZapisa, zapisalDumi } from "./public-booking-rules";
import { kampaniaBelezhka, kampaniaOtAdres } from "./kampania-rules";
import { izvestiKlouzara } from "./izvestie-closer";
import { fmtSofia, isoToSofiaLocal, sofiaLocalToIso } from "./time";
import type { TeamMember } from "./types";

/**
 * Вторият календар на /booking (29.11.2026, Ивайло: „2 човека на час — при
 * Георги и при Тео да се записват срещи, след 12 до 18“).
 *
 * Георги (първият клоузър) е в Cal.com — неговият календар остава вграденият.
 * Другите клоузъри нямат Cal.com: часовете им идват от „🗓 Моят график“ в CRM-а,
 * минус техните записани срещи. Записването прави картон (или намира стария),
 * дава го на клоузъра, пише срещата и праща покани (.ics) до човека, до
 * клоузъра и до Ивайло — същите като при „Записах среща“ в /ekip.
 */

/** Колко преди срещата най-късно може да се запише — като Cal.com (минимално предизвестие 120 мин). */
export const LEAD_MINUTES = 120;
/** Среща без имейл: същият адрес като NO_EMAIL в app/ekip/actions.ts. Покана към него не тръгва (realEmail). */
const BEZ_IMEIL = "bez-imeil@promarketing.pw";
/** Жорката (Джордж Мандаджиев) — пръв след обяд при равен брой срещи (05.12.2026). */
const ZHORKA_SLUG = "dzhordzh-mandadzhiev";
const DAYS_AHEAD = 14;

export interface PublicCloser {
  id: string;
  /** само първото име — публично не показваме фамилии */
  name: string;
  slots: string[];
}

function firstName(m: Pick<TeamMember, "full_name">): string {
  return (m.full_name ?? "").trim().split(/\s+/)[0] || "Консултант";
}

/**
 * Всички клоузъри с график и имейл в CRM-а — за /razgovor (вкл. Георги).
 * Докато важи „всичко при един клоузър“ (samo-pri-rules.ts) — само той: сайтът показва
 * само неговите свободни часове и записва само при него.
 */
async function allBookableClosers(now: Date = new Date()): Promise<TeamMember[]> {
  const closers = await listClosers();
  return samoPriFiltar(
    closers.filter((m) => !!readGrafik(m.availability ?? null) && !!(m.email ?? "").trim()),
    now
  );
}

/** Клоузърите извън Cal.com, които имат график. Първият (Cal.com) не е тук — за /booking. */
async function bookableClosers(now: Date = new Date()): Promise<TeamMember[]> {
  const closers = await listClosers();
  return samoPriFiltar(
    closers.slice(1).filter((m) => !!readGrafik(m.availability ?? null) && !!(m.email ?? "").trim()),
    now
  );
}

/**
 * `all` взема и първия клоузър (Георги) — за /razgovor, където операторът се
 * избира от системата. `maxHours` реже слотовете напред (Стефчо, 29.11:
 * „да могат да запазват само за 72 ч напред максимум“).
 */
export async function publicCloserSlots(now: Date = new Date(), opts?: { all?: boolean; maxHours?: number }): Promise<PublicCloser[]> {
  const closers = opts?.all ? await allBookableClosers(now) : await bookableClosers(now);
  if (!closers.length) return [];
  const data = await loadCalendar(now, 0, DAYS_AHEAD + 1);
  return slotsOf(closers, data, now, opts?.maxHours);
}

/** Свободните часове на клоузърите по вече заредения календар. */
function slotsOf(closers: TeamMember[], data: CalendarData, now: Date, maxHours?: number): PublicCloser[] {
  const cut = maxHours ? now.getTime() + maxHours * 3_600_000 : null;
  return closers.map((m) => ({
    id: m.id,
    name: firstName(m),
    slots: freeSlots(
      readGrafik(m.availability ?? null),
      data.meetings
        .filter((x) => x.closerId === m.id && isLive(x.status))
        .map((x) => ({ at: x.at, minutes: Math.max(x.minutes, CLOSER_MEETING_MINUTES) })),
      now,
      { days: DAYS_AHEAD, limit: 200, minutes: CLOSER_MEETING_MINUTES, leadMinutes: LEAD_MINUTES }
    ).filter((s) => {
      if (!cut) return true;
      const iso = sofiaLocalToIso(s);
      return !!iso && new Date(iso).getTime() <= cut;
    }),
  }));
}

/** Часът е записан от афилиейт в профила му (/afiliat/sreshta, 30.12.2026), а не от самия човек. */
export interface ZapisalAfiliat {
  vid: "afiliat";
  id: string;
  ime: string;
  grad: string | null;
}

export interface PublicBookingInput {
  /** изборът на браузъра при равенство; празно = решава само сървърът */
  closerId: string;
  /** „2026-11-30T12:00“, София */
  slot: string;
  name: string;
  /** null = без имейл: срещата се записва, покана до човека не тръгва */
  email: string | null;
  phone: string;
  /** Готов картон: нов не се прави и бисквитката на афилиейт линка не се гледа. */
  contactId?: string;
  /** Кой записва; без него човекът се е записал сам от сайта. */
  zapisal?: ZapisalAfiliat;
  business?: string | null;
  note?: string | null;
  sourceUrl?: string | null;
  /** `?v=` от адреса — ключът на писмото, довело човека (11.12.2026). Влиза в `bookings.raw_payload.v`. */
  v?: string | null;
  fbp?: string | null;
  fbc?: string | null;
  ip?: string | null;
  userAgent?: string | null;
}

export type PublicBookingResult =
  | { ok: true; bookingId: string; when: string; closer: string; meetUrl: string | null; /** само при `zapisal`: тръгна ли поканата до човека */ pokana?: boolean }
  | { ok: false; error: string; code: "taken" | "invalid" | "server" };

export async function bookWithCloser(input: PublicBookingInput, now: Date = new Date()): Promise<PublicBookingResult> {
  const startIso = sofiaLocalToIso(input.slot);
  if (!startIso) return { ok: false, error: "Невалиден час.", code: "invalid" };

  const closers = await allBookableClosers(now);
  if (!closers.length) return { ok: false, error: "Този календар вече не приема записвания.", code: "invalid" };

  // Часът трябва да е свободен точно сега (някой може да го е взел, докато човекът попълва).
  // Календарът се зарежда от началото на седмицата — за броя срещи на всеки (балансът).
  const data = await loadCalendar(now, 7, DAYS_AHEAD + 1);
  const freeIds = slotsOf(closers, data, now)
    .filter((c) => c.slots.includes(input.slot))
    .map((c) => c.id);
  if (!freeIds.length) {
    return { ok: false, error: "Този час току-що беше зает. Избери друг.", code: "taken" };
  }

  const email = input.email?.trim().toLowerCase() || null;
  const name = input.name.trim();
  const phone = input.phone.trim();
  const business = (input.business ?? "").trim() || null;
  const note = (input.note ?? "").trim() || null;
  const when = fmtSofia(startIso);

  let contactId = input.contactId ?? null;
  if (!contactId) {
    const contact = await upsertContactAndLog({
      full_name: name,
      email,
      phone,
      company: business,
      source: "booking_site",
      initial_stage: "discovery",
      bump_stage_to: "discovery",
    });
    contactId = contact.contact_id;
    if (!contactId) return { ok: false, error: "Записът не мина. Опитай пак или звънни.", code: "server" };
    // Дошъл ли е през линк на афилиейт (/r/<код>): веднага след картона, преди избора на час.
    await zakachiOtLink(contactId);
  }

  // Кой води срещата решава сървърът (05.12.2026): старият му клоузър, ако е свободен;
  // иначе този с по-малко срещи през седмицата; при равни — изборът на браузъра (наслуки).
  const { data: owned } = await createServiceClient().from("contacts").select("owner_id, source").eq("id", contactId).maybeSingle();
  const chosenId = chooseCloser({
    freeIds,
    slot: input.slot,
    meetings: data.meetings.map((x) => ({ closerId: x.closerId, local: isoToSofiaLocal(x.at), status: x.status })),
    ownerId: (owned?.owner_id as string | null | undefined) ?? null,
    requestedId: input.closerId,
    afternoonFirstId: closers.find((m) => m.slug === ZHORKA_SLUG)?.id ?? null,
  });
  const closer = closers.find((m) => m.id === chosenId);
  if (!closer) return { ok: false, error: "Този час току-що беше зает. Избери друг.", code: "taken" };
  const meetUrl = meetUrlFor(closer, null);

  // Откъде дойде записът: /razgovor (уебинара), /prezentacia и /chas (линковете на партньорите),
  // /kampania (календарът на кампанията) или /booking.
  // Влиза в бележките и в поканите. Записал ли го е афилиейт, навсякъде пише той.
  const otKade = otKadeZapisa(input.sourceUrl);
  const otRazgovor = otKade === "/razgovor";
  const dumi = zapisalDumi(otKade, input.zapisal, closer.full_name);

  // Картонът е на клоузъра ПРЕДИ срещата — иначе записът я дава на клоузъра по подразбиране.
  await assignContactToCloser({
    contactId,
    closer,
    reason: `Среща на ${when} (${dumi.kak})`,
    createdBy: dumi.koi,
  }).catch(() => false);

  // Календарът на кампанията (/kampania, 01.01.2027): откъде е дошъл човекът — `?ot=` и utm_* от адреса.
  // Остава в срещата (raw_payload.kampania) и в бележката ѝ; вижда се в „Маркетинг“ на /ekip.
  const kampania = input.zapisal ? null : kampaniaOtAdres(input.sourceUrl);
  const notes = [note, dumi.belezhka, kampania ? kampaniaBelezhka(kampania) : null].filter(Boolean).join(" · ");
  const booking = await upsertBooking({
    // Без имейл общият ключ „manual:<час>:bez-imeil@…“ е един за всички: вторият човек в същия час
    // при другия консултант би презаписал срещата на първия. Затова ключът носи картона.
    ...(input.zapisal ? { cal_booking_id: `afiliat:${startIso.slice(0, 16)}:${contactId}`, booked_by: { id: `afiliat:${input.zapisal.id}`, name: dumi.koi } } : {}),
    attendee_name: name,
    attendee_email: email ?? BEZ_IMEIL,
    attendee_phone: phone,
    scheduled_at: startIso,
    duration_minutes: CLOSER_MEETING_MINUTES,
    status: "accepted",
    business: business ?? undefined,
    meeting_url: meetUrl ?? undefined,
    notes: input.zapisal ? bezSledaOtUebinara(notes) : notes,
    source: "booking",
    v: input.v ?? null,
    // само за записите от /kampania: останалите страници викат записа точно както досега
    ...(kampania ? { kampania } : {}),
    // При кой е — замразено в срещата (11.12.2026): и когато картонът е на друг (сетър), води я той.
    closer,
    closer_by: dumi.koi,
  });
  if (booking.error || !booking.id) return { ok: false, error: "Записът не мина. Опитай пак или звънни.", code: "server" };

  // Срещата отива в календара на клоузъра, на човека и на Ивайло (свободно време, за Fathom).
  // Трите пишат в raw_payload на срещата — един след друг (lib/team/po-red.ts), без да се трият.
  // Клоузърът научава и в CRM-а (15.12.2026: Петър Петров и Ivan Kolev чакаха, никой не влезе).
  const [closerInv, leadInv] = await Promise.all([
    sendCloserInvite({ bookingId: booking.id, why: dumi.kak, leadInvited: !!email, recipient: { name: closer.full_name, email: closer.email! } }).catch(() => null),
    email ? sendLeadInvite(booking.id, { vsl: otRazgovor ? "pari-s-ai" : null }).catch(() => null) : null,
    sendOwnerInvite(booking.id, { closerName: closer.full_name, bookedBy: dumi.zapisa }).catch(() => null),
  ]);
  // След поканите — за да каже вярно дали поканата за Google Календар е на имейла му.
  await izvestiKlouzara({
    bookingId: booking.id,
    closer: { id: closer.id, full_name: closer.full_name },
    zapisa: input.zapisal ? { kind: "afiliat", ime: input.zapisal.ime, grad: input.zapisal.grad, imeil: !!email } : { kind: "sait", otKade },
    ime: name,
    koga: when,
    telefon: phone,
    biznes: business,
    meet: meetUrl,
    pokana: !!closerInv?.ok,
  });

  await notifyOwnerBooking({
    actorName: dumi.actor,
    contactId,
    contactName: name,
    phone,
    email,
    business,
    note: [note, meetUrl ? `Meet: ${meetUrl}` : null, `📅 Календар: покани до ${closer.full_name}${email ? ", човека" : ""} и теб`].filter(Boolean).join("\n"),
    scheduledAtIso: startIso,
    calendarInviteSent: true,
  }).catch(() => {});

  // Същите три събития като при Cal.com, със същите id-та като в браузъра → Meta ги слива.
  // Вписаният на ръка от екипа („➕ Нов лийд“) или от афилиейт не е от реклама — към Meta от сървъра не отива нищо.
  if (!input.zapisal && isCapiConfigured() && !bezAvtomatiki((owned?.source as string | null | undefined) ?? null)) {
    const [fn, ...rest] = name.split(/\s+/);
    const uid = `crm_${booking.id}`;
    const user_data = {
      email,
      phone,
      firstName: fn,
      lastName: rest.join(" ") || null,
      external_id: uid,
      fbp: input.fbp ?? null,
      fbc: input.fbc ?? null,
      client_ip: input.ip ?? null,
      client_user_agent: input.userAgent ?? null,
    };
    const custom_data = { content_name: "Cal.com consultation", content_category: "lead", status: "accepted" };
    const events: Array<[string, string]> = [
      ["Schedule", `cal_sched_${uid}`],
      ["Lead", `cal_lead_${uid}`],
      ["CompleteRegistration", `cal_${uid}`],
    ];
    await Promise.all(
      events.map(([event_name, event_id]) =>
        sendCapiEvent({
          event_name,
          event_id,
          event_source_url: input.sourceUrl || `${process.env.NEXT_PUBLIC_SITE_URL ?? "https://promarketing.pw"}/booking`,
          action_source: "website",
          user_data,
          custom_data,
        }).catch(() => null)
      )
    );
  }

  return { ok: true, bookingId: booking.id, when, closer: firstName(closer), meetUrl, ...(input.zapisal ? { pokana: !!leadInv?.ok } : {}) };
}

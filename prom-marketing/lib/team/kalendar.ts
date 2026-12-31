import "server-only";
import { allRows } from "@/lib/supabase/all-rows";
import { createServiceClient } from "@/lib/supabase/service";
import { listMembers } from "./repository";
import { meetUrlFor } from "./closer";
import { sortClosers } from "./closer-rules";
import { CLOSER_MEETING_MINUTES } from "./closer-calendar-rules";
import { loadOwnedKontakti, sreshtaInfo, type OwnedIndex } from "./sreshta-kontakt";
import { feedToken, isLive, zaEkipa, type CalMeeting } from "./kalendar-rules";
import { HANGING_STATUSES } from "./visyashti-rules";
import { freeSlots, grafikPoDni, grafikRed, lateSlots, readGrafik, type Grafik } from "./grafik-rules";
import { readMeetingNotes } from "./sreshta-belezhki";
import { zapisaOt } from "./sreshta-closer-rules";
import { bukerNaSreshta } from "./sreshti-filtar-rules";
import { loadBukval, PRAZEN_BUKVAL } from "./bukval";
import { drugBukval } from "./bukval-rules";
import { loadZatvoreni, PRAZNI_ZATVORENI } from "./zatvoreni";
import type { TeamMember } from "./types";
import { samoPriOt } from "./samo-pri-rules";

/** Четенето за „📅 Календар“: срещите от −7 до +45 дни, всяка с водещия си и линка за Meet; историята назад — loadMeetingsBetween. */

export interface CalendarData {
  meetings: CalMeeting[];
  closers: Array<{ id: string; name: string; meetUrl: string | null; org: string; grafik: Grafik | null }>;
  /** сетърите с графика си — кога са на линия (звънят) */
  setters: Array<{ id: string; name: string; org: string; grafik: Grafik | null }>;
  members: TeamMember[];
}

const DAY = 86_400_000;

/** Кой я записа: booked_by → подписът „Записа: …“ (sreshta-closer-rules.ts) → Ели по гласовия вход. */
export function bookedByOf(raw: unknown): string | null {
  const ime = zapisaOt(raw);
  if (ime) return ime;
  const r = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  return r.source === "voice" || r.source === "voice_public" ? "Ели" : null;
}

/**
 * withHanging: и по-старите минали срещи без изход (accepted/pending) — без таван назад
 * (30.11.2026: висящите от 13.11, 17.11 и 23.11 не се виждаха никъде).
 */
/** Хората и картоните със собственик — четат се веднъж, когато една страница вика и календара, и историята. */
export interface KalendarObshti {
  members: Promise<TeamMember[]>;
  owned: Promise<OwnedIndex>;
}

export function kalendarObshti(): KalendarObshti {
  return { members: listMembers(), owned: loadOwnedKontakti(createServiceClient()) };
}

export async function loadCalendar(now: Date = new Date(), daysBack = 7, daysAhead = 45, withHanging = false, obshti?: KalendarObshti): Promise<CalendarData> {
  const sb = createServiceClient();
  const fromIso = new Date(now.getTime() - daysBack * DAY).toISOString();
  const [members, bookings, owned, older] = await Promise.all([
    obshti?.members ?? listMembers(),
    allRows<{
      id: string;
      attendee_name: string | null;
      attendee_phone: string | null;
      attendee_email: string | null;
      scheduled_at: string;
      status: string | null;
      business: string | null;
      meeting_url: string | null;
      recording_url: string | null;
      duration_minutes: number | null;
      raw_payload: unknown;
      cal_booking_id: string | null;
    }>((from, to) =>
      sb
        .from("bookings")
        .select("id, attendee_name, attendee_phone, attendee_email, scheduled_at, status, business, meeting_url, recording_url, duration_minutes, raw_payload, cal_booking_id")
        .gte("scheduled_at", fromIso)
        .lte("scheduled_at", new Date(now.getTime() + daysAhead * DAY).toISOString())
        .not("status", "in", "(cancelled,rejected)")
        .order("scheduled_at", { ascending: true })
        .order("id", { ascending: true })
        .range(from, to)
    ),
    obshti?.owned ?? loadOwnedKontakti(sb),
    withHanging
      ? sb
          .from("bookings")
          .select("id, attendee_name, attendee_phone, attendee_email, scheduled_at, status, business, meeting_url, recording_url, duration_minutes, raw_payload, cal_booking_id")
          .in("status", [...HANGING_STATUSES])
          .lt("scheduled_at", fromIso)
          .order("scheduled_at", { ascending: true })
          .limit(500)
      : Promise.resolve({ data: [] }),
  ]);
  const rows = [...((older.data ?? []) as typeof bookings.rows), ...bookings.rows];

  const closerList = sortClosers(members.filter((m) => m.active && m.role === "sales"));
  const defaultId = closerList[0]?.id ?? null;
  const meetings = await toCalMeetings(sb, rows, members, owned, defaultId);

  const today = now.toLocaleDateString("sv-SE", { timeZone: "Europe/Sofia" });
  return {
    meetings,
    setters: members
      .filter((m) => m.active && m.role === "setter")
      .map((m) => ({ id: m.id, name: m.full_name, org: (m.org ?? "").trim() || "promarketing", grafik: readGrafik(m.availability ?? null, today) })),
    closers: closerList.map((m) => ({
      id: m.id,
      name: m.full_name,
      meetUrl: meetUrlFor(m, defaultId),
      org: (m.org ?? "").trim() || "promarketing",
      grafik: readGrafik(m.availability ?? null, today),
    })),
    members,
  };
}

type BookingRed = {
  id: string;
  attendee_name: string | null;
  attendee_phone: string | null;
  attendee_email: string | null;
  scheduled_at: string;
  status: string | null;
  business: string | null;
  meeting_url: string | null;
  recording_url: string | null;
  duration_minutes: number | null;
  raw_payload: unknown;
  cal_booking_id: string | null;
};
const BOOKING_COLS = "id, attendee_name, attendee_phone, attendee_email, scheduled_at, status, business, meeting_url, recording_url, duration_minutes, raw_payload, cal_booking_id";

/** Редовете от bookings → срещите за календара (кой води, кой записа, Meet, запис, бележки). Преместените (moved_to) отпадат. */
async function toCalMeetings(
  sb: ReturnType<typeof createServiceClient>,
  rows: BookingRed[],
  members: TeamMember[],
  owned: Awaited<ReturnType<typeof loadOwnedKontakti>>,
  defaultId: string | null
): Promise<CalMeeting[]> {
  const byId = new Map(members.map((m) => [m.id, m]));
  // Кой води срещата и за кое е човекът (🏢 / 🎓) — едно правило с „💜 Срещите“ (sreshta-kontakt.ts):
  // замразеният в срещата клоузър, иначе собственикът на картона.
  const [info, bukvalIdx, zatvoreni] = await Promise.all([
    sreshtaInfo(
      sb,
      rows.map((b) => ({ id: b.id, phone: b.attendee_phone, email: b.attendee_email, raw_payload: b.raw_payload })),
      { index: owned, members }
    ),
    // 👤 Букна (лийдът) и ✅ Затворен — 18.12.2026, Сезер. Не гърмят календара, ако не се прочетат.
    loadBukval(sb, members).catch(() => PRAZEN_BUKVAL),
    loadZatvoreni(sb).catch(() => PRAZNI_ZATVORENI),
  ]);

  return rows
    .filter((b) => !(b.raw_payload && typeof b.raw_payload === "object" && (b.raw_payload as Record<string, unknown>).moved_to))
    .map((b) => {
      const e = (b.attendee_email ?? "").trim().toLowerCase();
      const i = info.get(b.id);
      // Замразеният клоузър остава и когато човекът вече не е клоузър (11.12.2026) —
      // ролята не се проверява пак тук; Meet линкът е неговият, ако го има в екипа.
      const closer = i?.closerId ? byId.get(i.closerId) ?? null : null;
      const isCloser = !!i?.closerId;
      const buker = bukerNaSreshta(
        b.raw_payload && typeof b.raw_payload === "object" ? (b.raw_payload as Record<string, unknown>) : null,
        b.cal_booking_id ?? null,
        members
      );
      const bi = bukvalIdx.zaSreshta(b.id);
      const drug = drugBukval(buker, bi?.liid ?? null);
      return {
        id: b.id,
        at: b.scheduled_at,
        minutes: b.duration_minutes && b.duration_minutes > 0 ? b.duration_minutes : CLOSER_MEETING_MINUTES,
        name: (b.attendee_name ?? "").trim() || "Без име",
        phone: b.attendee_phone,
        email: e && !/^(bez-imeil@promarketing\.pw|unknown@unknown)$/.test(e) ? e : null,
        business: b.business,
        status: String(b.status ?? ""),
        closerId: isCloser ? i!.closerId : null,
        closer: isCloser ? closer?.full_name ?? i!.closer : null,
        bookedBy: bookedByOf(b.raw_payload),
        bukerParam: buker.param,
        bukvalParam: drug?.param ?? null,
        bukval: drug?.ime ?? null,
        poredna: bi?.poredna ?? null,
        zatvoren: zatvoreni.poChovek(b.attendee_email, b.attendee_phone),
        meetUrl: (b.meeting_url ?? "").trim() || (closer ? meetUrlFor(closer, defaultId) : null),
        recording: b.recording_url,
        spodelen: zaEkipa(b.raw_payload),
        notes: readMeetingNotes(b.raw_payload),
        produkt: i?.produkt ?? null,
      };
    });
}

/**
 * „🗂 История на срещите“ (15.12.2026, Ивайло: „календара да виждам назад какво се случва“):
 * всички срещи в периода [fromIso, toIso) — и отменените, с изхода.
 */
export async function loadMeetingsBetween(fromIso: string, toIso: string, obshti?: KalendarObshti): Promise<{ meetings: CalMeeting[]; members: TeamMember[] }> {
  const sb = createServiceClient();
  const [members, bookings, owned] = await Promise.all([
    obshti?.members ?? listMembers(),
    allRows<BookingRed>((from, to) =>
      sb
        .from("bookings")
        .select(BOOKING_COLS)
        .gte("scheduled_at", fromIso)
        .lt("scheduled_at", toIso)
        .order("scheduled_at", { ascending: false })
        .order("id", { ascending: true })
        .range(from, to)
    ),
    obshti?.owned ?? loadOwnedKontakti(sb),
  ]);
  const closerList = sortClosers(members.filter((m) => m.active && m.role === "sales"));
  const meetings = await toCalMeetings(sb, bookings.rows, members, owned, closerList[0]?.id ?? null);
  return { meetings, members };
}

/** Денят (София) на първата среща в базата — докъде стига историята назад; null — няма срещи. */
export async function firstMeetingDay(): Promise<string | null> {
  const sb = createServiceClient();
  const { data } = await sb.from("bookings").select("scheduled_at").order("scheduled_at", { ascending: true }).limit(1).maybeSingle();
  const at = (data as { scheduled_at: string } | null)?.scheduled_at;
  return at ? new Date(at).toLocaleDateString("sv-SE", { timeZone: "Europe/Sofia" }) : null;
}

export interface CloserSlots {
  id: string;
  name: string;
  /** има ли график; без график — всеки свободен час от 10:00 */
  scheduled: boolean;
  /** следващите свободни часове („2026-11-27T18:00“, София) */
  slots: string[];
  /** 🌙 късните часове след графика до 20:00 (делник) — за сетъра, когато лийдът може само вечер */
  late: string[];
  /** „Вт 15.12 12–18 · Ср 16.12 ⛔ блокиран …“ — кога е на линия и кои дни е блокирал (15.12.2026, Рей) */
  grafik: string;
}

/** Свободните часове на клоузърите по графиците им — за „Записах среща“ и за отказа при зает час. */
export async function freeSlotsByCloser(now: Date = new Date(), onlyId?: string | null, limit = 10): Promise<CloserSlots[]> {
  const data = await loadCalendar(now, 0.1, 9);
  // Докато важи „всичко при един клоузър“ (samo-pri-rules.ts): под „Записах среща“ излизат само неговите часове.
  const closerIds = new Set(data.closers.map((c) => c.id));
  const samoId = onlyId ? null : samoPriOt(data.members.filter((m) => closerIds.has(m.id)), now)?.id ?? null;
  return data.closers
    .filter((c) => (onlyId ? c.id === onlyId : !samoId || c.id === samoId))
    .map((c) => {
      const busy = data.meetings.filter((m) => m.closerId === c.id && isLive(m.status)).map((m) => ({ at: m.at, minutes: m.minutes }));
      return {
        id: c.id,
        name: c.name,
        scheduled: !!c.grafik,
        slots: freeSlots(c.grafik, busy, now, { days: 7, limit }),
        late: lateSlots(c.grafik, busy, now, { days: 7, limit: 6 }),
        grafik: grafikRed(grafikPoDni(c.grafik, now, 7)),
      };
    });
}

/** Личният линк за абонамент на този човек (или на собственика — key „owner“). */
export function feedUrlFor(key: string): string | null {
  const secret = process.env.ADMIN_SESSION_SECRET ?? "";
  if (secret.length < 32) return null;
  const site = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://promarketing.pw").replace(/\/$/, "");
  return `${site}/api/ekip/kalendar/${feedToken(key, secret)}.ics`;
}

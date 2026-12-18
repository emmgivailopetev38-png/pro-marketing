/**
 * „📅 Календар“ на екипа — чистите правила (24.11.2026, Ивайло: „срещите и
 * календарите… супер лесно да си го слагат в графиците… моят календар, срещите,
 * къде ще са и Fathom“). Без база, за да се тестват.
 */
import { createHmac, timingSafeEqual } from "node:crypto";
import { dayKey } from "@/lib/contacts/followup";
import { hoursFor, hoursLabel, isLateSlot, type Grafik } from "./grafik-rules";
import { sofiaLocalToIso } from "./time";
import type { Produkt } from "@/lib/leads/produkt";
import { ishodNa, ISHOD_ZNAK, type Ishod } from "./ishod";
import { bukvalOtMen } from "./bukval-rules";

export interface CalMeeting {
  id: string;
  at: string;
  minutes: number;
  name: string;
  phone: string | null;
  email: string | null;
  business: string | null;
  status: string;
  /** клоузърът, който води (замразеният в срещата, иначе собственикът на картона); null = Ивайло */
  closerId: string | null;
  closer: string | null;
  /** кой е записал срещата: човек от екипа, „Ели“ или null (сайтът / Ивайло) */
  bookedBy: string | null;
  /**
   * Кой я букна — Buker.param от „💜 Срещите“ (sreshti-filtar-rules.ts): slug-ът на човека
   * или „ivailo“ / „sam“ / „eli“ / „ekip“. За „👤 Букнати от мен“ (15.12.2026).
   */
  bukerParam?: string | null;
  /**
   * Букналият ЛИЙДА, когато е друг човек от екипа (записал първата среща на човека) —
   * „👤 Букна: Сезер“ (18.12.2026, Сезер). Само за показване и „👤 Букнати от мен“, не за числата.
   */
  bukvalParam?: string | null;
  bukval?: string | null;
  /** коя поред е срещата на човека — „записа 2-рата среща: Джордж“ */
  poredna?: number | null;
  /** ✅ Затворен лийд (етап won) — чипът; razsrocheno → „📆 разсрочено“ */
  zatvoren?: import("./zatvoren-rules").ZatvorenChip | null;
  meetUrl: string | null;
  recording: string | null;
  /** Ивайло я е споделил с екипа за пример (bookings.raw_payload.za_ekipa, 07.12.2026) */
  spodelen?: boolean;
  /** 📝 бележките на екипа към срещата (raw_payload.team_notes, 07.12.2026) */
  notes?: import("./sreshta-belezhki").MeetingNote[];
  /** за кое е човекът — 🏢 AI автоматизации / 🎓 Програма (lib/leads/produkt.ts); null = не личи */
  produkt?: Produkt | null;
}

/**
 * „📚 Покажи на екипа“ (07.12.2026, Ивайло: „качи го в системата при селсовете да
 * видят и те“) — своя среща със запис, отворена за целия екип като пример.
 */
export function zaEkipa(raw: unknown): boolean {
  return !!raw && typeof raw === "object" && !Array.isArray(raw) && (raw as Record<string, unknown>).za_ekipa === true;
}

/** Учебните разговори: срещите на Ивайло (без клоузър), които е споделил с екипа. */
export function uchebniRazgovori<T extends Pick<CalMeeting, "closerId" | "spodelen">>(rows: T[]): T[] {
  return rows.filter((m) => m.spodelen === true && !m.closerId);
}

export type CalScope = "mine" | "all";

export interface CalViewer {
  kind: "owner" | "member";
  id: string | null;
  name: string;
  role: string;
}

/** Срещата е на екипа по продажбите (води я клоузър), не на Ивайло. */
export function isTeamMeeting(m: Pick<CalMeeting, "closerId">, closerIds: ReadonlySet<string>): boolean {
  return !!m.closerId && closerIds.has(m.closerId);
}

/**
 * Кои срещи вижда човекът: собственикът — всички (и своите); останалите — само
 * срещите на екипа. „Моите“: клоузърът — които води; сетърът — които е записал.
 */
export function visibleMeetings(all: CalMeeting[], viewer: CalViewer, scope: CalScope, closerIds: ReadonlySet<string>): CalMeeting[] {
  const team = viewer.kind === "owner" ? all : all.filter((m) => isTeamMeeting(m, closerIds));
  if (scope === "all" || viewer.kind === "owner") return team;
  const me = viewer.name.trim().toLowerCase();
  if (viewer.role === "sales") return team.filter((m) => m.closerId === viewer.id);
  // Сетърът: и следващите срещи на лийдовете, които е букнал (18.12.2026, Сезер — „завинаги мои“).
  if (viewer.role === "setter") return team.filter((m) => (m.bookedBy ?? "").trim().toLowerCase() === me || (m.bukval ?? "").trim().toLowerCase() === me);
  return team;
}

/**
 * „👤 Букнати от мен“ в Календара (15.12.2026, Сезер и Рей): само срещите, които гледащият
 * е записал — и (18.12.2026, Сезер) следващите срещи на лийдовете, които той е букнал. `moi` — Buker.param на гледащия (slug-ът му; за Ивайло „ivailo“). Белегът е
 * raw_payload.booked_by (от 09.12.2026) или подписът „Записа: <име>“ в бележката (от 16.09.2026).
 */
export function buknatiOtMen<T extends Pick<CalMeeting, "bukerParam" | "bukvalParam">>(rows: readonly T[], moi: string): T[] {
  return rows.filter((m) => bukvalOtMen(m, moi));
}

/** Изгледът по подразбиране: клоузърът гледа своите, останалите — целия екип. */
export function defaultScope(viewer: CalViewer): CalScope {
  return viewer.kind === "member" && viewer.role === "sales" ? "mine" : "all";
}

export interface DayGroup {
  day: string;
  meetings: CalMeeting[];
}

/** Срещите по дни (София), във възходящ ред. */
export function groupByDay(meetings: CalMeeting[]): DayGroup[] {
  const map = new Map<string, CalMeeting[]>();
  for (const m of [...meetings].sort((a, b) => a.at.localeCompare(b.at))) {
    const k = dayKey(m.at);
    map.set(k, [...(map.get(k) ?? []), m]);
  }
  return [...map.entries()].map(([day, list]) => ({ day, meetings: list }));
}

const LIVE = new Set(["accepted", "pending", "confirmed"]);
export function isLive(status: string): boolean {
  return LIVE.has(status);
}

/**
 * „🕐 Премести“ (30.11.2026, Теодор: срещата от 12:00 мина и бутонът изчезна): предстояща
 * среща или минала без отбелязан изход (статусът още accepted/pending — „проведена“ /
 * „не се яви“ сменят статуса). Новият час винаги е напред (≥ 30 мин, lib/team/premesti.ts).
 * От 30.11.2026 вечерта — без таван от 48 ч: висящите от 13.11 не се виждаха никъде.
 */
export function isMovable(status: string): boolean {
  return status === "accepted" || status === "pending";
}

// ── Какво се е случило (18.12.2026, Ивайло: „да мога да връщаме календарите и назад и да
// виждам назад какво се е случило“) — изходът на минала среща в календарните мрежи ──

export { ishodNa, ISHOD_ZNAK, ISHOD_DUMA, type Ishod } from "./ishod";

/** Срещата е свършила (началото + продължителността са минали). */
export function svarshila(m: Pick<CalMeeting, "at" | "minutes">, now: Date): boolean {
  return new Date(m.at).getTime() + Math.max(1, m.minutes) * 60_000 <= now.getTime();
}

/** Дните на мрежата: число — от днес напред (както досега); списък — точно тези дни. */
function dniOt(days: number | readonly string[], now: Date): string[] {
  if (typeof days !== "number") return [...days];
  const out: string[] = [];
  for (let i = 0; out.length < days && i < days + 2; i++) {
    const d = dayKey(new Date(now.getTime() + i * 86_400_000));
    if (!out.includes(d)) out.push(d);
  }
  return out;
}

export interface BusyDen {
  day: string;
  /** целият ден е минал — графикът не се показва, само какво се е случило */
  minal: boolean;
  slots: Array<{ closer: string; times: string[]; hours: string | null; role: "sales" | "setter" }>;
}

/**
 * Заетите часове на всеки клоузър по дни — за сетъра, преди да запише час. Минала среща
 * излиза с изхода си („10:00 ✅“), предстояща — само жива.
 * `hours`: кога е на линия по графика („18–21“); "" = не е на линия; null = няма график.
 */
export function busyByCloser(
  meetings: CalMeeting[],
  closers: Array<{ id: string; name: string; grafik?: Grafik | null; role?: "sales" | "setter" }>,
  now: Date,
  days: number | readonly string[] = 7
): BusyDen[] {
  const dnes = dayKey(now);
  return dniOt(days, now).map((day) => ({
    day,
    minal: day < dnes,
    slots: closers.map((c) => ({
      closer: c.name,
      hours: c.grafik ? hoursLabel(hoursFor(c.grafik, day)) : null,
      role: c.role ?? "sales",
      times: meetings
        .filter((m) => m.closerId === c.id && dayKey(m.at) === day && (svarshila(m, now) || isLive(m.status)))
        .sort((a, b) => a.at.localeCompare(b.at))
        .map((m) => {
          const t = new Date(m.at).toLocaleTimeString("bg-BG", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Sofia" });
          return svarshila(m, now) ? `${t} ${ISHOD_ZNAK[ishodNa(m.status)]}` : t;
        }),
    })),
  }));
}

// ── „🟢 Свободни часове“ — мрежата за сетъра (08.12.2026, Сезер: „в календара да мога да
// виждам кои са свободни часове, кои хора са в календара — календарът нищо не ми показва“) ──

/**
 * free = може да се запише · late = 🌙 късен час (само сетърът) · busy = има среща ·
 * off = не е на линия · past = мина · minala = мина и в нея имаше среща (с изхода ѝ, 18.12.2026)
 */
export type ChasSt = "free" | "late" | "busy" | "off" | "past" | "minala";

export interface ChasKletka {
  hour: number;
  st: ChasSt;
  /** стойността за „Записах среща“ („2026-12-09T14:00“, София) */
  local: string;
  /** при busy / minala: кой е в този час и за кое е */
  name?: string;
  produkt?: Produkt | null;
  /** при busy / minala: срещата — за „картонът →“ */
  id?: string;
  /** при minala: какво се е случило */
  ishod?: Ishod;
}

export interface SvobodniRed {
  id: string;
  name: string;
  /** има ли нагласен график; без график клетките са „off“ */
  scheduled: boolean;
  cells: ChasKletka[];
  /** колко свободни часа има този ден (без късните) */
  free: number;
}

export interface SvobodniMrezha {
  hours: number[];
  /** `minali` — колко срещи са минали в деня и с какъв изход (всяка среща веднъж) */
  days: Array<{ day: string; rows: SvobodniRed[]; minali: Record<Ishod, number> }>;
}

/**
 * Клоузър × ден × час за следващите дни: свободно, заето (с името на човека), късен час,
 * не е на линия. Същите правила като „Записах среща“: по графика, поне 30 мин напред,
 * а извън графика — само късният час в делник до 20:00.
 */
export function svobodniChasove(
  meetings: ReadonlyArray<Pick<CalMeeting, "at" | "minutes" | "name" | "status" | "closerId" | "produkt"> & { id?: string }>,
  closers: ReadonlyArray<{ id: string; name: string; grafik?: Grafik | null }>,
  now: Date,
  days: number | readonly string[] = 7,
  leadMinutes = 30
): SvobodniMrezha {
  const dayList = dniOt(days, now);
  const sClosar = meetings.filter((m) => m.closerId);
  const minStart = now.getTime() + leadMinutes * 60_000;
  // В един минал час може да има отменена и после друга среща — показва се тази, която се е състояла.
  const red = (m: { status: string }) => (ishodNa(m.status) === "otmenena" ? 1 : 0);

  const cell = (c: { id: string; grafik?: Grafik | null }, day: string, hour: number): ChasKletka => {
    const local = `${day}T${String(hour).padStart(2, "0")}:00`;
    const iso = sofiaLocalToIso(local);
    const s = iso ? new Date(iso).getTime() : NaN;
    const e = s + 3_600_000;
    const hits = sClosar.filter((m) => {
      if (m.closerId !== c.id) return false;
      const bs = new Date(m.at).getTime();
      return bs < e && s < bs + Math.max(1, m.minutes) * 60_000;
    });
    const hit = hits.find((m) => isLive(m.status) && !svarshila(m, now));
    if (hit) return { hour, st: "busy", local, name: hit.name, produkt: hit.produkt ?? null, id: hit.id };
    const mina = hits.filter((m) => svarshila(m, now)).sort((a, b) => red(a) - red(b))[0];
    if (mina) return { hour, st: "minala", local, name: mina.name, produkt: mina.produkt ?? null, id: mina.id, ishod: ishodNa(mina.status) };
    if (!iso || s < minStart) return { hour, st: "past", local };
    const g = c.grafik ?? null;
    if (!g) return { hour, st: "off", local };
    if (hoursFor(g, day).includes(hour)) return { hour, st: "free", local };
    if (isLateSlot(g, iso, 60)) return { hour, st: "late", local };
    return { hour, st: "off", local };
  };

  // Колоните: от най-ранния до най-късния час, в който някой е на линия, има късен час или среща (поне 10–19).
  let lo = 10;
  let hi = 19;
  const all = dayList.map((day) => ({
    day,
    rows: closers.map((c) => ({ c, cells: Array.from({ length: 24 }, (_, h) => cell(c, day, h)) })),
  }));
  for (const d of all) for (const r of d.rows) for (const k of r.cells) if (k.st === "free" || k.st === "busy" || k.st === "late" || k.st === "minala") {
    lo = Math.min(lo, k.hour);
    hi = Math.max(hi, k.hour);
  }
  const hours = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
  const ids = new Set(closers.map((c) => c.id));
  return {
    hours,
    days: all.map((d) => {
      const minali: Record<Ishod, number> = { doshal: 0, nedoshal: 0, otmenena: 0, bez: 0 };
      for (const m of sClosar) if (ids.has(m.closerId!) && dayKey(m.at) === d.day && svarshila(m, now)) minali[ishodNa(m.status)]++;
      return {
        day: d.day,
        minali,
        rows: d.rows.map(({ c, cells }) => {
          const shown = cells.filter((k) => k.hour >= lo && k.hour <= hi);
          return { id: c.id, name: c.name, scheduled: !!c.grafik, cells: shown, free: shown.filter((k) => k.st === "free").length };
        }),
      };
    }),
  };
}

// ── Личният линк за абонамент (без вход — календарните приложения нямат бисквитки) ──

function sig(key: string, secret: string): string {
  return createHmac("sha256", secret).update(`kalendar:${key}`).digest("hex").slice(0, 32);
}

/** `<id>.<подпис>` — личен и неотгатваем; важи, докато човекът е активен. */
export function feedToken(key: string, secret: string): string {
  return `${key}.${sig(key, secret)}`;
}

export function readFeedToken(token: string | null | undefined, secret: string): string | null {
  const t = (token ?? "").replace(/\.ics$/i, "");
  const i = t.lastIndexOf(".");
  if (i <= 0) return null;
  const key = t.slice(0, i);
  const got = Buffer.from(t.slice(i + 1));
  const want = Buffer.from(sig(key, secret));
  if (got.length !== want.length || !timingSafeEqual(got, want)) return null;
  return key;
}

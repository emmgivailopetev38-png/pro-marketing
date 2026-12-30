/**
 * „Напредък“ — числата на един човек от екипа (и на собственика), сметнати по
 * едни и същи правила за всекиго. Чисти функции, без база, за да се тестват.
 *
 * Източниците:
 *  - contact_activities — какво е натиснал човекът (created_by = името му);
 *  - bookings — кой е записал срещата („Записа: Димитър“ в raw_payload.notes)
 *    и какво е станало с нея (проведена, не се яви, предстои, отказана);
 *  - project_tasks — задачите му (през loadTasksFor);
 *  - contacts — кога се е появил лийдът, за скоростта до първото докосване.
 *
 * Няма измислени „цели“. Единствените сравнения са истински: с предходния
 * равен период и с другите хора.
 */
import { dayKey } from "@/lib/contacts/followup";
import {
  TOUCH_TYPES,
  deltaPct,
  normalizeActor,
  perDay,
  speedOf,
  workdaysBetween,
  type Actor,
  type SpeedStats,
} from "@/lib/crm/efektivnost";
import { bucketOf, type TaskLite } from "./tasks-rules";
import { readMeetingOutcome, type MeetingOutcomeRead } from "./izhodi-rules";
import type { TeamRole } from "./types";

// ── Входът ──────────────────────────────────────────────────────────────────

export interface NapredakActivity {
  contact_id: string;
  activity_type: string;
  occurred_at: string;
  /** кога е записана — при среща, записана днес за утре, това е „днес“ */
  created_at?: string | null;
  created_by: string | null;
  metadata?: Record<string, unknown> | null;
}

export interface NapredakBooking {
  id: string;
  status: string;
  scheduled_at: string;
  created_at: string;
  /** raw_payload.notes — тук стои подписът „Записа: <име>“ */
  notes: string | null;
  /**
   * Кой я записа — raw_payload.booked_by.name, иначе подписът (zapisaOt в
   * sreshta-closer-rules.ts, 11.12.2026). Подаден ли е — печели пред `notes`.
   */
  zapisa?: string | null;
  /** преместена на друг час (raw_payload.moved_to) — броят се води от новия ред */
  moved?: boolean;
  /**
   * Кой ВОДИ срещата — замразеният в нея клоузър (raw_payload.closer, 11.12.2026),
   * иначе името на водещия на картона (owner_id), по телефона или имейла на
   * записа. Без картон на човек от екипа → null (Ивайло).
   * До 24.11.2026 проведените/неявилите се се броеше само на този, който е
   * ЗАПИСАЛ срещата — клоузърът, който я води, виждаше 0 проведени.
   */
  closer?: string | null;
  /**
   * Изходът, отбелязан от водещия (raw_payload.outcome, иначе последната активност
   * meeting_outcome за срещата): closed · offered · dq · no_show · cancelled; „held“ = стария
   * бутон „✅ Проведена“ (до 02.12.2026). null — няма отбелязан изход (Cal.com, Ивайло от таблото…).
   */
  outcome?: MeetingOutcomeRead | null;
}

export interface NapredakLead {
  id: string;
  created_at: string;
}

/** Задачата, както идва от loadTasksFor — с името на изпълнителя, попълнено при четене. */
export interface NapredakTask extends TaskLite {
  assignee_name?: string | null;
}

export interface PersonRef {
  /** slug-ът на човека; собственикът е „ivailo“ (както в TeamActor) */
  key: string;
  name: string;
  role: TeamRole;
  kind: "owner" | "team";
  memberId: string | null;
}

export const OWNER_REF: PersonRef = { key: "ivailo", name: "Ивайло", role: "owner", kind: "owner", memberId: null };

export interface NapredakPool {
  activities: NapredakActivity[];
  leads: NapredakLead[];
  bookings: NapredakBooking[];
  /** team_members.full_name — всички, и спрените, за да се разпознаят старите записи */
  teamNames: string[];
}

// ── Периодът ────────────────────────────────────────────────────────────────

/** 1 = „Днес“ (от полунощ в София) — дневният отчет в края на деня (EOD). */
export const PERIODS = [1, 7, 30, 90] as const;
export type Period = (typeof PERIODS)[number];

/** „Днес“ / „7 дни“ — етикетът на бутона за периода. */
export function periodLabel(days: number): string {
  return days === 1 ? "Днес" : `${days} дни`;
}

/** Отместването на София спрямо UTC в минути за този момент (лято 180, зима 120). */
function sofiaOffsetMinutes(at: Date): number {
  const asTz = new Date(at.toLocaleString("en-US", { timeZone: "Europe/Sofia" }));
  const asUtc = new Date(at.toLocaleString("en-US", { timeZone: "UTC" }));
  return Math.round((asTz.getTime() - asUtc.getTime()) / 60_000);
}

/** Полунощ в София за деня на `now` — началото на „Днес“. */
export function sofiaDayStart(now: Date): Date {
  const key = dayKey(now);
  const noonUtc = new Date(`${key}T12:00:00Z`);
  return new Date(new Date(`${key}T00:00:00Z`).getTime() - sofiaOffsetMinutes(noonUtc) * 60_000);
}

/** `?d=30` → 30; всичко друго → подразбирането. */
export function parsePeriod(v: string | string[] | undefined | null, fallback: Period = 30): Period {
  const raw = Array.isArray(v) ? v[0] : v;
  const n = Number(raw);
  return (PERIODS as readonly number[]).includes(n) ? (n as Period) : fallback;
}

// ── Кога е свършена работата ────────────────────────────────────────────────

const ms = (iso: string): number => new Date(iso).getTime();

/**
 * Моментът на действието: по-ранното от „кога е станало“ и „кога е записано“.
 * Срещата, записана днес за утре, стои в картона с датата на срещата — но
 * работата (обаждането) е от днес. Обратното — стар разговор, въведен по-късно —
 * си остава на своя ден.
 */
export function actedAt(a: Pick<NapredakActivity, "occurred_at" | "created_at">): string {
  if (!a.created_at) return a.occurred_at;
  return ms(a.created_at) < ms(a.occurred_at) ? a.created_at : a.occurred_at;
}

export interface Window {
  from: Date;
  to: Date;
}

/** В прозореца: от включително, до включително. */
export function inWindow(iso: string, w: Window): boolean {
  const t = ms(iso);
  return t >= w.from.getTime() && t <= w.to.getTime();
}

// ── Кой го е направил ───────────────────────────────────────────────────────

export function actorOf(a: Pick<NapredakActivity, "created_by">, teamNames: string[]): Actor {
  return normalizeActor(a.created_by, teamNames);
}

export function isBy(actor: Actor, person: PersonRef): boolean {
  if (person.kind === "owner") return actor.kind === "owner";
  return actor.kind === "team" && actor.name.trim().toLowerCase() === person.name.trim().toLowerCase();
}

/** Активностите на всеки човек от списъка — един проход, без значение колко са хората. */
export function splitByPerson(activities: NapredakActivity[], persons: PersonRef[], teamNames: string[]): Map<string, NapredakActivity[]> {
  const out = new Map<string, NapredakActivity[]>();
  for (const p of persons) out.set(p.key, []);
  for (const a of activities) {
    const actor = actorOf(a, teamNames);
    if (actor.kind === "auto") continue;
    for (const p of persons) {
      if (isBy(actor, p)) out.get(p.key)?.push(a);
    }
  }
  return out;
}

const BOOKED_BY = /Записа:\s*([^·(\n]+)/u;

/**
 * Кой е записал срещата. Първо raw_payload.booked_by (`zapisa`, от 09.12.2026), после
 * подписът в бележката („… · Записа: Димитър“); всичко без тях — Cal.com, Хермес,
 * ръчно от телефона — е на Ивайло. Часът, запазен от партньор (/afiliat), не е на никого от екипа.
 */
export function bookedBy(b: Pick<NapredakBooking, "notes" | "zapisa">, teamNames: string[]): Actor {
  for (const ime of [b.zapisa ?? null, b.notes ? BOOKED_BY.exec(b.notes)?.[1] ?? null : null]) {
    if (!ime?.trim()) continue;
    const actor = normalizeActor(ime.trim(), teamNames);
    if (actor.kind !== "auto" || actor.name.startsWith("Афилиейт ")) return actor;
  }
  return { kind: "owner", name: "Ивайло" };
}

// ── Обажданията: какъв е бил изходът ────────────────────────────────────────

export type CallOutcome = "talked" | "no_answer" | "not_interested" | "wrong_number" | "dq" | "unknown";

/**
 * DQ — „неквалифициран“ (метриката на Рей, 24.11.2026): човекът вдигна и
 * говорихте, но не е за програмата (няма бюджет, не решава, търси работа…).
 * DQ % = DQ / вдигнали — колкото по-нисък, толкова по-точна е рекламата.
 */
export const DQ_OUTCOME = "dq";

/**
 * Единствените видове активности, които числата на /napredak гледат
 * (callStats, isTouch/isAction, escalationsOf, дневникът „kind: dnevnik“ —
 * той пише call / meeting / note / email_received). Базата чете само тях
 * (30.11.2026: 61 дни = 7 345 реда, от които нужни 3 977 — останалото са
 * email_sent, meta_lead, voice_*…, които тук никога не се броят). Нов вид,
 * който трябва да влезе в числата → добави го и тук.
 */
export const NAPREDAK_ACTIVITY_TYPES = [
  "call",
  "meeting",
  "meeting_outcome",
  "viber_sent",
  "note",
  "project_update",
  "task_done",
  "escalated",
  "email_received",
] as const;

/** Бутоните от опашката, след които е имало истински разговор, стигнал донякъде. */
export const TALKED_OUTCOMES = new Set(["callback", "talked", "will_call", "meeting", "handoff", "confirmed_webinar", "sent_to_webinar"]);

/**
 * Изходът от обаждането. Екипът натиска бутон и той стои в metadata.outcome;
 * старите записи на Ивайло са с друг речник (answered_*, voicemail), а
 * записът в дневника (kind = dnevnik) е разговор по определение. Обаждане без
 * никакъв изход е „неизвестно“ — не се брои нито за „говорихме“, нито за
 * „не вдигна“, за да не се измислят числа.
 */
export function callOutcome(a: Pick<NapredakActivity, "metadata">): CallOutcome {
  const m = a.metadata ?? {};
  if (m.kind === "dnevnik") return "talked";
  const o = typeof m.outcome === "string" ? m.outcome : "";
  if (!o) return "unknown";
  if (o === DQ_OUTCOME || m.dq === true) return "dq";
  if (TALKED_OUTCOMES.has(o) || o.startsWith("answered") || o.startsWith("callback")) return "talked";
  // „Спираме да звъним“ е последното „не вдигна“ — брои се като такова.
  if (o === "no_answer" || o === "voicemail" || o === "give_up") return "no_answer";
  // Напомнянето преди уебинара (30.11.2026): „Няма да дойде“ — вдигнал е, но отказва.
  if (o === "not_interested" || o === "declined_webinar") return "not_interested";
  if (o === "wrong_number") return "wrong_number";
  return "unknown";
}

export function isHandoff(a: Pick<NapredakActivity, "metadata">): boolean {
  const m = a.metadata ?? {};
  return m.outcome === "handoff" || m.handoff === true;
}

/** Готовото съобщение по Viber за среща — брои се като съобщение, не като обаждане. */
export function isBookingMessage(a: Pick<NapredakActivity, "activity_type" | "metadata">): boolean {
  return a.activity_type === "viber_sent" && a.metadata?.booking_msg === true;
}

/** Човек се е чул (или писал) с човек. */
export function isTouch(a: Pick<NapredakActivity, "activity_type" | "metadata">): boolean {
  return (TOUCH_TYPES as readonly string[]).includes(a.activity_type) && !isBookingMessage(a);
}

/** Активността „среща“, натисната от бутона „Записах среща“ — тя е и обаждане. */
function isBookedMeeting(a: Pick<NapredakActivity, "activity_type" | "metadata">): boolean {
  return a.activity_type === "meeting" && a.metadata?.outcome === "meeting";
}

/** Действията, които се виждат по дни: чувания, готови задачи, обновления по проекти. */
export function isAction(a: Pick<NapredakActivity, "activity_type" | "metadata">): boolean {
  return isTouch(a) || a.activity_type === "task_done" || a.activity_type === "project_update";
}

/**
 * „Върнат на Ивайло след 7 дни без отговор“ — пише го сутрешната проверка
 * (created_by „система“), не човекът. Чий е: на този от екипа, който е
 * звънял на картона ПРЕДИ връщането. Собственикът получава картона, не го
 * губи, затова за него е винаги нула.
 */
export function escalationsOf(all: NapredakActivity[], mine: NapredakActivity[], person: PersonRef, w: Window): number {
  if (person.kind !== "team") return 0;
  const touchedAt = new Map<string, number>();
  for (const a of mine) {
    if (!isTouch(a)) continue;
    const t = ms(actedAt(a));
    const prev = touchedAt.get(a.contact_id);
    if (prev === undefined || t < prev) touchedAt.set(a.contact_id, t);
  }
  let n = 0;
  for (const a of all) {
    if (a.activity_type !== "escalated") continue;
    const at = actedAt(a);
    if (!inWindow(at, w)) continue;
    const first = touchedAt.get(a.contact_id);
    if (first !== undefined && first < ms(at)) n += 1;
  }
  return n;
}

// ── Обем ────────────────────────────────────────────────────────────────────

export interface CallStats {
  /** опити за обаждане: активност call + „Записах среща“ (тя също е обаждане) */
  calls: number;
  /** callback / talked / handoff / meeting / дневник */
  talked: number;
  /** вдигнали: говорихме + „не се интересува“ + неквалифицирани (DQ) */
  reached: number;
  /** „🎓 Пратен на уебинара“ — брои се и в talked (вдигнал е) */
  sentToWebinar: number;
  noAnswer: number;
  notInterested: number;
  wrongNumber: number;
  /** неквалифицирани на разговора (DQ) */
  dq: number;
  /** проведени срещи, отбелязани от водещия като неквалифицирани (DQ) */
  meetingDq: number;
  /** проведени срещи, отбелязани от водещия („✅ Проведена“ или DQ) */
  meetingsHeld: number;
  /** обаждания без отбелязан изход */
  unknown: number;
  /** предадени на Ивайло */
  handoffs: number;
  /** активности „среща“ — записани от бутона или вписани в картона */
  meetingsLogged: number;
  /** готови съобщения по Viber за срещи */
  messages: number;
  /** други Viber съобщения */
  viber: number;
  notes: number;
  projectUpdates: number;
  /** следи „готова задача“ в картоните на клиентите */
  tasksLogged: number;
  /** записи в дневника */
  diary: number;
  /** различни хора, докоснати поне веднъж */
  people: number;
  /** върнати на Ивайло след 7 дни без отговор */
  escalated: number;
}

export function emptyCallStats(): CallStats {
  return {
    calls: 0,
    talked: 0,
    reached: 0,
    sentToWebinar: 0,
    noAnswer: 0,
    notInterested: 0,
    wrongNumber: 0,
    dq: 0,
    meetingDq: 0,
    meetingsHeld: 0,
    unknown: 0,
    handoffs: 0,
    meetingsLogged: 0,
    messages: 0,
    viber: 0,
    notes: 0,
    projectUpdates: 0,
    tasksLogged: 0,
    diary: 0,
    people: 0,
    escalated: 0,
  };
}

/**
 * Какво е свършил човекът по активностите му. Разбивката на обажданията се
 * събира до `calls`: не вдигна + не се интересува + грешен номер + говорихме +
 * без изход. Срещата от бутона „Записах среща“ е обаждане, което е стигнало
 * до среща — влиза и в `calls`, и в `talked`.
 */
export function callStats(acts: NapredakActivity[]): CallStats {
  const s = emptyCallStats();
  const people = new Set<string>();
  for (const a of acts) {
    if (a.metadata?.kind === "dnevnik") s.diary += 1;
    switch (a.activity_type) {
      case "call": {
        s.calls += 1;
        people.add(a.contact_id);
        const o = callOutcome(a);
        if (a.metadata?.outcome === "sent_to_webinar") s.sentToWebinar += 1;
        if (o === "talked") s.talked += 1;
        else if (o === "no_answer") s.noAnswer += 1;
        else if (o === "not_interested") s.notInterested += 1;
        else if (o === "wrong_number") s.wrongNumber += 1;
        else if (o === "dq") s.dq += 1;
        else s.unknown += 1;
        if (isHandoff(a)) s.handoffs += 1;
        break;
      }
      case "meeting_outcome": {
        // Водещият отбелязва минала среща: проведена (💰 затворена · 📄 оферта · 🚫 DQ; старото „✅ проведена“).
        const o = readMeetingOutcome(a.metadata?.outcome);
        // 🤝 „в преговори“ (16.12.2026) е проведена и квалифицирана: влиза в проведените, не в DQ.
        if (o === "closed" || o === "offered" || o === "negotiating" || o === "held" || o === DQ_OUTCOME) s.meetingsHeld += 1;
        if (o === DQ_OUTCOME) s.meetingDq += 1;
        break;
      }
      case "meeting": {
        s.meetingsLogged += 1;
        people.add(a.contact_id);
        if (isBookedMeeting(a)) {
          s.calls += 1;
          s.talked += 1;
        }
        break;
      }
      case "viber_sent": {
        if (isBookingMessage(a)) s.messages += 1;
        else {
          s.viber += 1;
          people.add(a.contact_id);
        }
        break;
      }
      case "note":
        s.notes += 1;
        break;
      case "project_update":
        s.projectUpdates += 1;
        break;
      case "task_done":
        s.tasksLogged += 1;
        break;
      default:
        break;
    }
  }
  s.reached = s.talked + s.notInterested + s.dq;
  s.people = people.size;
  return s;
}

// ── Срещите по bookings ─────────────────────────────────────────────────────

export interface MeetingStats {
  /** записани в периода (по created_at на записа) */
  booked: number;
  completed: number;
  noShow: number;
  upcoming: number;
  cancelled: number;
  /** минали, без никой да е отбелязал какво е станало */
  pastUnmarked: number;
  /** проведени / (проведени + не се явили) */
  showRate: number | null;
}

export function meetingStats(bookings: NapredakBooking[], now: Date): MeetingStats {
  const s: MeetingStats = { booked: 0, completed: 0, noShow: 0, upcoming: 0, cancelled: 0, pastUnmarked: 0, showRate: null };
  const nowMs = now.getTime();
  for (const b of bookings) {
    // Преместената среща е същата среща в друг час — новият ред я носи.
    // Иначе едно преместване излизаше като „записана + отказана“.
    if (b.moved) continue;
    s.booked += 1;
    switch (b.status) {
      case "completed":
        s.completed += 1;
        break;
      case "no_show":
        s.noShow += 1;
        break;
      case "cancelled":
      case "rejected":
        s.cancelled += 1;
        break;
      default:
        if (ms(b.scheduled_at) > nowMs) s.upcoming += 1;
        else s.pastUnmarked += 1;
    }
  }
  const decided = s.completed + s.noShow;
  s.showRate = decided === 0 ? null : Math.round((s.completed / decided) * 100);
  return s;
}

/** Срещите, които човекът ВОДИ (клоузърът на картона) — по часа на срещата, не по записа. */
export interface CloserStats {
  /** срещи с час в периода, които води */
  scheduled: number;
  /** проведени = затворени + оферта + в преговори + без оферта (DQ) + старите „✅ проведена“ без разбивка */
  held: number;
  /** 💰 затворени — сделка */
  closed: number;
  /** 📄 проведени, дадена оферта */
  offered: number;
  /** 🤝 проведени, в преговори: квалифициран, оферта още няма, предстои втори разговор (не е DQ) */
  negotiating: number;
  /** 🚫 проведени, без оферта (DQ) */
  dq: number;
  /** проведени без разбивка (стария бутон или отбелязани извън /ekip) */
  heldOther: number;
  noShow: number;
  /** всички отменени (от човека, от нас, от клоузъра) — не влизат в явяването */
  cancelled: number;
  /** ❌ от тях — отменени от клоузъра по негово решение */
  cancelledByCloser: number;
  pastUnmarked: number;
  /** с час след сега — независимо от периода */
  upcoming: number;
  /** дошли / (дошли + не дошли) */
  showRate: number | null;
}

export function isCloserOf(b: Pick<NapredakBooking, "closer">, person: PersonRef): boolean {
  if (person.kind === "owner") return !b.closer;
  return !!b.closer && b.closer.trim().toLowerCase() === person.name.trim().toLowerCase();
}

export function closerStats(bookings: NapredakBooking[], person: PersonRef, w: Window, now: Date): CloserStats {
  const s: CloserStats = { scheduled: 0, held: 0, closed: 0, offered: 0, negotiating: 0, dq: 0, heldOther: 0, noShow: 0, cancelled: 0, cancelledByCloser: 0, pastUnmarked: 0, upcoming: 0, showRate: null };
  const nowMs = now.getTime();
  for (const b of bookings) {
    if (b.moved || !isCloserOf(b, person)) continue;
    const at = ms(b.scheduled_at);
    const live = !["completed", "no_show", "cancelled", "rejected"].includes(b.status);
    if (at > nowMs) {
      if (live) s.upcoming += 1;
      continue;
    }
    if (!inWindow(b.scheduled_at, w)) continue;
    s.scheduled += 1;
    if (b.status === "completed") {
      s.held += 1;
      if (b.outcome === "closed") s.closed += 1;
      else if (b.outcome === "offered") s.offered += 1;
      else if (b.outcome === "negotiating") s.negotiating += 1;
      else if (b.outcome === "dq") s.dq += 1;
      else s.heldOther += 1;
    } else if (b.status === "no_show") s.noShow += 1;
    else if (b.status === "cancelled" || b.status === "rejected") {
      s.cancelled += 1;
      if (b.outcome === "cancelled") s.cancelledByCloser += 1;
    } else s.pastUnmarked += 1;
  }
  // Явяване = дошли / (дошли + не дошли). Отменените — и от клоузъра — не са нито едното: не влизат.
  const decided = s.held + s.noShow;
  s.showRate = decided === 0 ? null : Math.round((s.held / decided) * 100);
  return s;
}

/** Процент, закръглен; null при нула в знаменателя. */
export function ratePct(part: number, whole: number): number | null {
  return whole > 0 ? Math.round((part / whole) * 100) : null;
}

// ── Дневният отчет (EOD) ────────────────────────────────────────────────────

export interface DailyRow {
  day: string;
  calls: number;
  /** вдигнали */
  reached: number;
  /** записани срещи (от човека) */
  booked: number;
  /** срещи, които води: дошли / не дошли */
  held: number;
  noShow: number;
  /** неквалифицирани — на разговора и на срещата */
  dq: number;
  /** „🎓 Пратени на уебинара“ */
  sent: number;
}

/**
 * Последните `days` дни ден по ден (по София), най-новият отгоре — EOD
 * тракерът, който иска Рей: обаждания, вдигнали, записани, дошли, не дошли, DQ.
 */
export function dailyRows(args: {
  mine: NapredakActivity[];
  bookings: NapredakBooking[];
  person: PersonRef;
  teamNames: string[];
  now: Date;
  days?: number;
}): DailyRow[] {
  const days = args.days ?? 10;
  const rows = new Map<string, DailyRow>();
  const keys: string[] = [];
  for (let i = 0; i < days; i++) {
    const k = dayKey(new Date(args.now.getTime() - i * 86_400_000));
    if (!rows.has(k)) {
      rows.set(k, { day: k, calls: 0, reached: 0, booked: 0, held: 0, noShow: 0, dq: 0, sent: 0 });
      keys.push(k);
    }
  }
  for (const a of args.mine) {
    const r = rows.get(dayKey(actedAt(a)));
    if (!r) continue;
    const one = callStats([a]);
    r.calls += one.calls;
    r.reached += one.reached;
    r.dq += one.dq + one.meetingDq;
    r.sent += one.sentToWebinar;
  }
  for (const b of args.bookings) {
    if (b.moved) continue;
    const created = rows.get(dayKey(b.created_at));
    if (created && isBy(bookedBy(b, args.teamNames), args.person)) created.booked += 1;
    const held = rows.get(dayKey(b.scheduled_at));
    if (held && isCloserOf(b, args.person)) {
      if (b.status === "completed") held.held += 1;
      else if (b.status === "no_show") held.noShow += 1;
    }
  }
  return keys.map((k) => rows.get(k)!);
}

// ── Задачите ────────────────────────────────────────────────────────────────

export interface TaskStats {
  /** готови в периода (по done_at) */
  done: number;
  overdue: number;
  today: number;
  week: number;
  later: number;
  nodate: number;
  open: number;
}

export function tasksDoneBetween(tasks: Array<Pick<TaskLite, "status" | "done_at">>, w: Window): number {
  let n = 0;
  for (const t of tasks) {
    if (t.status !== "done" || !t.done_at) continue;
    if (inWindow(t.done_at, w)) n += 1;
  }
  return n;
}

/** Снимка на задачите сега + готовите за периода. */
export function taskStats(tasks: NapredakTask[], now: Date, w: Window): TaskStats {
  const s: TaskStats = { done: tasksDoneBetween(tasks, w), overdue: 0, today: 0, week: 0, later: 0, nodate: 0, open: 0 };
  for (const t of tasks) {
    const b = bucketOf(t, now);
    if (b === "done") continue;
    s[b] += 1;
    s.open += 1;
  }
  return s;
}

/**
 * Задачите на собственика: без изпълнител и без отговорник по проекта.
 * loadTasksFor попълва assignee_name „Ивайло“ точно в този случай; всичко
 * с име на човек от екипа е негово, дори assignee_id да е празен (наследено
 * от проекта).
 */
export function ownerTasksOf<T extends NapredakTask>(rows: T[]): T[] {
  return rows.filter((r) => !r.assignee_id && r.assignee_name === "Ивайло");
}

// ── Сглобяването за един човек ──────────────────────────────────────────────

export interface PeriodStats {
  volume: CallStats;
  meetings: MeetingStats;
  /** срещите, които човекът води (клоузърът на картона) */
  closer: CloserStats;
  speed: SpeedStats;
  tasksDone: number;
  /** говорихме / обаждания с отбелязан изход, в проценти */
  talkedPct: number | null;
  /** колко разговора („говорихме“) за една записана среща */
  perMeeting: number | null;
  /** вдигнали / обаждания с отбелязан изход */
  reachedPct: number | null;
  /** записани срещи / вдигнали — booking rate */
  bookingRate: number | null;
  /** DQ на разговора / вдигнали */
  dqPct: number | null;
  /** DQ на срещата / проведени (от водещия) */
  meetingDqPct: number | null;
}

export type DeltaKey = "calls" | "talked" | "meetings" | "people" | "tasksDone" | "messages" | "projectUpdates";

export interface PersonNapredak {
  person: PersonRef;
  cur: PeriodStats;
  prev: PeriodStats;
  deltas: Record<DeltaKey, number | null>;
  tasks: TaskStats;
  perDay: Array<{ day: string; n: number }>;
  /** последните 10 дни ден по ден — EOD */
  daily: DailyRow[];
  insights: string[];
}

export interface AggregateContext {
  days: number;
  now: Date;
}

export function windowsFor(ctx: AggregateContext): { cur: Window; prev: Window } {
  if (ctx.days === 1) {
    // „Днес“ = от полунощ в София до сега; предходният — вчера, цял ден.
    const from = sofiaDayStart(ctx.now);
    const prevFrom = sofiaDayStart(new Date(from.getTime() - 3_600_000));
    return { cur: { from, to: ctx.now }, prev: { from: prevFrom, to: new Date(from.getTime() - 1) } };
  }
  const from = new Date(ctx.now.getTime() - ctx.days * 86_400_000);
  const prevFrom = new Date(from.getTime() - ctx.days * 86_400_000);
  // Предходният период свършва миг преди да започне текущият.
  return { cur: { from, to: ctx.now }, prev: { from: prevFrom, to: new Date(from.getTime() - 1) } };
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function periodStats(args: {
  mine: NapredakActivity[];
  all: NapredakActivity[];
  person: PersonRef;
  bookings: NapredakBooking[];
  leads: NapredakLead[];
  tasks: NapredakTask[];
  teamNames: string[];
  w: Window;
  now: Date;
}): PeriodStats {
  const { w } = args;
  const acts = args.mine.filter((a) => inWindow(actedAt(a), w));
  const volume = callStats(acts);
  volume.escalated = escalationsOf(args.all, args.mine, args.person, w);

  const booked = args.bookings.filter((b) => inWindow(b.created_at, w) && isBy(bookedBy(b, args.teamNames), args.person));
  const meetings = meetingStats(booked, args.now);

  // Първото МОЕ докосване на всеки лийд — където и да е във времето, за да
  // не изчезне лийд от края на периода, чуван ден по-късно.
  const firstTouch = new Map<string, string>();
  for (const a of args.mine) {
    if (!isTouch(a)) continue;
    const t = actedAt(a);
    const prev = firstTouch.get(a.contact_id);
    if (!prev || ms(t) < ms(prev)) firstTouch.set(a.contact_id, t);
  }
  const leads = args.leads.filter((l) => inWindow(l.created_at, w));
  const speed = speedOf(
    leads.map((l) => ({ id: l.id, stage: "lead", created_at: l.created_at, updated_at: l.created_at, deal_value_eur: null, next_followup_at: null, last_heard_from_at: null })),
    firstTouch
  );

  const known = volume.calls - volume.unknown;
  const closer = closerStats(args.bookings, args.person, w, args.now);
  return {
    volume,
    meetings,
    closer,
    speed,
    tasksDone: tasksDoneBetween(args.tasks, w),
    talkedPct: known === 0 ? null : Math.round((volume.talked / known) * 100),
    perMeeting: meetings.booked === 0 || volume.talked === 0 ? null : round1(volume.talked / meetings.booked),
    reachedPct: ratePct(volume.reached, known),
    bookingRate: ratePct(meetings.booked, volume.reached),
    dqPct: ratePct(volume.dq, volume.reached),
    meetingDqPct: ratePct(volume.meetingDq, Math.max(volume.meetingsHeld, closer.held)),
  };
}

/** Числата на един човек за периода и за предходния равен период. */
export function personNapredak(pool: NapredakPool, person: PersonRef, mine: NapredakActivity[], tasks: NapredakTask[], ctx: AggregateContext): PersonNapredak {
  const { cur, prev } = windowsFor(ctx);
  const base = { mine, all: pool.activities, person, bookings: pool.bookings, leads: pool.leads, tasks, teamNames: pool.teamNames, now: ctx.now };
  const curStats = periodStats({ ...base, w: cur });
  const prevStats = periodStats({ ...base, w: prev });

  const actions = mine
    .filter((a) => isAction(a))
    .map((a) => ({ ...a, occurred_at: actedAt(a) }))
    .filter((a) => inWindow(a.occurred_at, cur));

  const out: PersonNapredak = {
    person,
    cur: curStats,
    prev: prevStats,
    deltas: {
      calls: deltaPct(curStats.volume.calls, prevStats.volume.calls),
      talked: deltaPct(curStats.volume.talked, prevStats.volume.talked),
      meetings: deltaPct(curStats.meetings.booked, prevStats.meetings.booked),
      people: deltaPct(curStats.volume.people, prevStats.volume.people),
      tasksDone: deltaPct(curStats.tasksDone, prevStats.tasksDone),
      messages: deltaPct(curStats.volume.messages, prevStats.volume.messages),
      projectUpdates: deltaPct(curStats.volume.projectUpdates, prevStats.volume.projectUpdates),
    },
    tasks: taskStats(tasks, ctx.now, cur),
    perDay: perDay(actions, cur.from, cur.to),
    daily: dailyRows({ mine, bookings: pool.bookings, person, teamNames: pool.teamNames, now: ctx.now }),
    insights: [],
  };
  out.insights = insightsFor(out);
  return out;
}

// ── Сравнението с екипа ─────────────────────────────────────────────────────

export interface TeamRow {
  person: PersonRef;
  calls: number;
  talked: number;
  /** вдигнали (говорихме + не се интересува + DQ) */
  reached: number;
  meetings: number;
  showRate: number | null;
  /** срещи, които води: дошли / явяване */
  held: number;
  closerShowRate: number | null;
  /** неквалифицирани (разговор + среща) и DQ % от вдигналите */
  dq: number;
  dqPct: number | null;
  medianMinutes: number | null;
  people: number;
  tasksDone: number;
  tasksOverdue: number;
  projectUpdates: number;
}

export type TeamAverage = Omit<TeamRow, "person">;

export function teamRowOf(p: PersonNapredak): TeamRow {
  return {
    person: p.person,
    calls: p.cur.volume.calls,
    talked: p.cur.volume.talked,
    reached: p.cur.volume.reached,
    meetings: p.cur.meetings.booked,
    showRate: p.cur.meetings.showRate,
    held: p.cur.closer.held,
    closerShowRate: p.cur.closer.showRate,
    dq: p.cur.volume.dq + p.cur.volume.meetingDq,
    dqPct: p.cur.dqPct,
    medianMinutes: p.cur.speed.medianMinutes,
    people: p.cur.volume.people,
    tasksDone: p.cur.tasksDone,
    tasksOverdue: p.tasks.overdue,
    projectUpdates: p.cur.volume.projectUpdates,
  };
}

function hasWork(r: TeamRow): boolean {
  return r.calls + r.meetings + r.held + r.tasksDone + r.projectUpdates + r.people > 0;
}

/**
 * Средното по хората, които изобщо са работили в периода — човек без нито
 * едно действие не сваля средното на другите. Явяемост и скорост се
 * усредняват само по тези, които ги имат.
 */
export function teamAverage(rows: TeamRow[]): TeamAverage | null {
  const active = rows.filter(hasWork);
  if (active.length === 0) return null;
  const mean = (pick: (r: TeamRow) => number | null): number | null => {
    const vals = active.map(pick).filter((v): v is number => v !== null);
    return vals.length === 0 ? null : round1(vals.reduce((s, v) => s + v, 0) / vals.length);
  };
  return {
    calls: mean((r) => r.calls) ?? 0,
    talked: mean((r) => r.talked) ?? 0,
    reached: mean((r) => r.reached) ?? 0,
    meetings: mean((r) => r.meetings) ?? 0,
    showRate: mean((r) => r.showRate),
    held: mean((r) => r.held) ?? 0,
    closerShowRate: mean((r) => r.closerShowRate),
    dq: mean((r) => r.dq) ?? 0,
    dqPct: mean((r) => r.dqPct),
    medianMinutes: mean((r) => r.medianMinutes),
    people: mean((r) => r.people) ?? 0,
    tasksDone: mean((r) => r.tasksDone) ?? 0,
    tasksOverdue: mean((r) => r.tasksOverdue) ?? 0,
    projectUpdates: mean((r) => r.projectUpdates) ?? 0,
  };
}

// ── Всички наведнъж ─────────────────────────────────────────────────────────

export interface NapredakAll {
  days: number;
  from: string;
  to: string;
  workdays: number;
  people: PersonNapredak[];
  team: TeamRow[];
  average: TeamAverage | null;
}

/** Таблото на един човек: неговите числа + всички в сравнението. */
export interface NapredakData {
  days: number;
  from: string;
  to: string;
  workdays: number;
  me: PersonNapredak;
  team: TeamRow[];
  average: TeamAverage | null;
  /** кои хора има — за превключвателя на собственика */
  people: PersonRef[];
}

export function aggregateAll(pool: NapredakPool, persons: PersonRef[], tasksByKey: Map<string, NapredakTask[]>, ctx: AggregateContext): NapredakAll {
  const { cur } = windowsFor(ctx);
  const split = splitByPerson(pool.activities, persons, pool.teamNames);
  const people = persons.map((p) => personNapredak(pool, p, split.get(p.key) ?? [], tasksByKey.get(p.key) ?? [], ctx));
  const team = people.map(teamRowOf);
  return {
    days: ctx.days,
    from: cur.from.toISOString(),
    to: cur.to.toISOString(),
    workdays: workdaysBetween(cur.from, cur.to),
    people,
    team,
    average: teamAverage(team),
  };
}

export function dataFor(all: NapredakAll, key: string): NapredakData | null {
  const me = all.people.find((p) => p.person.key === key);
  if (!me) return null;
  return {
    days: all.days,
    from: all.from,
    to: all.to,
    workdays: all.workdays,
    me,
    team: all.team,
    average: all.average,
    people: all.people.map((p) => p.person),
  };
}

// ── Изводите: прости правила върху истинските числа ────────────────────────

/** Минути → „34 мин“ / „5 ч 20 мин“ / „2 дни“. */
export function humanMinutes(minutes: number | null): string {
  if (minutes === null) return "—";
  if (minutes < 60) return `${minutes} мин`;
  if (minutes < 1440) {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return m ? `${h} ч ${m} мин` : `${h} ч`;
  }
  const d = Math.round(minutes / 1440);
  return d === 1 ? "1 ден" : `${d} дни`;
}

export function fmtNum(n: number): string {
  return n.toLocaleString("bg-BG", { maximumFractionDigits: 1 });
}

/** „1 среща“ / „3 срещи“ — за изреченията. */
export function plural(n: number, one: string, many: string): string {
  return `${fmtNum(n)} ${n === 1 ? one : many}`;
}

export function insightsFor(p: PersonNapredak): string[] {
  const out: string[] = [];
  const { cur, prev, tasks } = p;
  const v = cur.volume;
  const nothing =
    v.calls + v.people + cur.meetings.booked + cur.closer.scheduled + cur.closer.upcoming + cur.tasksDone + v.projectUpdates + v.notes + v.messages === 0;
  if (nothing) {
    out.push("Още няма записани действия за този период.");
    if (tasks.overdue > 0) out.push(`${plural(tasks.overdue, "просрочена задача", "просрочени задачи")}.`);
    return out;
  }

  // Колко разговора за една среща — само когато има и двете и има смисъл (≥ 1).
  if (cur.perMeeting !== null && cur.perMeeting >= 1) {
    const now = plural(cur.perMeeting, "разговор", "разговора");
    const before = prev.perMeeting !== null && prev.perMeeting >= 1 ? `; миналия период бяха ${fmtNum(prev.perMeeting)}` : "";
    out.push(`За 1 среща ти трябват ${now}${before}.`);
  }

  // Вдигнали → среща: истинската конверсия на разговорите.
  if (v.notInterested > 0 && cur.meetings.booked > 0 && v.reached >= cur.meetings.booked) {
    out.push(`От ${plural(v.reached, "вдигнал", "вдигнали")} ${cur.meetings.booked} записаха среща (${Math.round((cur.meetings.booked / v.reached) * 100)}%).`);
  }

  // Говорихме / обаждания — по обажданията с отбелязан изход.
  const known = v.calls - v.unknown;
  if (cur.talkedPct !== null && known >= 5) {
    const before = prev.talkedPct !== null ? ` Миналия период: ${prev.talkedPct}%.` : "";
    out.push(`Говорихме в ${cur.talkedPct}% от обажданията (${v.talked} от ${known}).${before}`);
  }

  if (v.calls > 0 && p.deltas.calls !== null && Math.abs(p.deltas.calls) >= 15) {
    const dir = p.deltas.calls > 0 ? "повече" : "по-малко";
    out.push(`Обажданията са с ${Math.abs(p.deltas.calls)}% ${dir} от предходния период (${v.calls} срещу ${prev.volume.calls}).`);
  }

  if (cur.speed.medianMinutes !== null) {
    const before = prev.speed.medianMinutes !== null ? ` Миналия период: ${humanMinutes(prev.speed.medianMinutes)}.` : "";
    out.push(`Средно стигаш до новия лийд за ${humanMinutes(cur.speed.medianMinutes)}.${before}`);
  }

  if (cur.meetings.showRate !== null) {
    out.push(`Явяемост на записаните от теб: ${cur.meetings.showRate}% — ${cur.meetings.completed} проведени, ${cur.meetings.noShow} не се явиха.`);
  }
  if (cur.closer.scheduled > 0) {
    out.push(
      `Срещи, които водиш: ${cur.closer.held} проведени (💰 ${cur.closer.closed} затворени, 📄 ${cur.closer.offered} с оферта, 🚫 ${cur.closer.dq} без оферта), ${cur.closer.noShow} не дошли${cur.closer.cancelledByCloser > 0 ? `, ${cur.closer.cancelledByCloser} отменени от теб` : ""}${cur.closer.showRate !== null ? ` (явяване ${cur.closer.showRate}%)` : ""}${
        cur.closer.pastUnmarked > 0 ? `, ${cur.closer.pastUnmarked} без отбелязан изход` : ""
      }.`
    );
  }
  if (cur.closer.upcoming > 0) out.push(`Предстоящи срещи, които водиш: ${cur.closer.upcoming}.`);
  if (v.dq + v.meetingDq > 0) {
    const parts = [
      v.dq > 0 ? `${v.dq} на разговора${cur.dqPct !== null ? ` (${cur.dqPct}% от вдигналите)` : ""}` : null,
      v.meetingDq > 0 ? `${v.meetingDq} на срещата${cur.meetingDqPct !== null ? ` (${cur.meetingDqPct}% от проведените)` : ""}` : null,
    ].filter(Boolean);
    out.push(`Неквалифицирани (DQ): ${parts.join(", ")}.`);
  }
  // Предстоящите се виждат в панела „Срещи“; тук само това, което иска действие.
  if (cur.meetings.pastUnmarked > 0) {
    out.push(`${plural(cur.meetings.pastUnmarked, "минала среща", "минали срещи")} без отбелязан изход — проведена или не се яви?`);
  }

  if (v.handoffs > 0) out.push(`${plural(v.handoffs, "човек е предаден", "души са предадени")} на Ивайло.`);
  if (v.escalated > 0) out.push(`${plural(v.escalated, "лийд е върнат", "лийда са върнати")} на Ивайло след 7 дни без отговор.`);

  if (tasks.overdue > 0) out.push(`${plural(tasks.overdue, "просрочена задача", "просрочени задачи")}.`);
  else if (tasks.today > 0) out.push(`Няма просрочени задачи; ${tasks.today} за днес.`);
  if (cur.tasksDone > 0 && p.deltas.tasksDone !== null && p.deltas.tasksDone !== 0) {
    out.push(`${plural(cur.tasksDone, "готова задача", "готови задачи")}; миналия период ${prev.tasksDone}.`);
  }
  if (v.projectUpdates > 0) {
    const before = prev.volume.projectUpdates > 0 ? `; миналия период ${prev.volume.projectUpdates}` : "";
    out.push(`${plural(v.projectUpdates, "обновление по проект", "обновления по проекти")}${before}.`);
  }
  if (v.messages > 0) out.push(`${plural(v.messages, "съобщение по Viber за среща", "съобщения по Viber за срещи")}.`);

  return out;
}

/** Само за спарклайна: събота и неделя се оцветяват различно. */
export function isWeekend(day: string): boolean {
  return [0, 6].includes(new Date(`${day}T12:00:00Z`).getUTCDay());
}

/** Днешният ключ — за да се маркира последната колона. */
export function todayKey(now: Date = new Date()): string {
  return dayKey(now);
}

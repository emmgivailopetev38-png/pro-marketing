/**
 * Записите от срещите — чистите правила (10.11.2026).
 * Ивайло: „Георги след всеки разговор да добавя линковете от записаните срещи, за да ги анализираме после —
 * бутон, място, напомняне след всяка среща и задача в системата.“
 * Без база и без мрежа — тестват се (zapisi-rules.test.ts).
 */

/** Срещата по подразбиране е 60 минути (sreshti-45-minuti, от 20.12.2026). */
export const DEFAULT_MEETING_MIN = 60;
/** Първото напомняне — 10 минути след края на срещата. */
export const FIRST_REMINDER_AFTER_MIN = 10;
/** После — на всеки 3 часа, докато линкът не влезе. */
export const REMIND_EVERY_MIN = 180;
/** Колко назад гледаме (по-старите вече не се гонят). */
export const DAYS_BACK = 7;
/** Напомняме само в будни часове (софийско време). */
export const REMIND_FROM_HOUR = 9;
export const REMIND_TO_HOUR = 21;

const DONE = new Set(["cancelled", "rejected", "no_show"]);

export interface ZapisBooking {
  id: string;
  scheduled_at: string;
  duration_minutes?: number | null;
  status: string | null;
  recording_url?: string | null;
  recording_reminders?: number | null;
  recording_reminded_at?: string | null;
  /** raw_payload.recording_skip — от бележката: „не се яви“ / „отложихме“, записът не се иска (15.12.2026) */
  recording_skip?: unknown;
  raw_payload?: Record<string, unknown> | null;
}

/** Маркерът в описанието на задачата — по него задачата се намира и се затваря, когато линкът влезе. */
export function taskMark(bookingId: string): string {
  return `[zapis:${bookingId}]`;
}

/** Линкът към записа: само http(s), без интервали, до 1000 знака; режат се точка/запетая накрая. */
export function cleanRecordingUrl(raw: unknown): string | null {
  const s = String(raw ?? "")
    .trim()
    .replace(/[)\].,;!?“”"'»]+$/u, "");
  if (!/^https?:\/\/[^\s]+$/i.test(s) || s.length > 1000) return null;
  try {
    const u = new URL(s);
    if (!u.hostname.includes(".")) return null;
    return u.toString();
  } catch {
    return null;
  }
}

export function meetingEnd(b: Pick<ZapisBooking, "scheduled_at" | "duration_minutes">): Date {
  const min = b.duration_minutes && b.duration_minutes > 0 ? b.duration_minutes : DEFAULT_MEETING_MIN;
  return new Date(new Date(b.scheduled_at).getTime() + min * 60_000);
}

/** Срещата е минала (поне 10 мин след края), не е отменена/неявила се, в последните 7 дни и няма запис. */
export function needsRecording(b: ZapisBooking, now: Date = new Date()): boolean {
  if (b.recording_url) return false;
  if (b.recording_skip || (b.raw_payload && (b.raw_payload as Record<string, unknown>).recording_skip)) return false;
  if (DONE.has(String(b.status ?? ""))) return false;
  const start = new Date(b.scheduled_at).getTime();
  if (Number.isNaN(start) || start < now.getTime() - DAYS_BACK * 86_400_000) return false;
  return meetingEnd(b).getTime() + FIRST_REMINDER_AFTER_MIN * 60_000 <= now.getTime();
}

/** Искането е спряно от бележката („не се яви“ / „отложихме“), а не от бутона. */
export function skippedByNote(b: ZapisBooking): boolean {
  const s = (b.recording_skip ?? (b.raw_payload as Record<string, unknown> | null | undefined)?.recording_skip) as { source?: unknown } | null | undefined;
  return !!s && s.source === "belezhka";
}

/**
 * Може ли още да влезе линк от бележка: срещата чака запис ИЛИ искането е спряно само от бележка
 * (по-късно дошъл Fathom линк пак се записва). За „не се яви“ / „отложихме“ втори път не е кандидат.
 */
export function openForNoteLink(b: ZapisBooking, now: Date = new Date()): boolean {
  if (needsRecording(b, now)) return true;
  if (!skippedByNote(b) || b.recording_url) return false;
  const raw = { ...((b.raw_payload ?? {}) as Record<string, unknown>) };
  delete raw.recording_skip;
  return needsRecording({ ...b, recording_skip: undefined, raw_payload: raw }, now);
}

export function sofiaHour(now: Date = new Date()): number {
  return Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Sofia", hour: "2-digit", hour12: false }).format(now)) % 24;
}

/** Време ли е за напомняне: липсва запис + будни часове + не е напомняно последните 3 часа. */
export function dueForReminder(b: ZapisBooking, now: Date = new Date()): boolean {
  if (!needsRecording(b, now)) return false;
  const h = sofiaHour(now);
  if (h < REMIND_FROM_HOUR || h >= REMIND_TO_HOUR) return false;
  if (!b.recording_reminded_at) return true;
  return now.getTime() - new Date(b.recording_reminded_at).getTime() >= REMIND_EVERY_MIN * 60_000;
}

/** Текстът на напомнянето (Telegram) — кратко, с линк към мястото в /ekip. */
export function reminderText(items: Array<{ name: string; when: string; reminders: number }>, site: string): string {
  if (items.length === 0) return "";
  const lines = items.map((i) => `• ${i.name} · ${i.when}${i.reminders >= 2 ? " (пак напомням)" : ""}`);
  const one = items.length === 1;
  return [
    one ? "🎥 Срещата свърши, липсва линкът от записа:" : `🎥 ${items.length} срещи без линк от записа:`,
    ...lines,
    "",
    "Прати ми линка тук (Fathom / Drive) или го сложи в бележката към срещата, и го записвам сам. Има и бутон „🎥 Запис“ в " + `${site}/ekip/prodazhbi` + ".",
    "Не се е състояла? Напиши „не се яви“ в бележката и спирам да питам за записа. За да го потърсим пак, натисни „🙈 Не се яви“.",
  ].join("\n");
}

// ── Линкът от бележките и „не питай повече“ (15.12.2026) ──────────────────────
// Георги пише линка от Fathom в бележката на изхода („Говорихме · …“) или на следващата
// среща, а „не се яви“ с думи. Напомнянето го гонеше за неща, които вече е дал.
// Бележката САМО записва линка или спира искането за запис (raw_payload.recording_skip);
// статусът, изходът и имейл поредиците не се пипат — тях ги сменя само бутонът.

/** Домейните на записите: домейн → кой път е запис (null = всеки път). */
const RECORDING_HOSTS: ReadonlyArray<[string, RegExp | null]> = [
  ["fathom.video", /^\/(share|calls)\//i],
  ["drive.google.com", /^\/(file\/|drive\/(u\/\d+\/)?folders\/)/i],
  ["loom.com", /^\/share\//i],
  ["tldv.io", null],
  ["fireflies.ai", null],
  ["zoom.us", /^\/rec\//i],
  ["read.ai", null],
  ["otter.ai", null],
];

const STOP = `\\s<>"'«»„“”`;
const BARE_HOST = RECORDING_HOSTS.map(([h]) => h.replace(/\./g, "\\.")).join("|");
const LINK_RE = new RegExp(`https?:\\/\\/[^${STOP}]+|(?:www\\.)?(?:[a-z0-9-]+\\.)*(?:${BARE_HOST})\\/[^${STOP}]*`, "gi");
const ANY_URL_RE = /https?:\/\/\S+/gi;

/** Линк към запис ли е (а не стая в Meet, наш сайт, Cal.com, мрежа, документ или сайт на клиент). */
export function isRecordingUrl(url: string): boolean {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return false;
  }
  const host = u.hostname.toLowerCase().replace(/^www\./, "");
  for (const [h, path] of RECORDING_HOSTS) {
    if (host !== h && !host.endsWith(`.${h}`)) continue;
    return path ? path.test(u.pathname) : true;
  }
  return false;
}

/** Линковете към запис в свободен текст — по реда им, без повторения, с отрязани препинателни накрая. */
export function recordingLinksFrom(text: string | null | undefined): string[] {
  const out: string[] = [];
  for (const m of String(text ?? "").matchAll(LINK_RE)) {
    const raw = /^https?:\/\//i.test(m[0]) ? m[0] : `https://${m[0]}`;
    const url = cleanRecordingUrl(raw);
    if (url && isRecordingUrl(url) && !out.includes(url)) out.push(url);
  }
  return out;
}

/** Текстът без линковете и с малки букви — линк в бележката не е част от изречението. */
const plain = (text: string | null | undefined) => String(text ?? "").replace(ANY_URL_RE, " . ").toLowerCase();

const L = "а-яёѝa-z";
/** Началото на изречение/клауза: начало, препинателен знак или „ и “ / „ а “. */
const CLAUSE = `(?:^|[.,;:!?\\n(]|\\s(?:и|а)\\s)\\s*`;
/** Подлогът, който може да стои пред „не се яви“ (само за самия човек, не за „жена му“). */
const SUBJ = `(?:(?:срещата|разговорът|клиентът|клиентката|човекът|лийдът|той|тя|пак|изобщо|днес|отново|въобще)\\s+)?`;
const NO_SHOW_CORE =
  `(?:не\\s+се\\s+(?:яви|появи)|не\\s+(?:дойде)|не\\s+е\\s+(?:дошъл|дошла)|не\\s+се\\s+(?:състоя|проведе)|не\\s+е\\s+проведена)(?![${L}])` +
  `|не\\s+(?:влезе|е\\s+влязъл|е\\s+влязла)(?=\\s*(?:$|[.,;!?\\n]|и\\s|в(?:ъв)?\\s+(?:срещата|meet|разговора|линка|стаята|zoom)))`;
const NO_SHOW_RE = new RegExp(`${CLAUSE}${SUBJ}(?:${NO_SHOW_CORE})|(?:^|[^${L}])no[\\s-]?show`, "iu");
/** „говорихме / проведохме / мина добре / чухме се“ — срещата е станала: гаси и „не се яви“, и „отложихме“. */
const HELD_RE = new RegExp(`(?:^|[^${L}])(?:говорихме|проведохме|проведе\\s+се|мина\\s+добре|чухме\\s+се|се\\s+чухме)(?![${L}])`, "iu");

/** Бележката казва, че човекът не е дошъл на срещата. */
export function noShowFromNote(text: string | null | undefined): boolean {
  const t = plain(text);
  return NO_SHOW_RE.test(t) && !HELD_RE.test(t);
}

const MOVE_WORD = /^(отлож|пренасоч|премест)/;
/** Думи за време/среща — около тях местенето е на срещата. */
const TIME_WORD = /^(среща|срещата|срещи|час|часа|часът|ден|деня|понеделник|вторник|сряда|сряда|четвъртък|петък|събота|неделя|утре|вдругиден|седмица|седмицата)$/;
const NOUN_TIME = /^(среща|срещата|час|часа|часът|разговора|разговорът)$/;
/** Думи, след които местенето е на друго (решение, оферта, плащане, сайт). */
const OTHER_WORD = /^(старт|решени|оферт|плащан|плати|сайт|договор|фактур|цен|сумат|пари)/;

/** Бележката казва, че срещата е отложена/преместена: дума за местене до „среща/час/ден/дата/утре“. */
export function movedFromNote(text: string | null | undefined): boolean {
  const t = plain(text);
  if (HELD_RE.test(t)) return false;
  const w = t.match(/[а-яёѝa-z0-9]+/g) ?? [];
  for (let i = 0; i < w.length; i++) {
    if (!MOVE_WORD.test(w[i])) continue;
    // Напред до 5 думи: има ли „плащане/оферта/старт…“ там, местенето е на него.
    const ahead = w.slice(i + 1, i + 6);
    if (!ahead.some((x) => OTHER_WORD.test(x)) && ahead.some((x) => TIME_WORD.test(x))) return true;
    for (let j = i - 1; j >= i - 3 && j >= 0; j--) {
      if (OTHER_WORD.test(w[j])) break;
      if (NOUN_TIME.test(w[j])) return true;
    }
  }
  return false;
}

/** Авторите, чиито бележки не са на човек от екипа. */
const BOT_AUTHORS = ["claude", "hermes", "auto-reminder", "crm_consistency", "demo_tracker", "система", "проверката на срещите"];
/** Типовете, които не са бележка на човек (собствените ни следи). */
const NOT_NOTES = new Set(["meeting_recording"]);
const GONE = new Set(["cancelled", "rejected"]);
const LIVE = new Set(["accepted", "pending", "confirmed"]);

export type SyncBooking = ZapisBooking;

export interface SyncAct {
  id: string;
  activity_type: string;
  body?: string | null;
  created_at?: string | null;
  occurred_at?: string | null;
  created_by?: string | null;
  metadata?: Record<string, unknown> | null;
}

export type SkipReason = "no_show" | "moved";
export type SyncStep =
  | { kind: "recording"; bookingId: string; url: string; by: string; actId: string }
  | { kind: "skip"; bookingId: string; reason: SkipReason; note: string; by: string; actId: string };

const ms = (iso: string | null | undefined) => {
  const t = iso ? new Date(iso).getTime() : NaN;
  return Number.isFinite(t) ? t : null;
};
const isMoved = (b: SyncBooking) => !!(b.raw_payload && (b.raw_payload as Record<string, unknown>).moved_to);

/** Бележка, написана от човек от екипа (не от бот, не наша следа от синхрона). */
export function isTeamNote(a: SyncAct): boolean {
  const by = String(a.created_by ?? "").trim().toLowerCase();
  if (!by || BOT_AUTHORS.some((x) => by.startsWith(x))) return false;
  if (NOT_NOTES.has(a.activity_type)) return false;
  const md = a.metadata ?? {};
  if (md.source === "belezhka") return false;
  return md.team === true || typeof md.team_member_id === "string";
}

/** Целият текст на бележката: тялото + metadata.note, ако е различно. */
export function noteText(a: SyncAct): string {
  const body = String(a.body ?? "");
  const md = String((a.metadata ?? {}).note ?? "");
  return md && !body.includes(md) ? `${body}\n${md}` : body;
}

/**
 * Какво да се запише от бележките на ЕДИН човек (чисто, без база).
 * Бележка на екипа, написана (created_at — „следващата среща“ има occurred_at в бъдещето) след
 * началото на среща без запис и преди началото на следващата проведена среща (или до 7 дни),
 * се отнася към последната среща, започнала преди нея. Бележка с booking_id на среща, която вече
 * е започнала, когато е писана, важи САМО за нея (не е кандидат → пропуска се). booking_id на
 * среща, която тепърва предстои (новият час, записан след срещата), не я обвързва.
 * Линкът печели; без линк — „не се яви“ / „отложихме“ само спират искането за запис.
 */
export function planNoteSync(input: { bookings: SyncBooking[]; acts: SyncAct[]; usedUrls?: Iterable<string>; now?: Date }): SyncStep[] {
  const now = input.now ?? new Date();
  const nowMs = now.getTime();
  const used = new Set(input.usedUrls ?? []);
  for (const b of input.bookings) if (b.recording_url) used.add(b.recording_url);
  const real = input.bookings.filter((b) => !GONE.has(String(b.status ?? "")) && !isMoved(b) && ms(b.scheduled_at) !== null);
  const startOf = new Map(input.bookings.map((b) => [b.id, ms(b.scheduled_at)]));
  const cands = real.filter((b) => openForNoteLink(b, now));
  if (cands.length === 0) return [];

  const windowEnd = (b: SyncBooking) => {
    const start = ms(b.scheduled_at)!;
    let end = start + DAYS_BACK * 86_400_000;
    for (const o of real) {
      const t = ms(o.scheduled_at)!;
      if (o.id !== b.id && t > start && t <= nowMs && t < end) end = t;
    }
    return end;
  };
  const wins = cands.map((b) => ({ b, start: ms(b.scheduled_at)!, end: windowEnd(b), acts: [] as SyncAct[] }));

  const notes = input.acts
    .filter(isTeamNote)
    .map((a) => ({ a, t: ms(a.created_at) ?? ms(a.occurred_at) }))
    .filter((x): x is { a: SyncAct; t: number } => x.t !== null)
    .sort((x, y) => x.t - y.t);
  for (const { a, t } of notes) {
    const bid = (a.metadata ?? {}).booking_id;
    const bStart = typeof bid === "string" ? startOf.get(bid) : undefined;
    if (typeof bid === "string" && (bStart === undefined || bStart === null || bStart < t)) {
      // Бележката е за среща, която вече е започнала (или непозната) → само за нея.
      const w = wins.find((x) => x.b.id === bid && t > x.start);
      if (w) w.acts.push(a);
      continue;
    }
    const inWin = wins.filter((w) => t > w.start && t <= w.end);
    if (inWin.length === 0) continue;
    inWin.reduce((p, c) => (c.start > p.start ? c : p)).acts.push(a);
  }

  const steps: SyncStep[] = [];
  for (const w of wins) {
    if (w.acts.length === 0) continue;
    let url: string | undefined;
    let from: SyncAct | undefined;
    for (const a of w.acts) {
      url = recordingLinksFrom(noteText(a)).find((u) => !used.has(u));
      if (url) {
        from = a;
        break;
      }
    }
    if (url && from) {
      used.add(url);
      steps.push({ kind: "recording", bookingId: w.b.id, url, by: String(from.created_by), actId: from.id });
      continue;
    }
    // Спирането на искането — само за живи срещи без спиране досега (не за completed, не втори път).
    if (!LIVE.has(String(w.b.status ?? "")) || skippedByNote(w.b)) continue;
    const ns = w.acts.find((a) => noShowFromNote(noteText(a)));
    const mv = ns ? undefined : w.acts.find((a) => movedFromNote(noteText(a)));
    const s = ns ?? mv;
    if (s) {
      steps.push({ kind: "skip", bookingId: w.b.id, reason: ns ? "no_show" : "moved", note: noteText(s).trim().slice(0, 500), by: String(s.created_by), actId: s.id });
    }
  }
  return steps;
}

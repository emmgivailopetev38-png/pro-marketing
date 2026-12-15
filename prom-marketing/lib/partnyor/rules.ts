/**
 * Порталът на партньора (/partnyor/<token>) — чистите правила (15.12.2026).
 *
 * Партньорът е външен търговец на свободна практика (първата: Камелия, Русе).
 * ⛔ Изолиран от екипа: не е team_members, фирмите му не са contacts, говори
 * само с Ивайло. Тук са статусите, изходите от обаждане, броячите, кодовете и
 * валидацията — без база, без мрежа.
 */

import { OTZIV_KEYS } from "@/lib/site/otzivi-videa";

export const TOKEN_RE = /^[a-f0-9]{32}$/;
export const SLUG_RE = /^[a-z0-9-]{2,40}$/;
export const CODE_RE = /^[a-z0-9]{8}$/;
export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidToken(t: unknown): t is string {
  return typeof t === "string" && TOKEN_RE.test(t);
}
export function isValidSlug(s: unknown): s is string {
  return typeof s === "string" && SLUG_RE.test(s);
}
export function isValidCode(c: unknown): c is string {
  return typeof c === "string" && CODE_RE.test(c);
}

function randomBytes(n: number): Uint8Array {
  const b = new Uint8Array(n);
  globalThis.crypto.getRandomValues(b);
  return b;
}

/** Таен токен за портала: 32 hex знака (128 бита). */
export function newToken(): string {
  return [...randomBytes(16)].map((x) => x.toString(16).padStart(2, "0")).join("");
}

/** Без 0/o, 1/l/i — кодът се чете и диктува по телефона. */
const CODE_ABC = "abcdefghjkmnpqrstuvwxyz23456789";

/** Кодът на подбран линк /t/<slug>/<code>: 8 знака. */
export function newCode(): string {
  return [...randomBytes(8)].map((x) => CODE_ABC[x % CODE_ABC.length]).join("");
}

// ── Статусите на фирмите ────────────────────────────────────────────────

export const LEAD_STATUSES = ["new", "called", "interested", "meeting_requested", "meeting", "offer", "won", "lost", "not_now"] as const;
export type LeadStatus = (typeof LEAD_STATUSES)[number];

export function isLeadStatus(v: unknown): v is LeadStatus {
  return typeof v === "string" && (LEAD_STATUSES as readonly string[]).includes(v);
}

export const STATUS_LABEL: Record<LeadStatus, string> = {
  new: "🆕 Нова",
  called: "📞 Звъннато",
  interested: "👍 Има интерес",
  meeting_requested: "📅 Иска среща",
  meeting: "🤝 Среща",
  offer: "📄 Оферта",
  won: "🏆 Клиент",
  lost: "❌ Не",
  not_now: "🤔 Не сега",
};

/** Редът в списъка „Моите фирми“: първо горещите, накрая затворените. */
export const STATUS_ORDER: LeadStatus[] = ["meeting_requested", "meeting", "offer", "interested", "new", "called", "not_now", "won", "lost"];

export const CLOSED: LeadStatus[] = ["won", "lost"];

export const ACTIVITY_KINDS = ["call", "no_answer", "message", "meeting", "note", "showcase_sent", "demo_request", "meeting_request", "payment_request"] as const;
export type ActivityKind = (typeof ACTIVITY_KINDS)[number];

// ── Бързите бутони след обаждане ────────────────────────────────────────

export const ISHODI = {
  no_answer: { label: "📵 Не вдигна", kind: "no_answer", status: null, kamIvailo: false },
  not_now: { label: "🤔 Не сега", kind: "call", status: "not_now", kamIvailo: false },
  interested: { label: "👍 Има интерес", kind: "call", status: "interested", kamIvailo: false },
  meeting: { label: "📅 Иска среща с Ивайло", kind: "meeting_request", status: "meeting_requested", kamIvailo: true },
  no: { label: "❌ Не", kind: "call", status: "lost", kamIvailo: false },
} as const satisfies Record<string, { label: string; kind: ActivityKind; status: LeadStatus | null; kamIvailo: boolean }>;

export type Ishod = keyof typeof ISHODI;

export function isIshod(v: unknown): v is Ishod {
  return typeof v === "string" && Object.prototype.hasOwnProperty.call(ISHODI, v);
}

/**
 * Новият статус след изход от обаждане. „Не вдигна“ мести само новата фирма
 * в „звъннато“; другите изходи слагат своя статус. Спечелена фирма не се
 * връща назад от бърз бутон.
 */
export function statusSled(current: LeadStatus, ishod: Ishod): LeadStatus {
  if (current === "won") return "won";
  const s = ISHODI[ishod].status;
  if (s) return s;
  return current === "new" ? "called" : current;
}

// ── Датите по българско време ───────────────────────────────────────────

const TZ = "Europe/Sofia";

/** „2026-12-15“ по софийско време. */
export function denSofia(d: Date | string): string {
  return new Date(d).toLocaleDateString("sv-SE", { timeZone: TZ });
}

/** Понеделникът на седмицата (по софийско време), като „2026-12-14“. */
export function ponedelnikSofia(d: Date | string): string {
  const den = denSofia(d);
  const utc = new Date(`${den}T12:00:00Z`);
  const dow = (utc.getUTCDay() + 6) % 7; // пн = 0
  utc.setUTCDate(utc.getUTCDate() - dow);
  return utc.toISOString().slice(0, 10);
}

export interface ActivityLite {
  kind: string;
  outcome: string | null;
  created_at: string;
  lead_id?: string | null;
}

export interface Broiachi {
  obazhdania: number;
  interes: number;
  sreshti: number;
  gledania: number;
}

export const GLEDANE_OUTCOME = "showcase_view";

function broi(list: ActivityLite[]): Broiachi {
  return {
    obazhdania: list.filter((a) => a.kind === "call" || a.kind === "no_answer").length,
    interes: list.filter((a) => a.outcome === "interested").length,
    sreshti: list.filter((a) => a.kind === "meeting_request" || a.kind === "demo_request").length,
    gledania: list.filter((a) => a.kind === "note" && a.outcome === GLEDANE_OUTCOME).length,
  };
}

/** Числата за „днес“ и „тази седмица“ (от понеделник) по софийско време. */
export function broiachi(acts: ActivityLite[], now: Date = new Date()): { dnes: Broiachi; sedmica: Broiachi } {
  const dnes = denSofia(now);
  const pon = ponedelnikSofia(now);
  return {
    dnes: broi(acts.filter((a) => denSofia(a.created_at) === dnes)),
    sedmica: broi(acts.filter((a) => denSofia(a.created_at) >= pon && denSofia(a.created_at) <= dnes)),
  };
}

export interface LeadLite {
  id: string;
  status: string;
  next_step_at: string | null;
}

/** „Днес да се чуеш с“: следващият контакт е днес или е пропуснат; без затворените. */
export function zaDnes<T extends LeadLite>(leads: T[], now: Date = new Date()): T[] {
  const dnes = denSofia(now);
  return leads
    .filter((l) => l.next_step_at && !CLOSED.includes(l.status as LeadStatus) && denSofia(l.next_step_at) <= dnes)
    .sort((a, b) => String(a.next_step_at).localeCompare(String(b.next_step_at)));
}

/** Подрежда фирмите по STATUS_ORDER, вътре — най-скоро пипнатите отгоре. */
export function podredi<T extends { status: string; updated_at: string }>(leads: T[]): T[] {
  const idx = (s: string) => {
    const i = STATUS_ORDER.indexOf(s as LeadStatus);
    return i === -1 ? 99 : i;
  };
  return [...leads].sort((a, b) => idx(a.status) - idx(b.status) || b.updated_at.localeCompare(a.updated_at));
}

/** Гледането на подбран линк се записва като бележка най-много веднъж на час. */
export function zapishiGledane(lastViewedAt: string | null, now: Date = new Date()): boolean {
  if (!lastViewedAt) return true;
  return now.getTime() - new Date(lastViewedAt).getTime() >= 60 * 60 * 1000;
}

// ── Текст, телефони, линкове ────────────────────────────────────────────

export const LIMITI = {
  kratko: 120,
  sredno: 300,
  belezhka: 2000,
  saobshtenie: 3000,
} as const;

/** Чисти контролните знаци, нормализира редовете, реже. */
export function chist(s: unknown, max: number = LIMITI.belezhka): string {
  if (typeof s !== "string") return "";
  return s
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "")
    .replace(/\r\n/g, "\n")
    .trim()
    .slice(0, max);
}

/** Телефон за tel:/Viber: „0896 977 703“ → „+359896977703“. Невалиден → null. */
export function telE164(phone: string | null | undefined): string | null {
  const d = (phone ?? "").replace(/[^\d+]/g, "");
  if (/^\+\d{8,15}$/.test(d)) return d;
  if (/^00\d{8,15}$/.test(d)) return `+${d.slice(2)}`;
  if (/^0\d{8,9}$/.test(d)) return `+359${d.slice(1)}`;
  if (/^359\d{8,9}$/.test(d)) return `+${d}`;
  return null;
}

export function viberChat(phone: string | null | undefined): string | null {
  const e = telE164(phone);
  return e ? `viber://chat?number=${encodeURIComponent(e)}` : null;
}

export function viberForward(text: string): string {
  return `viber://forward?text=${encodeURIComponent(text)}`;
}

export const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://promarketing.pw";

export function vitrinaUrl(slug: string): string {
  return `${SITE}/t/${slug}`;
}
export function showcaseUrl(slug: string, code: string): string {
  return `${SITE}/t/${slug}/${code}`;
}
export function portalUrl(token: string): string {
  return `${SITE}/partnyor/${token}`;
}

/** Само познатите видео отзиви, без повторения, в реда на избора. */
export function chistiVidea(ids: unknown): string[] {
  if (!Array.isArray(ids)) return [];
  const out: string[] = [];
  for (const id of ids) if (typeof id === "string" && OTZIV_KEYS.includes(id) && !out.includes(id)) out.push(id);
  return out;
}

/** Първото име: „Камелия Николова“ → „Камелия“. */
export function pyrvoIme(full: string | null | undefined): string {
  return (full ?? "").trim().split(/\s+/)[0] ?? "";
}

// ── Искане за проформа / линк за плащане ────────────────────────────────

export const PLASHTANE_VID = { proforma: "Проформа фактура", stripe: "Линк за плащане (Stripe)" } as const;
export type PlashtaneVid = keyof typeof PLASHTANE_VID;

/** ЕИК: 9 или 13 цифри. */
export function isEik(v: unknown): boolean {
  return typeof v === "string" && /^\d{9}(\d{4})?$/.test(v.trim());
}

/** Телефонът за показване: +359896977703 → 0896 977 703 (българските мобилни); иначе както е. */
export function telZaPokaz(phone: string | null | undefined): string {
  const e = telE164(phone);
  if (!e) return (phone ?? "").trim();
  const m = /^\+359(\d{3})(\d{3})(\d{3})$/.exec(e);
  return m ? `0${m[1]} ${m[2]} ${m[3]}` : e;
}

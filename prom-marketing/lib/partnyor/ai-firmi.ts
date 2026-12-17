/**
 * 🆕 Днешните фирми от AI (17.12.2026): нощната задача вписва по 50 проучени фирми
 * в partner_leads (source='ai'). Тук е чистата логика — проверка на проучването,
 * групиране по ден и етикетът на деня. Без база, без браузър.
 */
import { DEMOTA } from "./narachnik";
import type { AiResearch, PartnerLead } from "./types";

const PHONE_TYPES = ["собственик", "мобилен", "стационарен", "рецепция"] as const;
const PHONE_CONF = ["A", "B", "C"] as const;
const LINK_KEYS = ["maps", "fb", "ig", "site", "registry"] as const;

const DALAG = 400;
const KRATAK = 160;

function tekst(v: unknown, max: number): string | undefined {
  if (typeof v !== "string" && typeof v !== "number") return undefined;
  const s = String(v).replace(/\s+/g, " ").trim();
  if (!s) return undefined;
  return s.length > max ? `${s.slice(0, max - 1).trimEnd()}…` : s;
}

function spisak(v: unknown, broi: number, max = KRATAK): string[] | undefined {
  if (!Array.isArray(v)) return undefined;
  const out = v.map((x) => tekst(x, max)).filter((x): x is string => !!x).slice(0, broi);
  return out.length ? out : undefined;
}

function chislo(v: unknown, min: number, max: number): number | undefined {
  const n = typeof v === "string" ? Number(v.replace(",", ".")) : v;
  return typeof n === "number" && Number.isFinite(n) && n >= min && n <= max ? n : undefined;
}

function link(v: unknown): string | undefined {
  if (typeof v !== "string") return undefined;
  const s = v.trim();
  if (!/^https?:\/\/[^\s"'<>]+$/i.test(s) || s.length > 500) return undefined;
  try {
    const u = new URL(s);
    return u.protocol === "http:" || u.protocol === "https:" ? s : undefined;
  } catch {
    return undefined;
  }
}

function edno<T extends string>(v: unknown, mozhni: readonly T[]): T | undefined {
  return typeof v === "string" && (mozhni as readonly string[]).includes(v) ? (v as T) : undefined;
}

/** Пази само познатите полета, реже дългото, маха чуждите линкове и непознатите демота. */
export function normalizeResearch(x: unknown): AiResearch | null {
  if (!x || typeof x !== "object" || Array.isArray(x)) return null;
  const r = x as Record<string, unknown>;
  const out: AiResearch = {};
  const put = <K extends keyof AiResearch>(k: K, v: AiResearch[K] | undefined) => {
    if (v !== undefined) out[k] = v;
  };
  put("owner", tekst(r.owner, 120));
  put("owner_role", tekst(r.owner_role, 80));
  put("owner_src", tekst(r.owner_src, KRATAK));
  put("phone_type", edno(r.phone_type, PHONE_TYPES));
  put("phone_conf", edno(r.phone_conf, PHONE_CONF));
  put("phone_src", tekst(r.phone_src, 80));
  put("phones_extra", spisak(r.phones_extra, 3, 40));
  put("why", tekst(r.why, DALAG));
  put("offer", spisak(r.offer, 3));
  put("opener", tekst(r.opener, DALAG));
  put("ask", spisak(r.ask, 3));
  put("signals", spisak(r.signals, 6));
  if (typeof r.no_website === "boolean") out.no_website = r.no_website;
  put("rating", chislo(r.rating, 0, 5));
  const rev = chislo(r.reviews, 0, 1_000_000);
  put("reviews", rev === undefined ? undefined : Math.round(rev));
  put("address", tekst(r.address, KRATAK));
  put("hours", tekst(r.hours, KRATAK));
  put("eik", tekst(r.eik, 20));
  put("best_time", tekst(r.best_time, 80));
  if (typeof r.demo === "string" && Object.prototype.hasOwnProperty.call(DEMOTA, r.demo)) out.demo = r.demo;
  if (r.links && typeof r.links === "object" && !Array.isArray(r.links)) {
    const l = r.links as Record<string, unknown>;
    const links: NonNullable<AiResearch["links"]> = {};
    for (const k of LINK_KEYS) {
      const u = link(l[k]);
      if (u) links[k] = u;
    }
    if (Object.keys(links).length) out.links = links;
  }
  return Object.keys(out).length ? out : null;
}

export function eAiNova(l: Pick<PartnerLead, "source" | "status">): boolean {
  return l.source === "ai" && l.status === "new";
}

export interface AiDen<T> {
  /** YYYY-MM-DD или "" ако задачата не е дала ден */
  den: string;
  firmi: T[];
}

/** Само новите AI фирми, по ден (най-новият пръв), вътре по шанс (най-високият пръв). */
export function aiNovi<T extends Pick<PartnerLead, "source" | "status" | "batch_date" | "score">>(leads: T[]): AiDen<T>[] {
  const m = new Map<string, T[]>();
  for (const l of leads) {
    if (!eAiNova(l)) continue;
    const den = l.batch_date ?? "";
    m.set(den, [...(m.get(den) ?? []), l]);
  }
  return [...m.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([den, firmi]) => ({ den, firmi: [...firmi].sort((a, b) => (b.score ?? -1) - (a.score ?? -1)) }));
}

const DNI = ["нд", "пн", "вт", "ср", "чт", "пт", "сб"];

/** „Днес“ / „Вчера“ / „ср 16.12“. `today` е YYYY-MM-DD (софийско време). */
export function etiketDen(batchDate: string | null, today: string): string {
  if (!batchDate || !/^\d{4}-\d{2}-\d{2}$/.test(batchDate)) return "Без дата";
  if (batchDate === today) return "Днес";
  const t = Date.parse(`${today}T00:00:00Z`);
  const d = Date.parse(`${batchDate}T00:00:00Z`);
  if (Number.isFinite(t) && t - d === 86_400_000) return "Вчера";
  const dt = new Date(d);
  return `${DNI[dt.getUTCDay()]} ${batchDate.slice(8, 10)}.${batchDate.slice(5, 7)}`;
}

/** Малкият текст до телефона: „мобилен · вероятно собственикът“. */
export function telBelezhka(r: Pick<AiResearch, "phone_type" | "phone_conf" | "phone_src"> | null): string | null {
  if (!r) return null;
  const sig = r.phone_conf === "A" ? "сигурно собственикът" : r.phone_conf === "B" ? "вероятно собственикът" : r.phone_conf === "C" ? "може и да не е собственикът" : null;
  const vid = r.phone_type === "собственик" ? "номерът на собственика" : r.phone_type ?? null;
  const parts = [vid, r.phone_type === "собственик" && r.phone_conf === "A" ? null : sig, r.phone_src ? `от ${r.phone_src}` : null].filter(Boolean);
  return parts.length ? parts.join(" · ") : null;
}

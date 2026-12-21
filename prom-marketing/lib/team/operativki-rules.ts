/**
 * „🎥 Оперативки“ (11.12.2026, Ивайло: „вкарайте място, където да качваме линкове с Sales
 * оперативките и да качим всички оперативки през Fathom, да си ги имат хората, да си гледат“).
 *
 * Ежедневните срещи на екипа по продажбите, записани с Fathom: линкът към записа, резюмето,
 * „Какво решихме“ и „Кой какво поема“. Записите са в ekip_operativki (lib/team/operativki.ts).
 * Тук са само чистите правила, без база и без "server-only" — ползват ги страницата, формата,
 * сървърните действия и тестовете: проверката на линка, разборът на редовете, групирането по
 * месец, търсачката, кой може да пише и датите (Europe/Sofia).
 */
import { pravoNa, type Kto } from "./prava";
import { isoToSofiaLocal, sofiaLocalToIso } from "./time";

const TZ = "Europe/Sofia";

export interface OperativkaZadacha {
  /** кой я поема; "" = не е казано (целият екип) */
  who: string;
  what: string;
}

export type OperativkaIzvor = "manual" | "fathom";

/** Един запис, както го вижда страницата. */
export interface Operativka {
  id: string;
  heldAt: string;
  title: string;
  /** null = няма видео запис, само записките от срещата */
  recordingUrl: string | null;
  durationMin: number | null;
  summary: string | null;
  decisions: string[];
  tasks: OperativkaZadacha[];
  participants: string[];
  source: OperativkaIzvor;
  hidden: boolean;
  createdBy: string | null;
}

export type Proverka<T> = { ok: true; value: T } | { ok: false; error: string };

// ——— линкът към записа ———

/** Откъдето обикновено идват записите. Друг домейн се приема, но с предупреждение. */
const POZNATI: Array<{ host: RegExp; ime: string }> = [
  { host: /(^|\.)fathom\.video$/, ime: "Fathom" },
  { host: /^meet\.google\.com$/, ime: "Google Meet" },
  { host: /^drive\.google\.com$/, ime: "Google Drive" },
  { host: /^docs\.google\.com$/, ime: "Google Drive" },
  { host: /(^|\.)zoom\.us$/, ime: "Zoom" },
  { host: /(^|\.)loom\.com$/, ime: "Loom" },
  { host: /(^|\.)youtube\.com$/, ime: "YouTube" },
  { host: /^youtu\.be$/, ime: "YouTube" },
];

/** Обвити линкове: Google (google.com/url?q=…) и „safe links“ на Outlook. */
function eObvit(u: URL): boolean {
  const host = u.hostname.toLowerCase();
  if (/(^|\.)google\.[a-z.]+$/.test(host) && u.pathname === "/url") return true;
  if (/safelinks\.protection\.outlook\.com$/.test(host)) return true;
  return false;
}

export interface ZapisLink {
  url: string;
  /** „Fathom“, „Zoom“…; null = непознат домейн */
  izvor: string | null;
  /** непознат домейн — приема се, но се казва */
  preduprezhdenie: string | null;
}

/** Само https, без интервали, без обвиване; линкът се пази точно както е поставен. */
export function proveriZapisLink(raw: unknown): Proverka<ZapisLink> {
  const s = String(raw ?? "").trim();
  if (!s) return { ok: false, error: "Сложи линка към записа." };
  if (s.length > 1000) return { ok: false, error: "Линкът е твърде дълъг." };
  if (/\s/.test(s)) return { ok: false, error: "В линка има интервал. Копирай го наново." };
  let u: URL;
  try {
    u = new URL(s);
  } catch {
    return { ok: false, error: "Това не е линк. Трябва да започва с https://" };
  }
  if (u.protocol !== "https:") return { ok: false, error: "Само линкове с https://" };
  if (u.username || u.password) return { ok: false, error: "Линкът не може да съдържа потребител и парола." };
  const host = u.hostname.toLowerCase();
  if (!host.includes(".")) return { ok: false, error: "Липсва домейнът (напр. fathom.video)." };
  if (eObvit(u)) return { ok: false, error: "Това е обвит линк. Постави линка направо от Fathom." };
  const poznat = POZNATI.find((p) => p.host.test(host));
  return {
    ok: true,
    value: {
      url: s,
      izvor: poznat?.ime ?? null,
      preduprezhdenie: poznat ? null : "Линкът не е от Fathom, Meet, Drive, Zoom, Loom или YouTube. Провери дали се отваря.",
    },
  };
}

// ——— редовете от формата ———

/** „- “, „• “, „* “, „1. “, „1) “ в началото на реда се махат. */
const TOCHKA = /^\s*(?:[-•*·–—]+|\d{1,2}[.)])\s*/;

function redove(text: unknown): string[] {
  return String(text ?? "")
    .split(/\r?\n/)
    .map((r) => r.replace(TOCHKA, "").replace(/\s+/g, " ").trim())
    .filter(Boolean);
}

const MAKS_REDA = 30;
const MAKS_RED = 300;

/** „Какво решихме“ — по едно на ред. */
export function razberiResheniya(text: unknown): string[] {
  return redove(text)
    .slice(0, MAKS_REDA)
    .map((r) => r.slice(0, MAKS_RED));
}

/**
 * „Кой какво поема“ — по една на ред, „Кой: какво“ (или „Кой - какво“). Ред без разделител е
 * задача на целия екип (who = ""). „Кой“ е до 4 думи и 40 знака, без цифри — така часът в
 * задачата („Пращаме офертата до 10:00“) не става име.
 */
export function razberiZadachi(text: unknown): OperativkaZadacha[] {
  const out: OperativkaZadacha[] = [];
  const eIme = (s: string) => s.length > 0 && s.length <= 40 && !/\d/.test(s) && s.split(/\s+/).length <= 4;
  for (const r of redove(text).slice(0, MAKS_REDA)) {
    const m = /^([^:]+?)\s*:\s*(.+)$/.exec(r) ?? /^(.+?)\s+[-–—]\s+(.+)$/.exec(r);
    if (m && eIme(m[1].trim())) out.push({ who: m[1].trim(), what: m[2].trim().slice(0, MAKS_RED) });
    else out.push({ who: "", what: r.slice(0, MAKS_RED) });
  }
  return out;
}

/** Обратното, за формата „Поправи“. */
export function resheniyaKamTekst(d: string[]): string {
  return d.join("\n");
}
export function zadachiKamTekst(t: OperativkaZadacha[]): string {
  return t.map((z) => (z.who ? `${z.who}: ${z.what}` : z.what)).join("\n");
}

/** Участниците — със запетая или по един на ред; без повторения. */
export function razberiUchastnici(text: unknown): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const p of String(text ?? "").split(/[,\n;]/)) {
    const ime = p.replace(/\s+/g, " ").trim().slice(0, 60);
    if (!ime || seen.has(ime.toLowerCase())) continue;
    seen.add(ime.toLowerCase());
    out.push(ime);
  }
  return out.slice(0, 20);
}

// ——— датите (Europe/Sofia) ———

const DEN_KRATAK = ["нд", "пн", "вт", "ср", "чт", "пт", "сб"];
const DEN_DALAG = ["неделя", "понеделник", "вторник", "сряда", "четвъртък", "петък", "събота"];
const MESEC = ["януари", "февруари", "март", "април", "май", "юни", "юли", "август", "септември", "октомври", "ноември", "декември"];

interface SofiaChasti {
  y: number;
  mo: number;
  d: number;
  h: string;
  mi: string;
  wd: number;
}

function chasti(iso: string): SofiaChasti {
  const local = isoToSofiaLocal(iso, TZ); // „2026-12-11T10:30“
  const [datum, chas] = local.split("T");
  const [y, mo, d] = datum.split("-").map(Number);
  const [h, mi] = chas.split(":");
  const wd = new Date(Date.UTC(y, mo - 1, d)).getUTCDay();
  return { y, mo, d, h, mi, wd };
}

const dd = (n: number) => String(n).padStart(2, "0");

/** „чт, 11.12“ */
export function fmtDen(iso: string): string {
  const c = chasti(iso);
  return `${DEN_KRATAK[c.wd]}, ${dd(c.d)}.${dd(c.mo)}`;
}

/** „чт, 11.12 · 10:30“ */
export function fmtDenChas(iso: string): string {
  const c = chasti(iso);
  return `${fmtDen(iso)} · ${c.h}:${c.mi}`;
}

/** „четвъртък, 11 декември 2026 · 10:30“ */
export function fmtPalno(iso: string): string {
  const c = chasti(iso);
  return `${DEN_DALAG[c.wd]}, ${c.d} ${MESEC[c.mo - 1]} ${c.y} · ${c.h}:${c.mi}`;
}

/** „45 мин“, „1 ч 20 мин“, „2 ч“; null/0 → "" */
export function fmtProdalzhitelnost(min: number | null | undefined): string {
  if (!min || min <= 0) return "";
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (!h) return `${m} мин`;
  return m ? `${h} ч ${m} мин` : `${h} ч`;
}

/** Заглавието по подразбиране: „Оперативка · чт, 11.12“. */
export function zaglavieZa(iso: string): string {
  return `Оперативка · ${fmtDen(iso)}`;
}

/** „2026-12“ — ключът на месеца в София (и за бързия филтър). */
export function mesecKluch(iso: string): string {
  const c = chasti(iso);
  return `${c.y}-${dd(c.mo)}`;
}

/** „2026-12“ → „декември 2026“ */
export function mesecIme(kluch: string): string {
  const [y, mo] = kluch.split("-").map(Number);
  return `${MESEC[(mo || 1) - 1]} ${y}`;
}

/** По месеци, най-новият месец и най-новата оперативка отгоре. */
export function poMeseci<T extends { heldAt: string }>(list: T[]): Array<{ kluch: string; ime: string; items: T[] }> {
  const sorted = [...list].sort((a, b) => b.heldAt.localeCompare(a.heldAt));
  const out: Array<{ kluch: string; ime: string; items: T[] }> = [];
  for (const o of sorted) {
    const k = mesecKluch(o.heldAt);
    const last = out[out.length - 1];
    if (last && last.kluch === k) last.items.push(o);
    else out.push({ kluch: k, ime: mesecIme(k), items: [o] });
  }
  return out;
}

// ——— търсачката ———

const norm = (s: string) => s.toLocaleLowerCase("bg").normalize("NFC");

/** Целият текст на записа, в който се търси. */
export function tekstZaTarsene(o: Pick<Operativka, "title" | "summary" | "decisions" | "tasks" | "participants">): string {
  return norm(
    [o.title, o.summary ?? "", ...o.decisions, ...o.tasks.map((t) => `${t.who} ${t.what}`), ...o.participants].join(" \n ")
  );
}

/** Всяка дума от търсенето трябва да я има някъде в записа. */
export function tarsi<T extends Pick<Operativka, "title" | "summary" | "decisions" | "tasks" | "participants">>(list: T[], q: string): T[] {
  const dumi = norm(q).split(/\s+/).filter(Boolean);
  if (!dumi.length) return list;
  return list.filter((o) => {
    const t = tekstZaTarsene(o);
    return dumi.every((d) => t.includes(d));
  });
}

// ——— кой пише ———

/** Добавя, поправя и скрива: собственикът и мениджърът (с модула). Сетърът и клоузърът само гледат. */
export function mozheDaRedaktira(kto: Kto | null | undefined): boolean {
  return !!kto && pravoNa(kto, "operativki") === null;
}

// ——— формата ———

export interface NovaOperativka {
  heldAt: string;
  title: string;
  /** null = без видео запис (тогава трябва поне резюме или решения) */
  recordingUrl: string | null;
  durationMin: number | null;
  summary: string | null;
  decisions: string[];
  tasks: OperativkaZadacha[];
  participants: string[];
}

const edinRed = (v: unknown) => String(v ?? "").replace(/\s+/g, " ").trim();

/**
 * Формата „Добави оперативка“ / „Поправи“. Празната дата е „сега“; празното заглавие е
 * „Оперативка · <ден, дата>“. Сървърът проверява наново, каквото и да прати браузърът.
 */
export function proveriOperativka(
  input: { url?: unknown; koga?: unknown; title?: unknown; duration?: unknown; summary?: unknown; decisions?: unknown; tasks?: unknown; participants?: unknown },
  now: Date = new Date()
): Proverka<NovaOperativka & { preduprezhdenie: string | null }> {
  // Без линк може само когато има записки: резюме или решения (среща без видео запис).
  const bezLink = !String(input.url ?? "").trim() && (String(input.summary ?? "").trim() !== "" || razberiResheniya(input.decisions).length > 0);
  const link: Proverka<ZapisLink | null> = bezLink ? { ok: true, value: null } : proveriZapisLink(input.url);
  if (!link.ok) return link;

  const kogaRaw = String(input.koga ?? "").trim();
  let heldAt: string;
  if (!kogaRaw) heldAt = now.toISOString();
  else {
    const iso = sofiaLocalToIso(kogaRaw, TZ);
    if (!iso) return { ok: false, error: "Датата и часът не са ясни. Избери ги наново." };
    if (new Date(iso).getTime() > now.getTime() + 24 * 3600_000) return { ok: false, error: "Датата е в бъдещето. Оперативката трябва вече да е минала." };
    heldAt = iso;
  }

  const title = edinRed(input.title).slice(0, 140) || zaglavieZa(heldAt);

  const durRaw = String(input.duration ?? "").trim();
  let durationMin: number | null = null;
  if (durRaw) {
    const n = Number(durRaw.replace(",", "."));
    if (!Number.isFinite(n) || n < 1 || n > 600) return { ok: false, error: "Продължителността е в минути, от 1 до 600." };
    durationMin = Math.round(n);
  }

  const summary = String(input.summary ?? "").trim().slice(0, 2000) || null;

  return {
    ok: true,
    value: {
      heldAt,
      title,
      recordingUrl: link.value?.url ?? null,
      durationMin,
      summary,
      decisions: razberiResheniya(input.decisions),
      tasks: razberiZadachi(input.tasks),
      participants: razberiUchastnici(input.participants),
      preduprezhdenie: link.value?.preduprezhdenie ?? null,
    },
  };
}

// ——— редът от базата ———

function nizove(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  return v.map((x) => (typeof x === "string" ? x.trim() : "")).filter(Boolean);
}

function zadachi(v: unknown): OperativkaZadacha[] {
  if (!Array.isArray(v)) return [];
  const out: OperativkaZadacha[] = [];
  for (const x of v) {
    if (typeof x === "string" && x.trim()) out.push({ who: "", what: x.trim() });
    else if (x && typeof x === "object") {
      const o = x as Record<string, unknown>;
      const what = String(o.what ?? "").trim();
      if (what) out.push({ who: String(o.who ?? "").trim(), what });
    }
  }
  return out;
}

/** Редът от ekip_operativki → записът за страницата. jsonb, записан на ръка, не чупи екрана. */
export function otReda(r: Record<string, unknown>): Operativka | null {
  const id = String(r.id ?? "");
  const heldAt = String(r.held_at ?? "");
  const url = String(r.recording_url ?? "").trim();
  // Празен линк = среща без видео (само записките); линк, който не е https, чупи реда.
  if (!id || !heldAt || Number.isNaN(new Date(heldAt).getTime()) || (url !== "" && !/^https:\/\//i.test(url))) return null;
  const dur = r.duration_min == null ? null : Number(r.duration_min);
  return {
    id,
    heldAt: new Date(heldAt).toISOString(),
    title: String(r.title ?? "").trim() || zaglavieZa(heldAt),
    recordingUrl: url || null,
    durationMin: dur && Number.isFinite(dur) && dur > 0 ? Math.round(dur) : null,
    summary: String(r.summary ?? "").trim() || null,
    decisions: nizove(r.decisions),
    tasks: zadachi(r.tasks),
    participants: nizove(r.participants),
    source: r.source === "fathom" ? "fathom" : "manual",
    hidden: r.hidden === true,
    createdBy: r.created_by == null ? null : String(r.created_by),
  };
}

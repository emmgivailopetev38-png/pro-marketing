/**
 * Поръчките за лично демо (17.12.2026, Ивайло: „след срещата търговецът пише заданието
 * под клиента, Claude строи демото само и го слага там“). Чисти правила — без база;
 * ползват ги и екипът (lib/demo/zayavki.ts), и порталът на партньора, и API-то за задачата.
 */

export const ZAYAVKA_STATUSI = ["nova", "v_rabota", "gotovo", "problem", "otkazana"] as const;
export type ZayavkaStatus = (typeof ZAYAVKA_STATUSI)[number];
export const OTVORENI: readonly ZayavkaStatus[] = ["nova", "v_rabota"];

export function isZayavkaStatus(v: unknown): v is ZayavkaStatus {
  return (ZAYAVKA_STATUSI as readonly string[]).includes(String(v));
}

export type ZayavkaVid = "novo" | "popravka";

export const ZADANIE_MIN = 20;
export const ZADANIE_MAX = 6000;
export const BELEZHKA_MAX = 3000;
export const SAOBSHTENIE_MAX = 3000;
/** След колко часа „в работа“ поръчката се смята за заседнала и може да се вземе пак. */
export const ZASEDNALA_CHASA = 3;

type R<T> = { ok: true } & T;
type G = { ok: false; greshka: string };

function chist(s: unknown): string {
  if (typeof s !== "string") return "";
  return s
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "")
    .replace(/\r\n/g, "\n")
    .trim();
}

export function validirajZadanie(s: unknown): R<{ text: string }> | G {
  const text = chist(s);
  if (text.length < ZADANIE_MIN) return { ok: false, greshka: `Напиши поне ${ZADANIE_MIN} знака: какво иска клиентът.` };
  if (text.length > ZADANIE_MAX) return { ok: false, greshka: `Най-много ${ZADANIE_MAX} знака. Съкрати малко.` };
  return { ok: true, text };
}

/** Услугите за записи на срещи, които приемаме (и поддомейните им). */
export const ZAPIS_DOMEINI = ["fathom.video", "drive.google.com", "loom.com", "tldv.io", "fireflies.ai", "zoom.us", "read.ai", "otter.ai"] as const;

export function chistZapisUrl(s: unknown): R<{ url: string | null }> | G {
  const raw = chist(s);
  if (!raw) return { ok: true, url: null };
  const greshka = "Линкът трябва да е от Fathom, Google Drive, Loom, tl;dv, Fireflies, Zoom, Read.ai или Otter.";
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    return { ok: false, greshka };
  }
  if (u.protocol !== "https:" && u.protocol !== "http:") return { ok: false, greshka };
  const host = u.hostname.toLowerCase();
  if (!ZAPIS_DOMEINI.some((d) => host === d || host.endsWith(`.${d}`))) return { ok: false, greshka };
  if (raw.length > 1000) return { ok: false, greshka: "Линкът е твърде дълъг." };
  return { ok: true, url: raw };
}

const EKIP_PATH = /^\/demo\/[a-z0-9-]+(\/[a-z0-9-]+)*$/;
export function demoPathEkipOk(p: unknown): boolean {
  return typeof p === "string" && p.length <= 200 && EKIP_PATH.test(p);
}

export function demoPathPartnyorOk(p: unknown, slug: string): boolean {
  if (typeof p !== "string" || !/^[a-z0-9-]{2,40}$/.test(slug)) return false;
  return new RegExp(`^/t/${slug}/demo/[a-z0-9-]+$`).test(p);
}

/** Кой прави прехода: строителят (задачата на Мака), търговецът или Ивайло. */
export type KoiPravi = "stroitel" | "targovec" | "ivailo";

const PREHODI: Record<KoiPravi, Array<[ZayavkaStatus, ZayavkaStatus]>> = {
  stroitel: [
    ["nova", "v_rabota"],
    ["v_rabota", "gotovo"],
    ["v_rabota", "problem"],
  ],
  targovec: [
    ["problem", "nova"],
    ["nova", "otkazana"],
    ["problem", "otkazana"],
  ],
  ivailo: [
    ["problem", "nova"],
    ["nova", "otkazana"],
    ["problem", "otkazana"],
  ],
};

export function prehodOk(ot: ZayavkaStatus, kam: ZayavkaStatus, koi: KoiPravi): boolean {
  return PREHODI[koi].some(([a, b]) => a === ot && b === kam);
}

export function zaseednala(z: { status: string; vzeta_at: string | null }, now: Date = new Date()): boolean {
  if (z.status !== "v_rabota") return false;
  if (!z.vzeta_at) return true;
  return now.getTime() - new Date(z.vzeta_at).getTime() > ZASEDNALA_CHASA * 3600_000;
}

/** „17.12.2026, 15:05“ по софийско време. */
export function kogaSofia(d: Date): string {
  const p = new Intl.DateTimeFormat("bg-BG", {
    timeZone: "Europe/Sofia",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(d);
  const g = (t: string) => p.find((x) => x.type === t)?.value ?? "";
  return `${g("day")}.${g("month")}.${g("year")}, ${g("hour")}:${g("minute")}`;
}

/** Допълването на търговеца — ред отдолу с кога и кой. */
export function dobaviKamZadanie(staro: string, dobavka: unknown, ime: string, now: Date = new Date()): R<{ text: string }> | G {
  const d = chist(dobavka);
  if (!d) return { ok: false, greshka: "Напиши какво да добавим." };
  const text = `${staro.trim()}\n\n— Добавено ${kogaSofia(now)} от ${ime}: ${d}`;
  if (text.length > ZADANIE_MAX) return { ok: false, greshka: `Заданието става над ${ZADANIE_MAX} знака. Съкрати добавката.` };
  return { ok: true, text };
}

/** Задачата на Мака не знае личния код, затова пише {LINK} — тук става истинският линк. */
export function slozhiLink(text: string | null | undefined, url: string): string {
  return (text ?? "").split("{LINK}").join(url);
}

export function chistTekst(s: unknown, max: number): string {
  return chist(s).slice(0, max);
}

/** Значката за статуса — еднакво в картона, „Демота“ и портала. */
export const STATUS_ZNACHKA: Record<ZayavkaStatus, string> = {
  nova: "🕓 Поръчано",
  v_rabota: "⚙️ Строи се",
  gotovo: "✅ Готово",
  problem: "⚠️ Трябва още от теб",
  otkazana: "✖ Отказано",
};

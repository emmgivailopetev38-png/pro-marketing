/**
 * „Пулс“ — чистата логика: проверка на събитието, превод на Telegram съобщенията,
 * тихите часове и товарът на известието. Без база и без мрежа.
 */
import { z } from "zod";
import {
  PULS_TEMA_INFO,
  PULS_TEMI,
  PULS_VAZHNOSTI,
  type NovoSabitie,
  type PulsNastroiki,
  type PulsPushTovar,
  type PulsSabitie,
  type PulsTema,
  type PulsVazhnost,
} from "./types";

const TZ = "Europe/Sofia";
const NASHI_HOSTOVE = new Set(["promarketing.pw", "www.promarketing.pw"]);

/** Реже по знаци (не по половин емоджи) и слага „…“. */
export function skasi(s: string, max: number): string {
  const znaci = Array.from(s);
  return znaci.length <= max ? s : `${znaci.slice(0, max - 1).join("").trimEnd()}…`;
}

/** Само път в сайта („/…“, но не „//…“ и „/\…“) или пълен https адрес. */
export function eDobarUrl(u: string): boolean {
  if (/[\s\\\u0000-\u001f]/.test(u)) return false;
  if (u.startsWith("/")) return !u.startsWith("//");
  if (!u.startsWith("https://")) return false;
  try {
    return new URL(u).hostname.length > 0;
  } catch {
    return false;
  }
}

/** Адрес от нашия сайт → относителен път; чуждият https остава; другото → null. */
export function otnositelen(u: string | null | undefined): string | null {
  if (!u) return null;
  try {
    const x = new URL(u);
    if (NASHI_HOSTOVE.has(x.hostname)) return `${x.pathname}${x.search}${x.hash}`;
  } catch {
    // не е пълен адрес — може да е път
  }
  return eDobarUrl(u) ? u : null;
}

const prazno = (v: unknown) => (typeof v === "string" && v.trim() === "" ? null : v);

const shema = z.object({
  tema: z.enum(PULS_TEMI),
  zaglavie: z.string().trim().min(1).max(200),
  tekst: z.preprocess(prazno, z.string().trim().max(2000).nullish()),
  url: z.preprocess(prazno, z.string().trim().max(1000).refine(eDobarUrl, "url е само /път или https://…").nullish()),
  vazhnost: z.enum(PULS_VAZHNOSTI).optional(),
  izvor: z.string().trim().min(1).max(80).optional(),
  dedupe_key: z.preprocess(prazno, z.string().trim().max(200).nullish()),
  danni: z.record(z.string(), z.unknown()).optional(),
});

export type ProverkaSabitie = { ok: true; s: NovoSabitie } | { ok: false; greshka: string };

export function validiraiSabitie(vhod: unknown): ProverkaSabitie {
  const r = shema.safeParse(vhod);
  if (r.success) return { ok: true, s: r.data };
  const i = r.error.issues[0];
  return { ok: false, greshka: `${i?.path.join(".") || "събитие"}: ${i?.message ?? "невалидно"}` };
}

function bezEtiketi(html: string): string {
  return html
    .replace(/<[^>]*>/g, "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&"); // последно, за да не се декодира два пъти
}

/** Telegram HTML → заглавие (първият непразен ред), текст (останалото) и адрес. */
export function otTelegram(
  html: string,
  buttons?: { text: string; url: string }[]
): { zaglavie: string; tekst: string | null; url: string | null } {
  // Ред, който е само връзка към картона, е бутонът „Отвори“ — не е текст.
  const vrazka = /<a\s[^>]*href="([^"]+)"[^>]*>/i.exec(html)?.[1];
  const redove = html
    .split("\n")
    .filter((r) => !/^\s*<a\s[^>]*>[^<]*<\/a>\s*$/i.test(r))
    .map((r) => bezEtiketi(r).trim());
  const parvi = redove.findIndex((r) => r !== "");
  const cial = parvi === -1 ? "Известие" : redove[parvi];
  const ostatak = parvi === -1 ? "" : redove.slice(parvi + 1).join("\n").replace(/\n{3,}/g, "\n\n").trim();
  // Дългият първи ред не се губи: целият отива в текста.
  const rezan = Array.from(cial).length > 140;
  const tekst = [rezan ? cial : "", ostatak].filter(Boolean).join("\n");
  return {
    zaglavie: skasi(cial, 140),
    tekst: tekst ? skasi(tekst, 2000) : null,
    url: otnositelen(buttons?.[0]?.url ?? (vrazka ? bezEtiketi(vrazka) : null)),
  };
}

/** Груба тема по думите — само за места, които не са си казали темата. */
export function temaOtTekst(tekst: string): { tema: PulsTema; vazhnost: PulsVazhnost } {
  const t = tekst.toLowerCase();
  const tema: PulsTema = /оферт/.test(t)
    ? "prodazhba"
    : /плащан|плати|фактур|проформ/.test(t)
      ? "pari"
      : /лийд|запитван/.test(t)
        ? "zapitvane"
        : /срещ/.test(t)
          ? "sreshta"
          : /имейл|писмо|писма/.test(t)
            ? "imeil"
            : "sistema";
  return { tema, vazhnost: "normalno" };
}

/** Часът 0–23 в София — лятното и зимното време идват от Intl. */
export function chasSofia(now: Date): number {
  return Number(new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "2-digit", hourCycle: "h23" }).format(now));
}

/** „2026-12-22“ — денят в София (за ключовете срещу повторение). */
export function denSofia(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

export function vTihChas(now: Date, n: Pick<PulsNastroiki, "tih_ot" | "tih_do">): boolean {
  if (n.tih_ot === n.tih_do) return false;
  const h = chasSofia(now);
  return n.tih_ot < n.tih_do ? h >= n.tih_ot && h < n.tih_do : h >= n.tih_ot || h < n.tih_do;
}

export function daPratimIzvestie(
  s: Pick<NovoSabitie, "tema" | "vazhnost">,
  n: PulsNastroiki,
  now: Date
): boolean {
  const v = s.vazhnost ?? "normalno";
  if (v === "tiho") return false;
  if (n.temi[s.tema] === false) return false; // изключената тема печели и над „важно“
  return v === "vazhno" || !vTihChas(now, n);
}

/** Започва ли вече с емоджи — тогава второ не се слага. */
const EMOJI_OTPRED = /^\p{Extended_Pictographic}/u;

export function pushTovar(
  s: Pick<PulsSabitie, "id" | "tema" | "zaglavie" | "tekst">,
  neprocheteni: number
): PulsPushTovar {
  const z = EMOJI_OTPRED.test(s.zaglavie) ? s.zaglavie : `${PULS_TEMA_INFO[s.tema].emoji} ${s.zaglavie}`;
  return {
    id: s.id,
    tema: s.tema,
    zaglavie: z,
    tekst: s.tekst ? skasi(s.tekst, 180) : null,
    otvori: `/puls?s=${encodeURIComponent(s.id)}`,
    neprocheteni,
  };
}

/** Един ключ за „записана среща“ отвсякъде: човек + час. Така Cal, синхронът и /ekip дават едно събитие. */
export function klyuchSreshta(
  vid: "zapisana" | "otmenena" | "premestena",
  a: { email?: string | null; phone?: string | null; name?: string | null; iso: string }
): string {
  const cifri = (a.phone ?? "").replace(/\D/g, "").slice(-9);
  // „bez-imeil@“ и „unknown@“ са плейсхолдъри — с тях двама души биха се слели.
  const imeil = (a.email ?? "").trim().toLowerCase().replace(/^(bez-imeil|unknown)@.*$/, "");
  // Телефонът е първи: гласовата рецепция и екипът често нямат истински имейл.
  const koi = cifri.length === 9 ? cifri : imeil || (a.name ?? "").trim().toLowerCase() || "?";
  const ms = Date.parse(a.iso);
  const kogato = Number.isFinite(ms) ? new Date(ms).toISOString().slice(0, 16) : a.iso;
  return skasi(`sreshta:${vid}:${koi}:${kogato}`, 200);
}

/**
 * Всички ключове, по които същата среща може да дойде: Cal дава телефон и имейл,
 * синхронът на календара често само имейл. Пазят се в `danni.klyuchove` и
 * zapishiPuls ги сверява, за да няма второ известие за една среща.
 */
export function klyuchoveSreshta(
  vid: "zapisana" | "otmenena" | "premestena",
  a: { email?: string | null; phone?: string | null; name?: string | null; iso: string }
): string[] {
  const samo = [klyuchSreshta(vid, { phone: a.phone, iso: a.iso }), klyuchSreshta(vid, { email: a.email, iso: a.iso })].filter(
    (k) => !k.includes(":?:")
  );
  return [...new Set([klyuchSreshta(vid, a), ...samo])];
}

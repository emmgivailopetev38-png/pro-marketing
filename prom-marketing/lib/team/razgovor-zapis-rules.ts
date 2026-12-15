/**
 * Записите от разговорите на сетъра (15.12.2026, Ивайло: „Сезер да си записва разговорите
 * максимално лесно“). Два вида:
 *   glasova  — „🎙 Кажи какво стана“: гласова бележка от микрофона, 3–180 s, преписва се в
 *              полето за бележка, за да я поправи и запази;
 *   razgovor — „📎 Качи запис на разговора“: файлът от записващото приложение на телефона,
 *              до 50 MB, преписът идва във фон и се вижда в картона.
 * Файлът отива ДИРЕКТНО от браузъра в частния бъкет (подписан линк за качване) — тялото на
 * заявка към Vercel е до ~4,5 MB. Чисти правила, без база и без "server-only".
 */
import { isKonsultant } from "./types";

export const ZAPIS_BUCKET = "ekip-razgovori";
export const ZAPIS_TABLE = "ekip_razgovor_zapisi";

export const ZAPIS_VIDOVE = ["glasova", "razgovor"] as const;
export type ZapisVid = (typeof ZAPIS_VIDOVE)[number];

export const GLASOVA_MIN_S = 3;
export const GLASOVA_MAX_S = 180;
export const MB = 1024 * 1024;
export const MAX_BYTES: Record<ZapisVid, number> = { glasova: 15 * MB, razgovor: 50 * MB };

/** Подписаният линк за слушане живее кратко — колкото да се пусне плейърът. */
export const SLUSHANE_TTL_S = 15 * 60;

/** Редът до „Качи запис“: кажи го в началото на разговора. */
export const SAGLASIE_TEKST = "Качвай само разговор, за който човекът знае, че се записва. Кажи го в началото: „Разговорът се записва.“";

/** Разширение → типът, с който файлът влиза в бъкета (телефоните често не казват типа). */
const EXT_MIME: Record<string, string> = {
  m4a: "audio/mp4",
  mp4: "audio/mp4",
  mp3: "audio/mpeg",
  wav: "audio/wav",
  aac: "audio/aac",
  amr: "audio/amr",
  ogg: "audio/ogg",
  oga: "audio/ogg",
  opus: "audio/ogg",
  webm: "audio/webm",
  "3gp": "audio/3gpp",
  "3gpp": "audio/3gpp",
};

/** Типовете, които бъкетът приема (виж миграцията) — каноничните от EXT_MIME. */
export const ZAPIS_MIMES = [...new Set(Object.values(EXT_MIME))];

const MIME_ALIAS: Record<string, string> = {
  "audio/x-m4a": "audio/mp4",
  "audio/m4a": "audio/mp4",
  "audio/mp4a-latm": "audio/mp4",
  "video/mp4": "audio/mp4",
  "audio/mp3": "audio/mpeg",
  "audio/x-wav": "audio/wav",
  "audio/wave": "audio/wav",
  "audio/vnd.wave": "audio/wav",
  "audio/x-aac": "audio/aac",
  "audio/aacp": "audio/aac",
  "audio/amr-wb": "audio/amr",
  "audio/opus": "audio/ogg",
  "video/webm": "audio/webm",
  "video/3gpp": "audio/3gpp",
  "video/ogg": "audio/ogg",
};

/** Разширението от името на файла, малки букви, без точката. */
export function extOf(name: string | null | undefined): string {
  const m = (name ?? "").toLowerCase().match(/\.([a-z0-9]{2,5})$/);
  return m ? m[1] : "";
}

/**
 * Каноничният тип: от типа, който казва браузърът (без „;codecs=…“), иначе от разширението.
 * null = не е звук, който приемаме.
 */
export function normalizeMime(type: string | null | undefined, name?: string | null): string | null {
  const t = (type ?? "").toLowerCase().split(";")[0].trim();
  const fromType = MIME_ALIAS[t] ?? (ZAPIS_MIMES.includes(t) ? t : null);
  if (fromType) return fromType;
  return EXT_MIME[extOf(name)] ?? null;
}

/** Разширението, с което се пази файлът в бъкета. */
export function extForMime(mime: string): string {
  switch (mime) {
    case "audio/mp4":
      return "m4a";
    case "audio/mpeg":
      return "mp3";
    case "audio/3gpp":
      return "3gp";
    default:
      return mime.split("/")[1] ?? "bin";
  }
}

export interface ZapisVhod {
  vid: string;
  mime: string | null | undefined;
  name?: string | null;
  size: number;
  /** продължителност в секунди, ако е известна */
  sekundi?: number | null;
}

/** null = приемаме; иначе — грешката за екрана. */
export function proveriZapis(z: ZapisVhod): string | null {
  if (!(ZAPIS_VIDOVE as readonly string[]).includes(z.vid)) return "Непознат вид запис.";
  const vid = z.vid as ZapisVid;
  if (!normalizeMime(z.mime, z.name)) return "Това не е звуков файл, който приемаме (m4a, mp3, wav, aac, amr, ogg, 3gp).";
  if (!Number.isFinite(z.size) || z.size <= 0) return "Файлът е празен.";
  if (z.size > MAX_BYTES[vid]) return `Файлът е над ${MAX_BYTES[vid] / MB} MB.`;
  if (vid === "glasova" && z.sekundi != null) {
    if (z.sekundi < GLASOVA_MIN_S) return `Бележката е под ${GLASOVA_MIN_S} секунди. Кажи още малко.`;
    if (z.sekundi > GLASOVA_MAX_S + 5) return `Бележката е над ${GLASOVA_MAX_S / 60} минути.`;
  }
  return null;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (s: string | null | undefined): boolean => UUID.test(s ?? "");

/** Пътят в бъкета: <картон>/<запис>.<разш>. Само uuid-и — нищо от потребителя в пътя. */
export function zapisPat(contactId: string, zapisId: string, mime: string): string | null {
  if (!isUuid(contactId) || !isUuid(zapisId)) return null;
  return `${contactId.toLowerCase()}/${zapisId.toLowerCase()}.${extForMime(mime)}`;
}

/** Състоянията на преписа. */
export const PREPIS_STATUSI = ["chaka", "gotov", "greshka", "bez_kluch"] as const;
export type PrepisStatus = (typeof PREPIS_STATUSI)[number];

export function prepisEtiket(s: string | null | undefined): string {
  switch (s) {
    case "gotov":
      return "преписан";
    case "chaka":
      return "преписва се…";
    case "bez_kluch":
      return "без препис (няма ключ за ElevenLabs)";
    case "greshka":
      return "преписът не стана";
    default:
      return "";
  }
}

type Kto = { kind: "owner" } | { kind: "member"; member: { id: string; role: string; org?: string | null } };

/**
 * Кой чува записа: Ивайло, мениджърът (шефовете) и който го е качил. Консултантът само чете —
 * вижда, че има запис, но не го чува. Клоузърът чува само своите.
 */
export function mozheDaChuva(kto: Kto, kachilMemberId: string | null | undefined): boolean {
  if (kto.kind === "owner") return true;
  if (isKonsultant(kto.member)) return false;
  if (kto.member.role === "manager") return true;
  return !!kachilMemberId && kto.member.id === kachilMemberId;
}

/** Кой тип да ползва MediaRecorder: iOS Safari — audio/mp4, Android/Chrome — audio/webm. */
export const RECORDER_MIMES = ["audio/mp4", "audio/webm;codecs=opus", "audio/webm", "audio/ogg;codecs=opus"] as const;

export function izberiRecorderMime(isTypeSupported: (t: string) => boolean): string | null {
  for (const t of RECORDER_MIMES) {
    try {
      if (isTypeSupported(t)) return t;
    } catch {
      // стар браузър без проверката
    }
  }
  return null;
}

/** 23 → „0:23“, 125 → „2:05“. */
export function vreme(sekundi: number | null | undefined): string {
  const s = Math.max(0, Math.round(sekundi ?? 0));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** Какво влиза в бележката, когато преписът го няма — следа, че има гласова бележка. */
export function glasovaSleda(sekundi: number | null | undefined): string {
  return `🎙 гласова бележка ${vreme(sekundi)}`;
}

/** ElevenLabs Speech-to-Text: моделът и езикът (docs: POST /v1/speech-to-text, multipart). */
export const STT_URL = "https://api.elevenlabs.io/v1/speech-to-text";
export const STT_MODEL = "scribe_v2";
export const STT_EZIK = "bg";

/** Текстът от отговора на ElevenLabs (`text`; при многоканален — `transcripts[].text`). */
export function sttTekst(json: unknown): string | null {
  if (!json || typeof json !== "object") return null;
  const o = json as { text?: unknown; transcripts?: Array<{ text?: unknown }> };
  if (typeof o.text === "string" && o.text.trim()) return o.text.trim();
  if (Array.isArray(o.transcripts)) {
    const t = o.transcripts
      .map((x) => (typeof x?.text === "string" ? x.text.trim() : ""))
      .filter(Boolean)
      .join("\n");
    return t || null;
  }
  return null;
}

/** Ключът: първо ELEVENLABS_STT_KEY, после ELEVENLABS_API_KEY (както /api/suvetnik/token). */
export function sttKluch(env: Record<string, string | undefined>): string | null {
  return env.ELEVENLABS_STT_KEY || env.ELEVENLABS_API_KEY || null;
}

/** Таблицата я няма (миграцията не е пусната) — грешката на PostgREST/Postgres. */
export function lipsvaTablica(err: { code?: string | null; message?: string | null } | null | undefined): boolean {
  if (!err) return false;
  if (err.code === "42P01" || err.code === "PGRST205") return true;
  return /does not exist|could not find the table/i.test(err.message ?? "");
}

/** Един запис за показване — в картона и на картата (линкът е по желание). */
export interface ZapisKratko {
  id: string;
  vid: ZapisVid;
  prodalzhitelnost_s: number | null;
  prepis: string | null;
  prepis_status: string;
  created_by: string | null;
  created_at: string;
  /** подписан линк; null/липсва = не го чува или се взима с бутон */
  url?: string | null;
}

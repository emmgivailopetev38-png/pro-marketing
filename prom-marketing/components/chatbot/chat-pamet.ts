/* Паметта на чата: сесия, посетител и разговор. Всичко, прочетено от браузъра, се проверява
   поле по поле: повреден или стар запис се изхвърля, вместо да счупи прозореца. */

import type { Buton, Deistvie, Sastoyanie } from "@/lib/chatbot/gotovi";
import type { ZaFormata } from "@/lib/chatbot/gotovi/tipove";
import { umen } from "@/lib/chatbot/gotovi/umen";
import { chistoIme, chistoKanal, chistoKoga } from "@/lib/chatbot/gotovi/umen/ime-koga";
import { chistoSastoyanie } from "@/lib/chatbot/gotovi/umen/sastoyanie";
import type { ChatZapis } from "@/lib/chatbot/gotovi/zapis";
import { OT_KEY, RAZGOVOR_KEY, SESSION_KEY, VISITOR_KEY } from "./chat-klyuchove";

export const NAI_MNOGO_SAOBSHTENIYA = 40;

export interface Saobshtenie {
  id: number;
  ot: "chovek" | "bot";
  tekst: string;
}

export interface FormaDanni {
  telefon?: string;
  imeil?: string;
}

export interface Razgovor {
  saobshteniya: Saobshtenie[];
  /** Бутоните под последния отговор. */
  butoni: Buton[];
  sastoyanie: Sastoyanie;
  /** Отворена ли е формата „остави телефон“ и с какво е попълнена. */
  forma: FormaDanni | null;
  /** Поискал е да не го търсим и оттогава не е поискал друго: голият номер тогава не е лийд. */
  otkazal?: true;
  /** Името, удобното време и каналът, казани в чата. Само в този раздел; тръгват чак с формата. */
  zaFormata?: ZaFormata;
}

export type Posetitel = NonNullable<ChatZapis["visitor"]>;

export function novRazgovor(pat: string | null = null): Razgovor {
  const p = umen.pozdravZa(pat);
  return {
    saobshteniya: [{ id: 1, ot: "bot", tekst: p.otgovor }],
    butoni: p.butoni,
    sastoyanie: p.sastoyanie,
    forma: null,
  };
}

const obekt = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const niz = (v: unknown): v is string => typeof v === "string" && v.length > 0;

/** Само наши страници, телефон, Viber и имейл. Без интервали и обратни черти: браузърът ги маха и „/\t/zlo.bg“ става чужд сайт. */
export const pozvolenAdres = (adres: unknown): adres is string =>
  niz(adres) && /^(?:\/(?![/\\])|tel:|viber:|mailto:)[^\s\\]*$/.test(adres);

function chetiDeistvie(v: unknown): Deistvie | null {
  if (!obekt(v)) return null;
  if (v.vid === "zapisvane") return { vid: "zapisvane" };
  if (v.vid === "forma") return { vid: "forma", ...chetiForma(v) };
  if (v.vid === "vrazka" && pozvolenAdres(v.adres)) return { vid: "vrazka", adres: v.adres };
  return null;
}

function chetiForma(v: Record<string, unknown>): FormaDanni {
  return { ...(niz(v.telefon) ? { telefon: v.telefon } : {}), ...(niz(v.imeil) ? { imeil: v.imeil } : {}) };
}

function chetiButon(v: unknown): Buton | null {
  if (!obekt(v) || !niz(v.tekst)) return null;
  const deistvie = v.deistvie === undefined ? undefined : chetiDeistvie(v.deistvie);
  if (deistvie === null) return null;
  return {
    tekst: v.tekst,
    ...(niz(v.kam) ? { kam: v.kam } : {}),
    ...(deistvie ? { deistvie } : {}),
    ...(v.glaven === true ? { glaven: true } : {}),
  };
}

/** Приема само каквото чатът сам би извадил от текст: в бележката на лийда не влиза друго. */
function chetiZaFormata(v: unknown): ZaFormata | null {
  if (!obekt(v)) return null;
  const ime = chistoIme(v.ime);
  const koga = chistoKoga(v.koga);
  const kanal = chistoKanal(v.kanal);
  return ime || koga || kanal ? { ...(ime ? { ime } : {}), ...(koga ? { koga } : {}), ...(kanal ? { kanal } : {}) } : null;
}

/** null = няма запис или е повреден. */
export function razchetiRazgovor(surovo: string | null): Razgovor | null {
  if (!surovo) return null;
  try {
    const v: unknown = JSON.parse(surovo);
    if (!obekt(v) || !Array.isArray(v.saobshteniya) || !Array.isArray(v.butoni) || !obekt(v.sastoyanie)) return null;
    const saobshteniya = v.saobshteniya
      .filter((m): m is Record<string, unknown> => obekt(m) && niz(m.tekst) && (m.ot === "chovek" || m.ot === "bot"))
      .slice(-NAI_MNOGO_SAOBSHTENIYA)
      // номерата се раздават наново: два еднакви биха объркали списъка на React
      .map((m, i): Saobshtenie => ({ id: i + 1, ot: m.ot as Saobshtenie["ot"], tekst: m.tekst as string }));
    if (saobshteniya.length === 0) return null;
    const zaFormata = chetiZaFormata(v.zaFormata);
    return {
      saobshteniya,
      butoni: v.butoni.map(chetiButon).filter((b): b is Buton => b !== null),
      sastoyanie: chistoSastoyanie(v.sastoyanie),
      forma: obekt(v.forma) ? chetiForma(v.forma) : null,
      ...(v.otkazal === true ? { otkazal: true as const } : {}),
      ...(zaFormata ? { zaFormata } : {}),
    };
  } catch {
    return null;
  }
}

export function chetiRazgovor(): Razgovor | null {
  try {
    return razchetiRazgovor(window.sessionStorage.getItem(RAZGOVOR_KEY));
  } catch {
    return null;
  }
}

export function zapaziRazgovor(r: Razgovor): void {
  try {
    window.sessionStorage.setItem(RAZGOVOR_KEY, JSON.stringify(r));
  } catch {
    /* пълна или забранена памет: разговорът остава само на екрана */
  }
}

/** Същото изискване като z.email() в zapis.ts: негоден имейл би отхвърлил целия запис. */
const IMEIL = /^(?!\.)(?!.*\.\.)[\w'+.-]*[\w+-]@([a-z0-9][a-z0-9-]*\.)+[a-z]{2,}$/i;
/** Едно правило за целия чат: каквото формата приеме за имейл, това влиза и в дневника. */
export const imeilStava = (imeil: string): boolean => IMEIL.test(imeil);

export function chistPosetitel(v: unknown): Posetitel {
  if (!obekt(v)) return {};
  return {
    ...(niz(v.name) ? { name: v.name.slice(0, 120) } : {}),
    ...(niz(v.email) && imeilStava(v.email) ? { email: v.email } : {}),
    ...(niz(v.phone) ? { phone: v.phone.slice(0, 40) } : {}),
  };
}

/** Колко стоят името, телефонът и номерът на разговора в браузъра (политиката, раздел 2в). */
export const SROK_MS = 365 * 24 * 3600_000;

let sesiyaBezPamet: string | null = null;

/**
 * Изтеклото се маха при следващото ползване на чата. Датата е една обща: записите от стария чат
 * нямат своя и започват да броят от първото отваряне на новия.
 */
function izchistiStaro(): void {
  const ot = Number(window.localStorage.getItem(OT_KEY));
  if (ot > 0 && Date.now() - ot <= SROK_MS) return;
  if (ot > 0) {
    window.localStorage.removeItem(VISITOR_KEY);
    window.localStorage.removeItem(SESSION_KEY);
    sesiyaBezPamet = null;
  }
  window.localStorage.setItem(OT_KEY, String(Date.now()));
}

export function chetiPosetitel(): Posetitel {
  try {
    izchistiStaro();
    return chistPosetitel(JSON.parse(window.localStorage.getItem(VISITOR_KEY) ?? "null"));
  } catch {
    return {};
  }
}

export function zapaziPosetitel(p: Posetitel): void {
  try {
    window.localStorage.setItem(VISITOR_KEY, JSON.stringify(p));
  } catch {
    /* нищо: лийдът вече е изпратен */
  }
}

/**
 * „Спрете да ме търсите“: името, номерът и имейлът се махат и от този браузър. Номерът на разговора
 * остава: по него сървърът знае за кого е отказът.
 */
export function zabraviPosetitel(): void {
  try {
    window.localStorage.removeItem(VISITOR_KEY);
  } catch {
    /* нищо */
  }
}

export function sesiya(): string {
  try {
    izchistiStaro();
    const stara = window.localStorage.getItem(SESSION_KEY);
    if (stara && stara.length >= 8 && stara.length <= 64) return stara;
  } catch {
    /* без памет: един номер за живота на страницата */
  }
  if (!sesiyaBezPamet) {
    const bait = crypto.getRandomValues(new Uint8Array(16));
    sesiyaBezPamet = Array.from(bait, (b) => b.toString(16).padStart(2, "0")).join("");
  }
  try {
    window.localStorage.setItem(SESSION_KEY, sesiyaBezPamet);
  } catch {
    /* виж горе */
  }
  return sesiyaBezPamet;
}

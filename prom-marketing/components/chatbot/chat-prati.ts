/* Какво излиза от чата: дневникът (фон, без чакане) и лийдът „остави телефон“. */

import { edinVid } from "@/lib/chatbot/gotovi";
import type { ChatZapis } from "@/lib/chatbot/gotovi/zapis";
import { CHAT_LIID } from "@/lib/leads/zvani-chovek";
import { sesiya, type Saobshtenie } from "./chat-pamet";

/** Сървърът приема до толкова. */
const NAI_DALAG_ADRES = 2000;

/**
 * Страницата и utm етикетите: по тях знаем откъде идва човекът. Останалото от адреса не се праща
 * (fbclid и gclid са рекламни номера на самия човек, политиката ги няма).
 */
export function adresNaStranicata(): string {
  const { origin, pathname, search } = window.location;
  const stranica = `${origin}${pathname}`.slice(0, NAI_DALAG_ADRES);
  let adres = stranica;
  for (const [ime, stoinost] of new URLSearchParams(search)) {
    if (!/^utm_/i.test(ime)) continue;
    const s = `${adres}${adres === stranica ? "?" : "&"}${new URLSearchParams([[ime, stoinost]])}`;
    // етикет, който не се побира, отпада цял: отрязан наполовина би сочил друга кампания
    if (s.length <= NAI_DALAG_ADRES) adres = s;
  }
  return adres;
}

/**
 * Записва в дневника. Не се чака и не може да счупи чата: отговорът вече е на екрана.
 * Името, телефонът и имейлът тръгват само с „liid“ (и с отказ, написан, докато той пътува), които
 * ги подават изрично: запомненото в браузъра е, за да идва формата попълнена, а не за да пътува с
 * всяко съобщение.
 */
export function vDnevnika(z: Pick<ChatZapis, "message" | "kam" | "sabitie" | "sastoyanie" | "visitor">): void {
  try {
    const tyalo: ChatZapis = { sessionId: sesiya(), ...z, sourceUrl: adresNaStranicata() };
    void fetch("/api/chatbot/message", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(tyalo),
      // бутонът към календара сменя страницата веднага: заявката трябва да я надживее
      keepalive: true,
    }).catch(() => {});
  } catch {
    /* без мрежа чатът работи по същия начин */
  }
}

export const cifri = (telefon: string): number => telefon.replace(/\D/g, "").length;

/** Български мобилен, написан по който и да е начин: 0888…, +359 888…, 00359 888…, +359 (0) 888… */
const MOBILEN = /^0(?:8[789]|9[89])/;

/**
 * Какво да поправи човекът в номера, или undefined, ако номерът става. Мобилният е точно 10 цифри:
 * с изпусната или излишна цифра лийдът влиза, но никой не може да му се обади.
 */
export function greshkaTelefon(telefon: string): string | undefined {
  if (cifri(telefon) < 8 || telefon.trim().length > 40) return "Провери номера: трябват поне 8 цифри.";
  const c = edinVid(telefon);
  return MOBILEN.test(c) && c.length !== 10 ? "Провери номера: мобилният е с 10 цифри." : undefined;
}
export const telefonStava = (telefon: string): boolean => greshkaTelefon(telefon) === undefined;

const NAI_DALGI_VAPROSI = 300;

/** По знаци, а не по UTF-16: половин емоджи прави записа негоден за базата и лийдът се губи. */
function srezhi(tekst: string, nai: number): string {
  const znaci = Array.from(tekst);
  return znaci.length > nai ? `${znaci.slice(0, nai - 1).join("")}…` : tekst;
}

/** Последните до 3 въпроса на човека, общо до 300 знака, по равно за всеки. */
export function vaprosite(saobshteniya: Saobshtenie[]): string {
  const posledni = saobshteniya.filter((m) => m.ot === "chovek").slice(-3);
  if (posledni.length === 0) return "";
  const razdelitel = " / ";
  const nai = Math.floor((NAI_DALGI_VAPROSI - razdelitel.length * (posledni.length - 1)) / posledni.length);
  return posledni
    .map((m) => m.tekst.replace(/\s+/g, " ").trim())
    .map((t) => srezhi(t, nai))
    .join(razdelitel);
}

/** Бележката на лийда. CHAT_LIID е ПЪРВО: по него Ели разбира, че няма съгласие за AI обаждане. */
export function belezhkaZaLiid(pat: string, saobshteniya: Saobshtenie[]): string {
  const v = vaprosite(saobshteniya);
  return `${CHAT_LIID} · остави телефон · ${pat.slice(0, 300)}${v ? ` · Попита: "${v}"` : ""}`;
}

export interface Liid {
  ime: string;
  telefon: string;
  imeil?: string;
}

/** true само когато сървърът е потвърдил записа. */
export async function pratiLiid(l: Liid, saobshteniya: Saobshtenie[]): Promise<boolean> {
  try {
    const res = await fetch("/api/leads/submit", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        full_name: l.ime,
        phone: l.telefon,
        ...(l.imeil ? { email: l.imeil } : {}),
        message: belezhkaZaLiid(window.location.pathname, saobshteniya),
      }),
      keepalive: true,
      // увисне ли връзката, човекът да види телефона за обаждане, а не вечно „Изпращам“
      signal: AbortSignal.timeout?.(20_000),
    });
    const json: unknown = await res.json();
    return res.ok && (json as { ok?: unknown } | null)?.ok === true;
  } catch {
    return false;
  }
}

/* Какво излиза от чата: дневникът (фон, без чакане) и лийдът „остави телефон“. */

import type { ChatZapis } from "@/lib/chatbot/gotovi/zapis";
import { CHAT_LIID } from "@/lib/leads/zvani-chovek";
import { chetiPosetitel, sesiya, type Saobshtenie } from "./chat-pamet";

/** Адресът на страницата. Дългите рекламни опашки се режат: сървърът приема до 2000 знака. */
function adresNaStranicata(): string {
  const { href, origin, pathname } = window.location;
  return href.length <= 2000 ? href : `${origin}${pathname}`;
}

/** Записва в дневника. Не се чака и не може да счупи чата: отговорът вече е на екрана. */
export function vDnevnika(z: Pick<ChatZapis, "message" | "kam" | "sabitie" | "sastoyanie" | "visitor">): void {
  try {
    const tyalo: ChatZapis = { sessionId: sesiya(), visitor: chetiPosetitel(), ...z, sourceUrl: adresNaStranicata() };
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
export const telefonStava = (telefon: string): boolean => cifri(telefon) >= 8 && telefon.trim().length <= 40;

const NAI_DALGI_VAPROSI = 300;

/** Последните до 3 въпроса на човека, общо до 300 знака, по равно за всеки. */
export function vaprosite(saobshteniya: Saobshtenie[]): string {
  const posledni = saobshteniya.filter((m) => m.ot === "chovek").slice(-3);
  if (posledni.length === 0) return "";
  const razdelitel = " / ";
  const nai = Math.floor((NAI_DALGI_VAPROSI - razdelitel.length * (posledni.length - 1)) / posledni.length);
  return posledni
    .map((m) => m.tekst.replace(/\s+/g, " ").trim())
    .map((t) => (t.length > nai ? `${t.slice(0, nai - 1)}…` : t))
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

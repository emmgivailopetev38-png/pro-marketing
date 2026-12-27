"use server";

import { headers } from "next/headers";
import { segashen, segashenIliGreshka } from "@/lib/afiliat/baza";
import { nadLimit } from "@/lib/afiliat/limiti";
import { TEMI } from "@/lib/afiliat/pomoshtnik/temi";
import { KLUCH_DANNI, KLUCH_DOPALNENIE, KLUCH_NERAZBRAN, KLUCH_NESIGUREN, KLUCH_POZDRAV, type PratiRezultat, type ZaDnevnika } from "@/lib/afiliat/pomoshtnik/tipove";
import { otbelezhiVidyani, pratiNaIvailo, zapishiVapros, zaredi, type ZaredenoSOtgovori } from "@/lib/afiliat/pomoshtnik/zapis";
import { clientIp } from "@/lib/uebinar/capi";

/* Действията на помощника в /afiliat. Всичко идва от браузъра, затова типовете се проверяват тук. */

const MIN = 60_000;
/** Отваряния на прозореца за 10 минути. Зад един адрес понякога стои цял офис или мобилна мрежа. */
const OTVARYANIA_GOST = 120;
const OTVARYANIA_VLYAZAL = 60;

const OBRAZEC_TEMA = /^[a-z0-9-]{1,80}$/;
const POZNATI_TEMI = new Set([...TEMI.map((t) => t.kluch), KLUCH_POZDRAV, KLUCH_NERAZBRAN, KLUCH_NESIGUREN, KLUCH_DOPALNENIE, KLUCH_DANNI]);
/** Темата влиза в „Най-питани теми“ в админа: измислен ключ се записва като „не разбра“. */
const poznataTema = (tema: string): string => (OBRAZEC_TEMA.test(tema) && POZNATI_TEMI.has(tema) ? tema : KLUCH_NERAZBRAN);

const adres = async (): Promise<string | null> => {
  const h = await headers();
  return clientIp(h.get("x-forwarded-for"), h.get("x-real-ip"));
};

/**
 * При отваряне на помощника: числата, линковете и отговорите на Ивайло. Падне ли базата, хвърля:
 * „гост“ би изтрил разговора на влезлия от екрана му. Над лимита също хвърля: чатът отговаря и без данните.
 */
export async function pomoshtnikZaredi(): Promise<ZaredenoSOtgovori> {
  const a = (await segashen()) ?? (await segashenIliGreshka());
  const nad = a ? nadLimit(`pomoshtnik-zaredi:${a.id}`, OTVARYANIA_VLYAZAL, 10 * MIN) : nadLimit(`pomoshtnik-zaredi-gost:${(await adres()) ?? "bez-ip"}`, OTVARYANIA_GOST, 10 * MIN);
  if (nad) throw new Error("Твърде много отваряния на помощника наведнъж.");
  return zaredi(a);
}

export async function pomoshtnikZapishi(v: ZaDnevnika): Promise<void> {
  if (typeof v?.tekst !== "string" || typeof v.tema !== "string") return;
  const a = await segashen();
  const tema = poznataTema(v.tema);
  const razbran = tema !== KLUCH_NERAZBRAN && tema !== KLUCH_NESIGUREN;
  await zapishiVapros(a, { tekst: v.tekst, tema, tochki: typeof v.tochki === "number" ? v.tochki : 0, razbran }, await adres());
}

export async function pomoshtnikPrati(v: { tekst: string }): Promise<PratiRezultat> {
  const a = await segashen();
  if (!a) return { ok: false, greshka: "Входът ти е изтекъл. Влез пак." };
  if (nadLimit(`pomoshtnik-prati:${a.id}`, 10, 10 * MIN)) return { ok: false, greshka: "Твърде много опити наведнъж. Пробвай пак след 10 минути." };
  return pratiNaIvailo(a, typeof v?.tekst === "string" ? v.tekst : "");
}

export async function pomoshtnikVidyani(ids: string[]): Promise<void> {
  const chisti = Array.isArray(ids) ? ids.filter((x): x is string => typeof x === "string").slice(0, 20) : [];
  if (!chisti.length) return;
  const a = await segashen();
  if (a) await otbelezhiVidyani(a, chisti);
}

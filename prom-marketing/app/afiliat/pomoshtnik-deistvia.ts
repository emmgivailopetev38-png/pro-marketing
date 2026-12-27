"use server";

import { headers } from "next/headers";
import { segashen, segashenIliGreshka } from "@/lib/afiliat/baza";
import { nadLimit } from "@/lib/afiliat/limiti";
import type { PratiRezultat, ZaDnevnika, Zaredeno } from "@/lib/afiliat/pomoshtnik/tipove";
import { otbelezhiVidyani, pratiNaIvailo, zapishiVapros, zaredi } from "@/lib/afiliat/pomoshtnik/zapis";
import { clientIp } from "@/lib/uebinar/capi";

/* Действията на помощника в /afiliat. Всичко идва от браузъра, затова типовете се проверяват тук. */

const MIN = 60_000;

/**
 * При отваряне на помощника: числата, линковете и отговорите на Ивайло. Падне ли базата, хвърля:
 * „гост“ би изтрил разговора на влезлия от екрана му.
 */
export async function pomoshtnikZaredi(): Promise<Zaredeno> {
  return zaredi((await segashen()) ?? (await segashenIliGreshka()));
}

export async function pomoshtnikZapishi(v: ZaDnevnika): Promise<void> {
  if (typeof v?.tekst !== "string" || typeof v.tema !== "string") return;
  const a = await segashen();
  const h = await headers();
  await zapishiVapros(a, { tekst: v.tekst, tema: v.tema, tochki: typeof v.tochki === "number" ? v.tochki : 0, razbran: v.razbran === true }, clientIp(h.get("x-forwarded-for"), h.get("x-real-ip")));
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

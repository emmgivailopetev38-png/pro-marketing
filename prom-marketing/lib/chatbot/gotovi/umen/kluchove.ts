/* ---------------------------------------------------------------------------
   Ключовете на обвивката: слоеният ключ казва какво е отговорено.

     „glasov-agent:cena“          тема и аспект
     „bolka:salon:glasov-agent“   болка на бранша, решена с услуга
     „ceni+srok“                  два въпроса в едно съобщение
     „vodach:salon:telefon“       докъде е стигнал водачът

   Ключът влиза в състоянието, в дневника и в бутоните, затова формата му е затворена.
--------------------------------------------------------------------------- */

import { DEMO_BRANSHOVE, type DemoBransh } from "@/lib/site/priziv";
import { dumi } from "../skelet";
import type { Aspekt } from "../tipove";
import { ASPEKTI_SPISAK } from "./temi";
import type { VodachBolka, VodachIzbor, VodachObem } from "./vodach";

export const NAI_DALAG_KLUCH = 60;
/** Обикновен или слоен ключ. Дължината се гледа отделно (NAI_DALAG_KLUCH), виж eKluch2. */
export const KLUCH2_RE = /^[a-z][a-z0-9-]*(?:[:+][a-z0-9-]+){0,4}$/;
/** Ключ на тема: само обикновен. */
export const TEMA_RE = /^[a-z][a-z0-9-]*$/;
/** Докъде е водачът в състоянието: без третия избор, защото след него водачът свършва. */
export const VODACH_RE = /^vodach(?::[a-z0-9-]+){0,2}$/;
export const OTP_RE = /^[0-9a-f]{8}$/;

export const K_UTOCHNI = "utochni";
export const K_POVTOR = "povtor";
export const K_POPRAVKA = "popravka";
export const K_DRUGO = "drugo";
export const K_TARSENE = "tarsene";
export const K_ZAKACHKA = "zakachka";
export const K_VODACH = "vodach";
export const K_KOE_E_ZA_MEN = "koe-e-za-men";
export const K_BOLKA = "bolka";

const SEGMENT = /^[a-z0-9-]+$/;
const BOLKI_NA_VODACHA: Record<VodachBolka, true> = { telefon: true, saobshteniya: true, oferti: true, reklama: true };
const OBEMI: Record<VodachObem, true> = { malko: true, sredno: true, mnogo: true };

const ima = <T extends string>(o: Record<T, unknown>, k: string): k is T => Object.prototype.hasOwnProperty.call(o, k);
const eAspekt = (k: string): k is Aspekt => (ASPEKTI_SPISAK as readonly string[]).includes(k);

export const eKluch2 = (k: string): boolean => k.length <= NAI_DALAG_KLUCH && KLUCH2_RE.test(k);

export function aspektKluch(tema: string, a: Aspekt): string {
  return `${tema}:${a}`;
}

export function otAspektKluch(k: string): { tema: string; aspekt: Aspekt } | null {
  if (!eKluch2(k)) return null;
  const [tema, aspekt, ...oshte] = k.split(":");
  if (oshte.length > 0 || !TEMA_RE.test(tema) || tema === K_BOLKA || tema === K_VODACH) return null;
  return aspekt !== undefined && eAspekt(aspekt) ? { tema, aspekt } : null;
}

export function bolkaKluch(bransh: DemoBransh, usluga: string): string {
  return `${K_BOLKA}:${bransh}:${usluga}`;
}

export function otBolkaKluch(k: string): { bransh: DemoBransh; usluga: string } | null {
  if (!eKluch2(k)) return null;
  const [vid, bransh, usluga, ...oshte] = k.split(":");
  if (vid !== K_BOLKA || oshte.length > 0 || bransh === undefined || usluga === undefined) return null;
  return ima(DEMO_BRANSHOVE, bransh) && TEMA_RE.test(usluga) ? { bransh, usluga } : null;
}

/** „a+b“. Не се ли събира в ключ (над 60 знака или твърде много части), остава първият. */
export function dveKluch(a: string, b: string): string {
  const k = `${a}+${b}`;
  return eKluch2(k) ? k : a;
}

export function otDveKluch(k: string): [string, string] | null {
  if (!eKluch2(k)) return null;
  const chasti = k.split("+");
  return chasti.length === 2 && chasti.every(eKluch2) ? [chasti[0], chasti[1]] : null;
}

/** Изборите вървят по ред, затова ключът спира при първия липсващ. */
export function vodachKluch(v: VodachIzbor): string {
  const izbrani: string[] = [];
  for (const x of [v.bransh, v.bolka, v.obem]) {
    if (!x) break;
    izbrani.push(x);
  }
  return [K_VODACH, ...izbrani].join(":");
}

export function otVodachKluch(k: string): VodachIzbor | null {
  if (!eKluch2(k)) return null;
  const [vid, bransh, bolka, obem, ...oshte] = k.split(":");
  if (vid !== K_VODACH || oshte.length > 0) return null;
  if (bransh === undefined) return {};
  if (!SEGMENT.test(bransh)) return null;
  if (bolka === undefined) return { bransh };
  if (!ima(BOLKI_NA_VODACHA, bolka)) return null;
  if (obem === undefined) return { bransh, bolka };
  return ima(OBEMI, obem) ? { bransh, bolka, obem } : null;
}

/** Думи без собствен смисъл. „Не“ НЕ е тук: „искам“ и „не искам“ са различни съобщения. */
const PALNEZH = new Set(dumi("а ами ама абе и е ли да за на в във с със се си ми ме ви ни го я ти че то това ще съм сте сме са моля пак още"));

/**
 * Осем шестнайсетични знака от подредените значещи думи на скелета. „Колко струва?“ и „а колко струва“
 * дават едно и също. Празен текст → "". Думите не могат да се прочетат обратно.
 */
export function otpechatak(tekst: string): string {
  const vsichki = dumi(tekst);
  if (vsichki.length === 0) return "";
  const znacheshti = vsichki.filter((d) => !PALNEZH.has(d));
  const red = [...new Set(znacheshti.length > 0 ? znacheshti : vsichki)].sort().join(" ");
  // FNV-1a, 32 бита: скелетът е само от латински букви, цифри и интервали
  let h = 0x811c9dc5;
  for (let i = 0; i < red.length; i++) h = Math.imul(h ^ red.charCodeAt(i), 0x01000193);
  return (h >>> 0).toString(16).padStart(8, "0");
}

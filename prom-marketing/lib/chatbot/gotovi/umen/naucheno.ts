/* „Научи чата“ е ОТЛОЖЕНО за фаза 2 (П8). Тук са само типът и неутралните стойности, без които
   обвивката не се компилира: чатът се държи така, все едно нищо не е научено. */

import type { Razbor } from "../dvigatel";
import type { Buton } from "../tipove";

/** `s` = скелетът на целия пример; `d` = значещите му скелетни думи. Суровият пример не стига до браузъра. */
export interface Naucheno {
  id: string;
  vid: "tema" | "otgovor";
  primeri: { s: string; d: string[] }[];
  kam?: string;
  etiket?: string;
  otgovor?: string;
}

export function chetiNaucheni(_v: unknown): Naucheno[] {
  return [];
}

export function mozheNaucheno(_r: Razbor): boolean {
  return false;
}

export function nameriNaucheno(_tekst: string, _n: Naucheno[]): { n: Naucheno; pravilo: "cyalo" | "dumi" } | null {
  return null;
}

export function butoniNaNaucheno(_n: Naucheno): Buton[] {
  return [];
}

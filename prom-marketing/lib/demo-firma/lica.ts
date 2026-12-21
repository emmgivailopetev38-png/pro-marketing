import { ADVOKAT } from "./advokat";
import { MAGAZIN } from "./magazin";
import { SCHETOVODSTVO } from "./schetovodstvo";
import type { Bransh, Chip, Lice, Sastoyanie } from "./tipove";

export const LICA: Record<Bransh, Lice> = {
  schetovodstvo: SCHETOVODSTVO,
  magazin: MAGAZIN,
  advokat: ADVOKAT,
};

export const REDA_LICA: readonly Bransh[] = ["schetovodstvo", "magazin", "advokat"];

export const NACHALNO: Sastoyanie = { uauGotovo: false };

/** Свободно написан въпрос → чипът с първата съвпадаща ключова дума или null (предава се на човек). */
export function namiChip(lice: Lice, tekst: string): Chip | null {
  const t = tekst.toLowerCase();
  return lice.vaprosi.chipove.find((c) => c.vapros.toLowerCase() === t || c.klyuchovi.some((k) => t.includes(k))) ?? null;
}

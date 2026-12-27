/* Търсенето в „Всички теми“: по думите в името, а после и по признаците на темата. */
import { dumi } from "@/lib/chatbot/gotovi/skelet";
import type { Predlozhenie } from "@/lib/afiliat/pomoshtnik/tipove";

const NAI_MNOGO = 20;

interface Grupi {
  vsichkiTemi: { ime: string; temi: Predlozhenie[] }[];
  predlozhi: (tekst: string, n?: number) => Predlozhenie[];
}

/** Всяка написана дума е начало на дума от името („клиен плат“); после темите, които чатът би предложил. */
export function tarsi(tekst: string, p: Grupi): (Predlozhenie & { grupa: string })[] {
  const tarseni = dumi(tekst);
  if (tarseni.length === 0) return [];
  const vsichki = p.vsichkiTemi.flatMap((g) => g.temi.map((t) => ({ ...t, grupa: g.ime })));
  const poIme = vsichki.filter((t) => {
    const ime = dumi(t.etiket);
    return tarseni.every((d) => ime.some((i) => i.startsWith(d)));
  });
  const poPriznak = p.predlozhi(tekst, 8).flatMap((x) => vsichki.find((t) => t.kluch === x.kluch) ?? []);
  return [...new Set([...poIme, ...poPriznak])].slice(0, NAI_MNOGO);
}

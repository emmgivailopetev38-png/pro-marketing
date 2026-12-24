import { chislo, evro, NBSP } from "@/lib/viz/format";

/** Сума във валутата на данните: „12,40 €“, „12,40 $“, „1 200 BGN“. Различни валути не се събират. */
export function pari(n: number, valuta: string, znaci?: number): string {
  if (valuta === "EUR") return evro(n, znaci);
  const sDrob = Math.abs(n) < 100 && Math.abs(n - Math.round(n)) > 0.004;
  const tekst = znaci === undefined ? chislo(n, sDrob ? 2 : 0, true) : chislo(n, znaci, true);
  return tekst + NBSP + (valuta === "USD" ? "$" : valuta);
}

/** Праг за скъп лийд: същият, по който /admin/ads боядисва цената в червено. */
export const PRAG_LIID = 10;

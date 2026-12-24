import { dataKratka, denNomer, denOtNomer } from "@/lib/viz/format";
import { suma } from "./obshto";
import { chistaMeta } from "./pari";
import type { MetaRed } from "./tipove";

const SEDMICI = 4;

/**
 * Рекламата по седмици, последните 28 дни. Валутите не се събират: води онази с най-голям
 * разход, другите се казват отделно. Седмица без нито един отчет е „няма измерване“, не нула.
 * Заявката носи отчетите от 1 януари, затова през януари прозорецът започва оттам и се казва така.
 */
export function smetniReklama(meta: MetaRed[], sega: Date) {
  const dnes = denNomer(sega)!;
  const palno = dnes - SEDMICI * 7 + 1;
  const parvi = Math.max(palno, denNomer(`${sega.getFullYear()}-01-01`)!);
  const redove = chistaMeta(meta).flatMap((r) => {
    const den = denNomer(r.report_date);
    return den !== null && den >= parvi && den <= dnes ? [{ den, valuta: r.currency || "EUR", razhod: suma(r.spend), liidove: suma(r.leads) }] : [];
  });
  const poValuta = new Map<string, number>();
  for (const r of redove) poValuta.set(r.valuta, (poValuta.get(r.valuta) ?? 0) + r.razhod);
  const valuti = [...poValuta.entries()].sort((a, b) => b[1] - a[1]);
  const valuta = valuti[0]?.[0] ?? "EUR";
  const nashi = redove.filter((r) => r.valuta === valuta);
  const nachala = Array.from({ length: SEDMICI }, (_, i) => palno + i * 7).filter((ot) => ot + 6 >= parvi);
  const sedmici = nachala.map((palnoOt) => {
    const ot = Math.max(palnoOt, parvi), do_ = palnoOt + 6;
    const v = nashi.filter((r) => r.den >= ot && r.den <= do_);
    const razhod = v.reduce((s, r) => s + r.razhod, 0);
    const liidove = v.reduce((s, r) => s + r.liidove, 0);
    return {
      ime: `${dataKratka(denOtNomer(ot))} – ${dataKratka(denOtNomer(do_))}`, kratko: dataKratka(denOtNomer(ot)),
      razhod: v.length ? razhod : null, liidove: v.length ? liidove : null, tsena: liidove > 0 ? razhod / liidove : null,
    };
  });
  const razhod = nashi.reduce((s, r) => s + r.razhod, 0);
  const liidove = nashi.reduce((s, r) => s + r.liidove, 0);
  return {
    sedmici, valuta, razhod, liidove,
    tsena: liidove > 0 ? razhod / liidove : null,
    drugi: valuti.slice(1).map(([v, s]) => ({ valuta: v, razhod: s })),
    ima: nashi.length > 0,
    period: parvi > palno ? "от 1 януари" : "последните 28 дни",
  };
}
export type Reklama = ReturnType<typeof smetniReklama>;

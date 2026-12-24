/** Общото на графиките в „Екип и табла“: типове, седмици по София, малки помощници. */
import { dataKratka, denNomer, denOtNomer, denSofia } from "@/lib/viz/format";

export interface Tablica {
  kolony: string[];
  redove: (string | number)[][];
}

/** Всяка графика тук носи извод (заглавие), таблица „Числата“ и празно състояние. */
export interface Grafika {
  zaglavie: string;
  izvod: string;
  tablica: Tablica;
  prazno: string | null;
}

/** Понеделникът на седмицата по София, „2026-12-21“; невалидна дата → null. */
export function ponedelnik(d: string | Date | null | undefined): string | null {
  const n = denNomer(d ?? null);
  if (n === null) return null;
  // 1970-01-01 (номер 0) е четвъртък.
  return denOtNomer(n - ((n + 3) % 7));
}

/** Последните `broi` седмици (понеделниците), най-старата първа; последната е текущата. */
export function sedmici(now: Date, broi = 8): string[] {
  const tazi = denNomer(ponedelnik(denSofia(now))) ?? 0;
  return Array.from({ length: broi }, (_, i) => denOtNomer(tazi - 7 * (broi - 1 - i)));
}

export interface SedmitsaRed {
  kluch: string;
  ime: string;
  kratko: string;
  novi: number;
  priklyucheni: number;
}

/** Кога са се появили и кога са приключени, по седмици — от истинските дати на редовете. */
export function poSedmici(
  redove: Array<{ created_at: string; resolved_at: string | null }>,
  now: Date,
  broi = 8
): SedmitsaRed[] {
  const out = sedmici(now, broi).map((k) => ({ kluch: k, ime: `седмицата от ${dataKratka(k)}`, kratko: dataKratka(k), novi: 0, priklyucheni: 0 }));
  const po = new Map(out.map((r) => [r.kluch, r]));
  for (const r of redove) {
    const n = po.get(ponedelnik(r.created_at) ?? "");
    if (n) n.novi += 1;
    const p = po.get(ponedelnik(r.resolved_at) ?? "");
    if (p) p.priklyucheni += 1;
  }
  return out;
}

/** Първото име — късият надпис под колона. */
export const parvoIme = (ime: string): string => ime.trim().split(/\s+/)[0] || ime;

import type { KalkulatorDanni, Pole } from "./tipove";

/* Сметката на калкулатора: само време, никога пари. */

export const nachalniStoinosti = (poleta: readonly Pole[]): Record<string, number> => Object.fromEntries(poleta.map((p) => [p.id, p.stoinost]));

/** Поправя написаното: не-число → началната стойност, извън границите → границата. */
export function vGranici(p: Pole, x: number): number {
  if (!Number.isFinite(x)) return p.stoinost;
  return Math.min(p.max, Math.max(p.min, x));
}

export function smetniChasove(k: Pick<KalkulatorDanni, "poleta" | "chasove">, v: Record<string, number>): number {
  const chisti = Object.fromEntries(k.poleta.map((p) => [p.id, vGranici(p, v[p.id])]));
  const ch = k.chasove ? k.chasove(chisti) : k.poleta.reduce((a, p) => a * chisti[p.id], 1) / 60;
  return Number.isFinite(ch) ? Math.max(0, ch) : 0;
}

/** 6.25 → „6 ч 15 мин“, закръглено НАДОЛУ до 5 минути, за да не е раздуто. */
export function tekstChasove(ch: number): string {
  const min = Math.floor((ch * 60 + 1e-6) / 5) * 5;
  const [h, m] = [Math.floor(min / 60), min % 60];
  if (!h) return `${m} мин`;
  return m ? `${h} ч ${m} мин` : `${h} ч`;
}

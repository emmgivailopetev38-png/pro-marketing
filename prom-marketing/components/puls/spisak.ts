// Чистите сметки зад лентата — без React, за да се тестват.
import type { PulsSabitie, PulsTema } from "@/lib/puls/types";
import { denEtiket, denNomer } from "./vreme";

export type Filtar = "vsichki" | PulsTema;

/** Слива нови редове в списъка: по id, новата версия печели, най-новото първо. */
export function slei(stari: PulsSabitie[], novi: PulsSabitie[]): PulsSabitie[] {
  const m = new Map(stari.map((s) => [s.id, s]));
  for (const s of novi) m.set(s.id, s);
  return [...m.values()].sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
}

export function poDni(sabitia: PulsSabitie[], sega: string): { etiket: string; sabitia: PulsSabitie[] }[] {
  const dni: { nomer: number; etiket: string; sabitia: PulsSabitie[] }[] = [];
  for (const s of sabitia) {
    const nomer = denNomer(s.created_at);
    const posleden = dni.at(-1);
    if (posleden?.nomer === nomer) posleden.sabitia.push(s);
    else dni.push({ nomer, etiket: denEtiket(s.created_at, sega), sabitia: [s] });
  }
  return dni;
}

export const LINIA_CHASA = 12;
const DELENIA = 48;

export interface Udar { x: number; vazhno: boolean }

/** Пулсът на последните 12 часа: всяко деление (15 мин) със събитие е един удар. */
export function pulsLinia(sabitia: PulsSabitie[], sega: string, shirina: number, visochina: number): { pat: string; udari: Udar[]; broi: number } {
  const krai = Date.parse(sega);
  const prozorec = LINIA_CHASA * 3_600_000;
  const delenia = Array.from({ length: DELENIA }, () => ({ broi: 0, vazhno: false }));
  let broi = 0;
  for (const s of sabitia) {
    const predi = krai - Date.parse(s.created_at);
    if (predi >= prozorec) continue;
    broi++;
    const d = delenia[DELENIA - 1 - Math.floor((Math.max(0, predi) / prozorec) * DELENIA)];
    d.broi++;
    d.vazhno ||= s.vazhnost === "vazhno";
  }
  const w = shirina / DELENIA;
  const nula = visochina * 0.72;
  const udari: Udar[] = [];
  let pat = `M0 ${nula}`;
  delenia.forEach((d, i) => {
    if (!d.broi) return;
    const x = i * w;
    const h = nula * Math.min(0.92, 0.42 + 0.16 * d.broi + (d.vazhno ? 0.2 : 0));
    const t = (k: number, y: number) => `L${(x + w * k).toFixed(1)} ${y.toFixed(1)}`;
    pat += t(0, nula) + t(0.18, nula - 5) + t(0.32, nula + 5) + t(0.5, nula - h) + t(0.68, nula + visochina * 0.2) + t(0.84, nula - 3) + t(1, nula);
    udari.push({ x: x + w / 2, vazhno: d.vazhno });
  });
  return { pat: `${pat}L${shirina} ${nula}`, udari, broi };
}

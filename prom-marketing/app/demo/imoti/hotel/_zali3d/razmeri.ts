/* Общите размери на сградата в метри: касетите на тавана, подиумът, прозорците.
   Без three.js, за да ги ползват и сцената, и осветлението, и планът. */

import { oborudvane, VISOCHINA as H } from "./podredbi";
import type { ZalaKey } from "./tipove";

export const STENA = 0.2;
export const FOAYE = 7;
/** колко навътре (нагоре) влизат касетите в тавана */
export const KASETA_H = 0.26;
/** остъкляването към коридора: до тук е стъкло, нагоре е бордът с климатиците */
export const STAKLO_H = 2.72;
/** коридорът зад стъклото */
export const KORIDOR = 1.7;

export interface Kaseta {
  x: number;
  z: number;
  w: number;
  d: number;
}

/** Мрежата от касети: равни полета с греди по 34 cm и борд по стените. */
export function kaseti(zala: ZalaKey): Kaseta[] {
  const { d, sh, golyama } = oborudvane(zala);
  const bord = golyama ? 1.05 : 0.95;
  const greda = 0.34;
  const w = sh - 2 * bord;
  const l = d - 2 * bord;
  const kol = Math.max(2, Math.round((w + greda) / 2.75));
  const red = Math.max(2, Math.round((l + greda) / 2.45));
  const kw = (w - (kol - 1) * greda) / kol;
  const kd = (l - (red - 1) * greda) / red;
  const k: Kaseta[] = [];
  for (let r = 0; r < red; r++) for (let c = 0; c < kol; c++) k.push({ x: bord + kw / 2 + c * (kw + greda), z: bord + kd / 2 + r * (kd + greda), w: kw, d: kd });
  return k;
}

/** Луничките в борда: светят надолу по ламперията. */
export function lunichki(zala: ZalaKey): { x: number; z: number }[] {
  const { d, sh, golyama } = oborudvane(zala);
  const o = 0.42;
  const l: { x: number; z: number }[] = [];
  const po = (dalzh: number, stapka: number) => {
    const n = Math.max(2, Math.round((dalzh - 1.2) / stapka));
    return Array.from({ length: n }, (_, i) => 0.6 + ((dalzh - 1.2) * (i + 0.5)) / n);
  };
  for (const x of po(sh, 1.35)) l.push({ x, z: o }, { x, z: d - o });
  for (const z of po(d, 1.45)) {
    l.push({ x: golyama ? o : 0.62, z });
    l.push({ x: sh - o, z });
  }
  return l;
}

/** Ниският подиум пред екрана (само в голямата зала). */
export function podium(zala: ZalaKey) {
  const { golyama, sh } = oborudvane(zala);
  return golyama ? { h: 0.15, d: 1.6, x0: 0.03, x1: sh - 0.03 } : null;
}

/** Прозорците на лявата стена в слънчевата зала: равни полета между колоните. */
export const PROZOREC = { sh: 1.5, dolu: 0.12, gore: 2.86, duno: 0.24 };
export function prozorci(zala: ZalaKey): number[] {
  const { d, golyama } = oborudvane(zala);
  if (golyama) return [];
  const n = Math.max(2, Math.round(d / 2.6));
  return Array.from({ length: n }, (_, i) => (d * (i + 0.5)) / n);
}

export const TAVAN_H = H;

/* Тапицирана възглавница с шевове: мека дъга към ръба, хлътнали шевове с набръчкване около тях
   и кант по целия контур. За сивия стол от снимките на малката зала. */

import * as THREE from "three";
import { traba, type Kach, type T3 } from "./forma";
import { shum } from "./karti";

export interface Vazglavka {
  w: number;
  d: number;
  /** дебелина над и под канта */
  gore: number;
  dolu: number;
  /** колко са издути страните в план (0–1) и радиусът на ъглите (m) */
  agli: number;
  r: number;
  /** къде има шевове по двете оси (−1…1) — там мрежата е по-гъста */
  su: number[];
  sv: number[];
  /** разстояние до най-близкия шев (m) при (u, v); втори знак — само отгоре ли е */
  shev: (u: number, v: number, otgore: boolean) => number;
  /** допълнителна форма: извивка, провисване, издуване (m) */
  forma: (u: number, v: number, otgore: boolean) => number;
  /** широчината спрямо v (стеснение), 1 = без */
  shirina?: (v: number) => number;
}

/** Координати −1…1: равномерни, сгъстени към ръба и край шевовете. */
function delenie(n: number, shevove: number[], pol: number, fino: boolean, kray: number[]) {
  const t = new Set<number>(kray);
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * 2 - 1;
    t.add(Math.sign(a) * (1 - (1 - Math.abs(a)) ** 1.6));
  }
  for (const s of shevove) for (const e of fino ? [-0.016, -0.007, 0, 0.007, 0.016] : [-0.012, 0, 0.012]) t.add(Math.max(-1, Math.min(1, s + e / pol)));
  const r = [...t].sort((a, b) => a - b);
  // твърде близки линии правят остри триъгълници
  return r.filter((x, i) => i === 0 || i === r.length - 1 || x - r[i - 1] > 0.002 / pol);
}

export function tapicirana(p: Vazglavka, k: Kach): THREE.BufferGeometry[] {
  const ru = 1 - p.r / (p.w / 2);
  const rv = 1 - p.r / (p.d / 2);
  const agal = k.fino ? [0, 0.3, 0.55, 0.78] : [0, 0.55];
  const kray = (q: number) => agal.flatMap((a) => [q + (1 - q) * a, -q - (1 - q) * a]);
  const U = delenie(k.fino ? 9 : 5, p.su, p.w / 2, k.fino, kray(ru));
  const V = delenie(k.fino ? 9 : 5, p.sv, p.d / 2, k.fino, kray(rv));
  const shir = p.shirina ?? (() => 1);
  // квадратната мрежа се свива в правоъгълник със заоблени ъгли
  const zaobli = (u: number, v: number): [number, number] => {
    const a = (Math.abs(u) - ru) / (1 - ru);
    const b = (Math.abs(v) - rv) / (1 - rv);
    if (a <= 0 || b <= 0) return [u, v];
    const m = Math.max(a, b) / Math.hypot(a, b);
    return [Math.sign(u) * (ru + a * m * (1 - ru)), Math.sign(v) * (rv + b * m * (1 - rv))];
  };
  const plan = (u0: number, v0: number): [number, number] => {
    const [u, v] = zaobli(u0, v0);
    return izdui(u, v);
  };
  const izdui = (u: number, v: number): [number, number] => [(u * Math.sqrt(1 - p.agli * v * v * 0.5) * p.w * shir(v)) / 2, (v * Math.sqrt(1 - p.agli * u * u * 0.5) * p.d) / 2];
  const poz: number[] = [];
  const uv: number[] = [];
  const ind: number[] = [];
  const n = U.length;
  for (const otgore of [true, false]) {
    const o = poz.length / 3;
    const H = otgore ? p.gore : -p.dolu;
    V.forEach((v, j) =>
      U.forEach((u, i) => {
        const [x, z] = plan(u, v);
        const rab = Math.max(0, (1 - Math.abs(u) ** 9) * (1 - Math.abs(v) ** 9)) ** 0.4;
        const s = p.shev(u, v, otgore);
        const hlat = 0.009 * Math.exp(-((s / 0.0055) ** 2)) + 0.009 * Math.exp(-((s / 0.024) ** 2));
        const brachki = (shum(u * 9 + 4, v * 9 + (otgore ? 0 : 40)) - 0.5) * 0.007 * Math.exp(-s / 0.045) + (shum(u * 3.1 + 9, v * 3.3) - 0.5) * 0.004;
        const h = H * rab + (otgore ? 1 : -1) * (brachki - hlat) * rab;
        poz.push(x, h + p.forma(u, v, otgore), z);
        // платът продължава надолу по ръба
        const pad = Math.abs(H) * (1 - rab);
        uv.push(x + Math.sign(u) * pad * u ** 6, z + Math.sign(v) * pad * v ** 6);
        if (i && j) {
          const a = o + (j - 1) * n + i - 1;
          const b = a + n;
          if (otgore) ind.push(a, b, a + 1, b, b + 1, a + 1);
          else ind.push(a, a + 1, b, b, a + 1, b + 1);
        }
      }),
    );
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(poz, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(ind);
  g.computeVertexNormals();

  // кантът: тънък валик по линията, където се срещат двете половини
  const bez = (t: number[]) => t.filter((_, i) => i < t.length - 1);
  const ob = (t: number[]) => [...t].reverse();
  const kr: [number, number][] = [
    ...bez(U).map((u): [number, number] => [u, -1]),
    ...bez(V).map((v): [number, number] => [1, v]),
    ...bez(ob(U)).map((u): [number, number] => [u, 1]),
    ...bez(ob(V)).map((v): [number, number] => [-1, v]),
  ];
  const lin = kr.map(([u, v]): T3 => {
    const [x, z] = plan(u, v);
    return [x, p.forma(u, v, true), z];
  });
  return [g, traba(lin, 0.0048, k.fino ? 6 : 4, 0, true)];
}

/* Столовете и масите от снимките. Столът гледа към −z (облегалката е откъм +z).
   Голямата зала: черен конферентен стол на тръбна рамка и бюро с плътни крака.
   Малката: сив тапициран стол с шевове на тънка рамка-шейна и дъбова маса на метална рамка. */

import * as THREE from "three";
import { cil, kut, mesti, skos, slei, traba, vazglavka, type Kach, type T3 } from "./forma";

type G = THREE.BufferGeometry;

/** Възглавница, изправена като облегалка: дебелината става по z, наклон назад rx. */
function oblegalka(w: number, h: number, deb: number, nx: number, ny: number, izv: number, rx: number, x: number, y: number, z: number, agli = 0.07) {
  const g = vazglavka(w, deb, h, nx, ny, izv, 0.36, agli);
  g.rotateX(-Math.PI / 2);
  g.rotateX(rx);
  return mesti(g, x, y, z);
}

function stolGolyama(k: Kach) {
  const n = k.fino ? 8 : 5;
  const rad = k.fino ? 8 : 5;
  const plat: G[] = [];
  const met: G[] = [];
  plat.push(mesti(vazglavka(0.46, 0.052, 0.43, n, n, 0.006, 0.5, 0.09), 0, 0.462, -0.015));
  // облегалката е обла: краищата идват напред
  plat.push(oblegalka(0.45, 0.31, 0.042, n, k.fino ? 6 : 4, 0.045, 0.16, 0, 0.72, 0.232));
  // пластмасовият гръб
  met.push(oblegalka(0.462, 0.322, 0.02, n, 3, 0.046, 0.16, 0, 0.72, 0.256));
  met.push(kut(0.4, 0.012, 0.38, 0, 0.437, -0.015));
  for (const s of [-1, 1]) {
    const x = s * 0.225;
    // задният крак продължава в стойката на облегалката, предният носи седалката
    met.push(traba([[x * 1.05, 0.012, 0.255], [x, 0.43, 0.165], [x * 0.96, 0.6, 0.245], [x * 0.9, 0.82, 0.282]], 0.0112, rad, 0.05));
    met.push(traba([[x * 1.05, 0.012, -0.235], [x, 0.432, -0.195], [x, 0.432, 0.16]], 0.0112, rad, 0.05));
    for (const z of [0.255, -0.235]) met.push(cil(0.015, 0.022, x * 1.05, 0.011, z, rad + 2));
  }
  met.push(traba([[-0.225, 0.43, -0.17], [0.225, 0.43, -0.17]], 0.0095, rad, 0), traba([[-0.225, 0.43, 0.15], [0.225, 0.43, 0.15]], 0.0095, rad, 0));
  return { plat: slei(plat), met: slei(met) };
}

function stolMalka(k: Kach) {
  const n = k.fino ? 7 : 4;
  const rad = k.fino ? 7 : 5;
  const plat: G[] = [];
  const met: G[] = [];
  const S = 0.24;
  // седалката: две възглавници и челен валик — между тях личи шевът
  for (const s of [-1, 1]) plat.push(mesti(vazglavka(S, 0.105, 0.37, n, n, 0, 0.42, 0.05), (s * S) / 2, 0.45, 0.015));
  plat.push(mesti(vazglavka(0.482, 0.105, 0.115, n + 2, 5, 0, 0.45, 0.1), 0, 0.446, -0.205));
  plat.push(kut(0.45, 0.03, 0.42, 0, 0.415, -0.01));
  // облегалката: две долни и горна възглавница, леко назад
  for (const s of [-1, 1]) plat.push(oblegalka(S, 0.3, 0.1, n, n, 0, 0.17, (s * S) / 2, 0.63, 0.222));
  plat.push(oblegalka(0.485, 0.2, 0.115, n + 2, n, 0.012, 0.2, 0, 0.862, 0.262, 0.13));
  plat.push(oblegalka(0.462, 0.46, 0.03, n, 4, 0, 0.18, 0, 0.72, 0.268));
  // рамката-шейна: два извити пръта отстрани
  for (const s of [-1, 1]) {
    const x = s * 0.215;
    const pr: T3[] = [[x * 0.86, 0.405, -0.17], [x, 0.0085, -0.235], [x, 0.0085, 0.235], [x * 0.86, 0.405, 0.13]];
    met.push(traba(pr, 0.0075, rad, 0.05));
    met.push(traba([[x * 0.8, 0.405, 0.16], [x * 0.78, 0.5, 0.205], [x * 0.78, 0.62, 0.235]], 0.0075, rad, 0.05));
  }
  met.push(traba([[-0.19, 0.402, -0.16], [0.19, 0.402, -0.16]], 0.0075, rad, 0), traba([[-0.19, 0.402, 0.13], [0.19, 0.402, 0.13]], 0.0075, rad, 0));
  return { plat: slei(plat), met: slei(met) };
}

export const stol = (golyama: boolean, k: Kach) => (golyama ? stolGolyama(k) : stolMalka(k));

/** Маса L × D, височина 0,75. sreda — преградата е по средата (сяда се и от двете страни). */
export function masa(L: number, D: number, golyama: boolean, sreda: boolean) {
  const osn: G[] = [];
  if (golyama) {
    const plot = slei([skos(L, 0.03, D, 0, 0.735, 0, 0.0035)]);
    for (const s of [-1, 1]) osn.push(skos(0.03, 0.72, D - 0.12, s * (L / 2 - 0.13), 0.36, 0, 0.002));
    osn.push(skos(L - 0.29, 0.42, 0.022, 0, 0.5, sreda ? 0 : -D / 2 + 0.12, 0.002), skos(L - 0.29, 0.05, D - 0.16, 0, 0.695, 0, 0.002));
    return { plot, osnova: slei(osn) };
  }
  const plot = slei([skos(L, 0.026, D, 0, 0.737, 0, 0.003), ...(sreda ? [] : [skos(L - 0.12, 0.018, 0.2, 0, 0.3, -D / 2 + 0.16, 0.003)])]);
  // стоманена рамка 35 × 35
  const p = 0.034;
  for (const s of [-1, 1]) {
    for (const q of [-1, 1]) osn.push(skos(p, 0.72, p, s * (L / 2 - 0.035), 0.36, q * (D / 2 - 0.035), 0.003));
    osn.push(skos(p, p, D - 0.1, s * (L / 2 - 0.035), 0.707, 0, 0.003));
    if (!sreda) osn.push(kut(p * 0.8, p * 0.8, D - 0.1, s * (L / 2 - 0.035), 0.28, 0));
  }
  for (const q of [-1, 1]) osn.push(skos(L - 0.1, p, p, 0, 0.707, q * (D / 2 - 0.035), 0.003));
  return { plot, osnova: slei(osn) };
}

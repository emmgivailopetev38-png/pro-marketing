/* Столовете и масите от снимките. Столът гледа към −z (облегалката е откъм +z).
   Голямата зала: черен конферентен стол на тръбна рамка и бюро с плътни крака.
   Малката: сив тапициран стол с шевове на тънка рамка-шейна и дъбова маса на метална рамка. */

import * as THREE from "three";
import { cil, kut, mesti, skos, slei, traba, vazglavka, type Kach, type T3 } from "./forma";
import { tapicirana } from "./tapiceria";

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

/** Сивият стол от снимките: Т-образен шев на облегалката, възглавница за врата, шев по средата
    на седалката и по предния ръб, кант наоколо, рамка-шейна с тапи и плъзгачи. */
function stolMalka(k: Kach) {
  const rad = k.fino ? 7 : 5;
  const met: G[] = [];
  const PR = -0.52; // предният шев на седалката
  const sedalka = tapicirana(
    {
      w: 0.495, d: 0.475, gore: 0.06, dolu: 0.042, agli: 0.1, r: 0.075, su: [0], sv: [PR],
      shev: (u, v, g) => (g ? Math.min(Math.abs(v - PR) * 0.237, v > PR ? Math.abs(u) * 0.247 : 1) : 1),
      // предницата пада надолу, средата е леко хлътнала от сядане
      forma: (u, v, g) => -0.026 * Math.max(0, (-v - 0.45) / 0.55) ** 2 - (g ? 0.007 * (1 - u * u) * (1 - v * v) : 0) + 0.006 * u * u,
    },
    k,
  );
  for (const g of sedalka) mesti(g, 0, 0.452, 0.0);
  // Т-шевът: хоризонталният се огъва надолу към средата
  const T = (u: number) => 0.3 + 0.13 * u * u;
  const oblegalo = tapicirana(
    {
      w: 0.475, d: 0.55, gore: 0.052, dolu: 0.03, agli: 0.14, r: 0.11, su: [0], sv: [0.3, 0.36, 0.42],
      shev: (u, v, g) => (g ? Math.min(Math.abs(v - T(u)) * 0.27, v < T(u) ? Math.abs(u) * 0.237 : 1) : Math.abs(v - 0.36) * 0.27),
      // обгръща гърба; горе — издута възглавница за врата
      forma: (u, v, g) => 0.026 * u * u + (g ? 0.017 * Math.exp(-(((v - 0.68) / 0.24) ** 2)) * (1 - u ** 6) + 0.008 * Math.exp(-(((v + 0.35) / 0.35) ** 2)) : 0) - 0.02 * Math.max(0, v) ** 2,
      shirina: (v) => 1 - 0.07 * Math.max(0, v) ** 2 - 0.05 * Math.max(0, -v) ** 2,
    },
    k,
  );
  for (const g of oblegalo) {
    g.rotateX(-Math.PI / 2);
    g.rotateX(0.2);
    mesti(g, 0, 0.745, 0.232);
  }
  // рамката-шейна: два извити пръта отстрани, напречници, планки под седалката
  for (const s of [-1, 1]) {
    const x = s * 0.222;
    const pr: T3[] = [[x * 0.84, 0.412, -0.15], [x, 0.0125, -0.235], [x, 0.0125, 0.245], [x * 0.84, 0.412, 0.14]];
    met.push(traba(pr, 0.0078, rad, 0.055));
    met.push(traba([[x * 0.84, 0.405, 0.1], [x * 0.84, 0.405, 0.2], [x * 0.8, 0.52, 0.226]], 0.0078, rad, 0.05));
    met.push(kut(0.045, 0.004, 0.07, x * 0.84, 0.414, -0.13), kut(0.045, 0.004, 0.07, x * 0.84, 0.414, 0.12));
    // плъзгачите под шейната и тапите в краищата
    for (const z of [-0.16, 0.17]) met.push(skos(0.021, 0.013, 0.036, x, 0.0066, z, 0.003));
    met.push(mesti(new THREE.SphereGeometry(0.0084, rad + 1, 4), x * 0.8, 0.52, 0.226));
  }
  met.push(traba([[-0.186, 0.405, -0.15], [0.186, 0.405, -0.15]], 0.0078, rad, 0), traba([[-0.186, 0.405, 0.14], [0.186, 0.405, 0.14]], 0.0078, rad, 0));
  return { plat: slei([...sedalka, ...oblegalo]), met: slei(met) };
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

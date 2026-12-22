/* Мебелите отблизо: двата стола (тръбен конферентен и тапициран на шейна), масите
   и подредбата върху тях (бутилка, чаша, папка, химикал). */

import * as THREE from "three";
import { mesti, strug, traba, vazglavnica } from "./forma";
import { cilindar, kutiya, slei, svetUV } from "./geom";

/** Столът гледа към −z. mek = тапицираният на шейна. */
export function stol(mek: boolean) {
  const tap: THREE.BufferGeometry[] = [];
  const met: THREE.BufferGeometry[] = [];
  if (mek) {
    // седалка 46 cm от пода, облегалка на две възглавници със шев
    tap.push(mesti(vazglavnica(0.49, 0.1, 0.47, 0.042, { nx: 5, ny: 2, nz: 4, izd: 0.018 }), 0, 0.42, -0.01, 0, 0.03));
    tap.push(mesti(vazglavnica(0.47, 0.22, 0.09, 0.04, { izd: 0.022, kriv: 0.35 }), 0, 0.6, 0.2, 0, 0.16));
    tap.push(mesti(vazglavnica(0.47, 0.29, 0.085, 0.04, { izd: 0.018, kriv: 0.35 }), 0, 0.845, 0.245, 0, 0.2));
    for (const s of [-1, 1]) {
      const x = s * 0.215;
      met.push(traba([[x * 0.94, 0.4, -0.17], [x, 0.03, -0.215], [x, 0.011, -0.18], [x, 0.011, 0.19], [x, 0.03, 0.225], [x * 0.94, 0.4, 0.16]], 0.0085, 20, 5, 0.05));
    }
    met.push(kutiya(0.4, 0.016, 0.016, 0, 0.372, -0.16), kutiya(0.4, 0.016, 0.016, 0, 0.372, 0.15));
  } else {
    // седалка 46 cm от пода, извита облегалка на две стойки
    tap.push(mesti(vazglavnica(0.47, 0.055, 0.43, 0.026, { nx: 5, ny: 1, nz: 4, izd: 0.012 }), 0, 0.445, -0.015, 0, 0.035));
    tap.push(mesti(vazglavnica(0.455, 0.32, 0.042, 0.02, { izd: 0.01, kriv: 0.55 }), 0, 0.73, 0.222, 0, 0.17));
    for (const s of [-1, 1]) {
      const x = s * 0.205;
      met.push(traba([[x * 1.08, 0, -0.22], [x, 0.39, -0.175], [x, 0.412, -0.13], [x, 0.412, 0.12], [x, 0.39, 0.16], [x * 1.08, 0, 0.235]], 0.0105, 18, 6, 0.06));
      met.push(traba([[x * 0.94, 0.41, 0.13], [x * 0.94, 0.5, 0.195], [x * 0.94, 0.8, 0.252]], 0.0095, 6, 5, 0.3));
      for (const z of [-0.22, 0.235]) met.push(cilindar(0.014, 0.018, x * 1.08, 0.009, z, 6));
    }
    met.push(kutiya(0.4, 0.018, 0.012, 0, 0.402, -0.15), kutiya(0.4, 0.018, 0.012, 0, 0.402, 0.14));
  }
  return { tap: slei(tap), met: slei(met) };
}

/** Плот със скосен ръб: по-тясно ребро отдолу, за да хваща светлина. Жилките вървят по дължината. */
function plot(sh: number, d: number, y: number, deb: number) {
  const g = vazglavnica(sh, deb, d, 0.006, { nx: 1, ny: 1, nz: 1 });
  g.translate(0, y, 0);
  svetUV(g);
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i), uv.getX(i));
  return g;
}

/** Маса 75 cm. Голямата зала: панелни крака и предна преграда; малката: метална рамка с рафт. */
export function masa(sh: number, d: number, panelna: boolean) {
  const ramka: THREE.BufferGeometry[] = [];
  if (panelna) {
    for (const s of [-1, 1]) {
      ramka.push(kutiya(0.036, 0.7, d - 0.09, s * (sh / 2 - 0.07), 0.36, 0));
      ramka.push(kutiya(0.05, 0.02, d - 0.05, s * (sh / 2 - 0.07), 0.01, 0));
    }
    ramka.push(kutiya(sh - 0.18, 0.42, 0.018, 0, 0.495, -d / 2 + 0.12));
    ramka.push(kutiya(sh - 0.18, 0.05, 0.03, 0, 0.68, d / 2 - 0.1));
    return { plot: slei([plot(sh, d, 0.732, 0.036)]), ramka: slei(ramka) };
  }
  const k = 0.028;
  for (const s of [-1, 1]) {
    const x = s * (sh / 2 - 0.05);
    for (const z of [-1, 1]) ramka.push(kutiya(k, 0.71, k, x, 0.355, z * (d / 2 - 0.035)));
    ramka.push(kutiya(k, k, d - 0.09, x, 0.7, 0), kutiya(k, k, d - 0.09, x, 0.12, 0));
  }
  ramka.push(kutiya(sh - 0.12, k, k, 0, 0.7, -d / 2 + 0.035), kutiya(sh - 0.12, k, k, 0, 0.7, d / 2 - 0.035), kutiya(sh - 0.12, 0.016, d * 0.42, 0, 0.56, -d * 0.12));
  return { plot: slei([plot(sh, d, 0.735, 0.03)]), ramka: slei(ramka) };
}

/** Мястото на госта върху масата; начало = столът, −z = към масата. Височината е плотът. */
export function postavka() {
  const Y = 0.751;
  const z = -0.46;
  const voda: [number, number][] = [[0, 0.002], [0.029, 0.002], [0.031, 0.012], [0.031, 0.05], [0.028, 0.062], [0.031, 0.074], [0.031, 0.125], [0.024, 0.155], [0.012, 0.176], [0.012, 0.186]];
  const chasha: [number, number][] = [[0, 0.004], [0.026, 0.004], [0.031, 0.1], [0.029, 0.1], [0.0245, 0.01], [0, 0.01]];
  const prozr = slei([mesti(strug(voda, 10), 0.17, Y, z - 0.06), mesti(strug(chasha, 10), 0.09, Y, z - 0.05)]);
  const sin = slei([cilindar(0.0135, 0.018, 0.17, Y + 0.193, z - 0.06, 8), cilindar(0.0318, 0.04, 0.17, Y + 0.1, z - 0.06, 10)]);
  const papka = slei([kutiya(0.2, 0.006, 0.27, -0.06, Y + 0.004, z - 0.005, 0.05)]);
  const list = slei([kutiya(0.14, 0.004, 0.2, -0.055, Y + 0.0095, z - 0.005, 0.05)]);
  const himikal = new THREE.CylinderGeometry(0.0042, 0.0042, 0.14, 6);
  himikal.rotateX(Math.PI / 2);
  himikal.rotateY(0.22);
  himikal.translate(0.06, Y + 0.005, z + 0.01);
  return { prozr, sin, papka: slei([papka, himikal]), list };
}

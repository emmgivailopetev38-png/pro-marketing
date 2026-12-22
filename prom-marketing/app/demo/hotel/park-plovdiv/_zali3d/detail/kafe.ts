/* Кафе-паузата: бюфет с плисирана пола, термоси, порцелан, сладки, цветя; в голямата зала и
   кръгли маси с покривка до пода, чинийки, прибори, чаши и букет. */

import * as THREE from "three";
import { cil, kut, mesti, pokrivkaKrag, pokrivkaPrava, skos, strug, traba, type Kach } from "./forma";
import type { Kup } from "./kup";
import { biskvita, buket, chiniya, kafeChasha, kroasan, vinena } from "./predmeti";

const Y = 0.765;

function termos(k: Kup, x: number, z: number, kk: Kach) {
  const s = kk.fino ? 28 : 16;
  k.d("stomana", strug([[0, 0], [0.074, 0], [0.077, 0.006], [0.077, 0.03], [0.072, 0.036], [0.072, 0.225], [0.066, 0.25], [0.052, 0.268], [0.05, 0.28]], x, Y, z, s));
  k.d("cherno", strug([[0.05, 0.278], [0.056, 0.282], [0.056, 0.31], [0.044, 0.322], [0, 0.325]], x, Y, z, s), traba([[x, Y + 0.24, z + 0.07], [x, Y + 0.23, z + 0.115], [x, Y + 0.08, z + 0.115], [x, Y + 0.07, z + 0.072]], 0.008, 8, 0.03), skos(0.022, 0.014, 0.05, x, Y + 0.302, z - 0.07, 0.004));
}

/** Етажерка с три чинии сладки. */
function etazherka(k: Kup, x: number, z: number, kk: Kach) {
  k.d("mesing", cil(0.0035, 0.36, x, Y + 0.18, z, 8), mesti(new THREE.TorusGeometry(0.017, 0.003, 6, 18), x, Y + 0.375, z));
  const et: [number, number, number][] = [
    [0.13, 0.012, 7],
    [0.105, 0.145, 6],
    [0.078, 0.265, 5],
  ];
  et.forEach(([r, y, n], e) => {
    k.d("porcelan", chiniya(r, x, Y + y, z, kk));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.283 + e;
      const px = x + Math.cos(a) * r * 0.62;
      const pz = z + Math.sin(a) * r * 0.62;
      if (e === 0) k.d("hrana", kroasan(px, Y + y + 0.01, pz, a, 0.72));
      else k.d("hrana", biskvita(px, Y + y + 0.009, pz, i), biskvita(px + 0.006, Y + y + 0.02, pz + 0.004, i + 1));
    }
  });
}

/** Бюфетът до задната стена (лицето му е към залата, −z). */
export function byufet(k: Kup, o: { x0: number; x1: number; z0: number; z1: number }, kk: Kach) {
  const cx = (o.x0 + o.x1) / 2;
  const cz = (o.z0 + o.z1) / 2;
  k.d("pokrivka", mesti(pokrivkaPrava(o.x1 - o.x0 - 0.08, o.z1 - o.z0 - 0.08, Y, kk), cx, 0, cz));
  termos(k, o.x0 + 0.17, cz + 0.08, kk);
  termos(k, o.x0 + 0.36, cz + 0.1, kk);
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 2; j++) {
      const c = kafeChasha(o.x0 + 0.58 + i * 0.16, Y, cz - 0.14 + j * 0.17, 0.5 + Math.sin(i * 3 + j) * 0.4, kk);
      k.d("porcelan", ...c.porc);
      k.d("stomana", ...c.lz);
    }
  etazherka(k, o.x1 - 0.24, cz - 0.02, kk);
  for (let i = 0; i < 7; i++) k.d("pokrivka", kut(0.12, 0.0022, 0.12, o.x1 - 0.47, Y + 0.002 + i * 0.0026, cz + 0.14, 0.05 * Math.sin(i * 2)));
  k.d("porcelan", strug([[0, 0], [0.032, 0], [0.042, 0.025], [0.038, 0.055], [0.036, 0.055], [0.036, 0.03], [0, 0.02]], o.x1 - 0.48, Y, cz - 0.12, 20));
  k.d("porcelan", strug([[0, 0], [0.038, 0], [0.052, 0.05], [0.036, 0.12], [0.043, 0.15], [0.039, 0.15], [0.033, 0.12], [0, 0.03]], cx + 0.06, Y, cz + 0.2, 24));
  k.d("cvetya", buket(cx + 0.06, Y + 0.17, cz + 0.2, 0.105, kk.fino ? 34 : 18, 5));
}

/** Кръгла маса с покривка до пода, сервирана за кафе и десерт. */
export function kraglaMasa(k: Kup, x: number, z: number, kk: Kach, seed: number) {
  k.na(x, 0, z, seed * 0.7, () => {
    k.d("pokrivka", pokrivkaKrag(0.6, Y, kk, seed));
    const n = 6;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.283;
      k.na(0, 0, 0, a, () => {
        k.d("porcelan", chiniya(0.088, 0, Y, 0.45, kk));
        // салфетка на ветрило, вилица и лъжица, чаша за вода
        k.d("pokrivka", mesti(new THREE.ConeGeometry(0.05, 0.1, 8, 1, true, 0, Math.PI), 0, Y + 0.055, 0.45));
        k.d("stomana", kut(0.0055, 0.0018, 0.13, -0.115, Y + 0.002, 0.45), kut(0.017, 0.0018, 0.05, -0.115, Y + 0.002, 0.37));
        k.d("stomana", kut(0.0055, 0.0018, 0.13, 0.115, Y + 0.002, 0.45), mesti(new THREE.SphereGeometry(0.016, 8, 5).scale(0.8, 0.2, 1.5), 0.115, Y + 0.004, 0.37));
        k.bez("chasha", vinena(0.07, Y, 0.29, 0.85, kk));
      });
      k.na(0, 0, 0, a + 0.52, () => {
        const c = kafeChasha(0, Y, 0.42, 0.7, kk, i % 2 === 0);
        k.d("porcelan", ...c.porc);
        k.d("stomana", ...c.lz);
        k.bez("kafe", ...c.kf);
      });
    }
    k.d("porcelan", strug([[0, 0], [0.055, 0], [0.085, 0.03], [0.082, 0.055], [0.076, 0.055], [0, 0.03]], 0, Y, 0, 28));
    k.d("cvetya", buket(0, Y + 0.075, 0, 0.12, kk.fino ? 38 : 20, 11 + seed));
  });
}

/** Къде стоят кръглите маси (зад последния ред); празно = няма място. */
export function mestaKragli(sh: number, d: number): { x: number; z: number }[] {
  return sh < 8 ? [] : [{ x: sh * 0.28, z: d - 2.55 }, { x: sh * 0.72, z: d - 2.75 }];
}
export const KRAGLA_R = 0.72;

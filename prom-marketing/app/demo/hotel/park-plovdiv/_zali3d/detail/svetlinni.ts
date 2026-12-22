/* Осветителните тела по тавана: вградена LED линия, кръгла плафониера, луничка, датчик. */

import * as THREE from "three";
import { cil, kut, mesti, ravnina, skos, strug } from "./forma";
import type { Kup } from "./kup";

const krag = (w: number, d: number, x: number, y: number, z: number) => ravnina(w, d, [x, y, z], "y-", false);

/** LED линия по x, вградена в тавана на височина H. */
export function ledLiniya(k: Kup, x: number, z: number, L: number, H: number) {
  k.bez("led", ravnina(L, 0.062, [x, H - 0.004, z], "y-"));
  for (const s of [-1, 1]) k.bez("byalo", kut(L + 0.02, 0.012, 0.009, x, H - 0.006, z + s * 0.0355));
  for (const s of [-1, 1]) k.bez("byalo", kut(0.009, 0.012, 0.08, x + s * (L / 2 + 0.0045), H - 0.006, z));
  k.bez("krag", krag(L * 1.35, 1.5, x, H - 0.003, z));
}

/** Кръгла плафониера: сив обръч и матов дифузер. */
export function plafoniera(k: Kup, x: number, z: number, H: number, r = 0.24) {
  k.bez("chernMetal", strug([[r, -0.075], [r + 0.014, -0.072], [r + 0.016, 0]], x, H, z, 40));
  const g = new THREE.CircleGeometry(r + 0.001, 40);
  g.rotateX(Math.PI / 2);
  k.bez("led", mesti(g, x, H - 0.071, z));
  k.bez("krag", krag(2.1, 2.1, x, H - 0.003, z));
}

/** Луничка: пръстен и лампа. */
export function lunichka(k: Kup, x: number, z: number, H: number) {
  k.bez("byalo", strug([[0.034, -0.002], [0.036, -0.006], [0.047, -0.004], [0.049, 0]], x, H, z, 24));
  const g = new THREE.CircleGeometry(0.034, 20);
  g.rotateX(Math.PI / 2);
  k.bez("led", mesti(g, x, H - 0.0025, z));
}

export function datchik(k: Kup, x: number, z: number, H: number) {
  k.bez("byalo", strug([[0, -0.04], [0.026, -0.038], [0.045, -0.024], [0.05, 0]], x, H, z, 20));
  k.bez("cherno", cil(0.006, 0.004, x + 0.02, H - 0.038, z, 8));
}

/** Стенен климатик (в стената): корпус, жалуза, прорез. */
export function klimatik(k: Kup, x: number, y: number) {
  k.d("byalo", skos(0.92, 0.29, 0.21, x, y, 0.105, 0.035, 0, 0, 3));
  k.bez("cherno", kut(0.8, 0.012, 0.1, x, y - 0.142, 0.13));
  k.d("byalo", skos(0.8, 0.006, 0.075, x, y - 0.135, 0.18, 0.002, 0, 0.5));
  k.bez("chernMetal", kut(0.8, 0.0015, 0.004, x, y + 0.03, 0.2105));
}

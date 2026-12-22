/* Миниатюрите върху картата: магазинът, караваната, карфицата и борът. */

import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { kanap, mesti, oblo, type Kup } from "./formi";

export function kashta(k: Kup, x: number, y: number, z: number) {
  const s = new THREE.Shape();
  s.moveTo(-0.155, 0).lineTo(0.155, 0).lineTo(0, 0.12).closePath();
  const pokriv = new THREE.ExtrudeGeometry(s, { depth: 0.42, bevelEnabled: false });
  pokriv.translate(0, 0, -0.21);
  k.dobavi("penka", mesti(oblo(0.36, 0.16, 0.24, 0.006), x, y + 0.08, z));
  k.dobavi("lyuto", mesti(pokriv, x, y + 0.158, z, 0, Math.PI / 2));
  k.dobavi("daska", mesti(oblo(0.07, 0.1, 0.01, 0.003), x - 0.08, y + 0.05, z + 0.122), mesti(oblo(0.13, 0.065, 0.01, 0.003), x + 0.07, y + 0.085, z + 0.122));
  k.dobavi("penka", mesti(oblo(0.045, 0.12, 0.045, 0.004), x + 0.1, y + 0.26, z - 0.05));
}

export function karavana(k: Kup, x: number, y: number, z: number) {
  k.dobavi("penka", mesti(oblo(0.36, 0.17, 0.18, 0.045), x, y + 0.14, z));
  k.dobavi("lyuto", mesti(oblo(0.24, 0.014, 0.1, 0.004), x - 0.02, y + 0.195, z + 0.13, 0.3));
  k.dobavi("daska", mesti(oblo(0.2, 0.065, 0.012, 0.003), x - 0.02, y + 0.15, z + 0.088));
  for (const dx of [-0.09, 0.09]) {
    const kol = new THREE.CylinderGeometry(0.036, 0.036, 0.19, 14);
    kol.rotateX(Math.PI / 2);
    k.dobavi("cherna", mesti(kol, x + dx, y + 0.036, z));
  }
  k.dobavi("inoks", kanap([[x + 0.18, y + 0.07, z], [x + 0.24, y + 0.06, z], [x + 0.28, y + 0.055, z]], 0.008, 4));
}

export function karfitsa(k: Kup, x: number, y: number, z: number) {
  k.dobavi("zlato", mesti(new THREE.CylinderGeometry(0.014, 0.008, 0.62, 8), x, y + 0.31, z));
  k.dobavi("lyuto", mesti(new THREE.SphereGeometry(0.105, 24, 16), x, y + 0.66, z));
}

export function bor() {
  const kon = [0, 1, 2].map((i) => mesti(new THREE.ConeGeometry(0.062 - i * 0.014, 0.1, 7), 0, 0.05 + i * 0.05, 0));
  const g = mergeGeometries(kon);
  kon.forEach((x) => x.dispose());
  return g;
}

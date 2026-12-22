/* Миниатюрите върху макета: магазинът, щандът, цехът, бусът, карфицата и дървото. */

import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { mesti, oblo, type Kup } from "./formi";

type Pravi = (k: Kup, x: number, y: number, z: number) => void;

/** Раиран сенник: редуват се бордо и кремаво. */
function sennik(k: Kup, x: number, y: number, z: number, w: number, d: number, n = 7) {
  for (let i = 0; i < n; i++) k.dobavi(i % 2 ? "platnishte" : "bordo", mesti(new THREE.BoxGeometry(w / n, 0.012, d), x + ((i + 0.5) / n - 0.5) * w, y, z, 0.42));
}

const magazin: Pravi = (k, x, y, z) => {
  k.dobavi("platnishte", mesti(oblo(0.44, 0.26, 0.3, 0.008), x, y + 0.13, z));
  k.dobavi("daska", mesti(oblo(0.47, 0.024, 0.33, 0.006), x, y + 0.27, z));
  k.dobavi("bordo", mesti(oblo(0.36, 0.06, 0.016, 0.004), x, y + 0.222, z + 0.156));
  k.dobavi("cherna", mesti(oblo(0.23, 0.1, 0.012, 0.003), x - 0.075, y + 0.09, z + 0.151), mesti(oblo(0.09, 0.14, 0.012, 0.003), x + 0.13, y + 0.072, z + 0.151));
  sennik(k, x, y + 0.172, z + 0.2, 0.42, 0.11);
};

const shtand: Pravi = (k, x, y, z) => {
  for (const dx of [-0.19, 0.19]) for (const dz of [-0.11, 0.11]) k.dobavi("daska", mesti(new THREE.CylinderGeometry(0.009, 0.009, 0.24, 8), x + dx, y + 0.12, z + dz));
  k.dobavi("svetlo", mesti(oblo(0.42, 0.085, 0.14, 0.006), x, y + 0.045, z + 0.06));
  k.dobavi("lyuto", mesti(oblo(0.11, 0.02, 0.09, 0.006), x - 0.12, y + 0.096, z + 0.06), mesti(oblo(0.11, 0.02, 0.09, 0.006), x + 0.02, y + 0.096, z + 0.06));
  k.dobavi("bordo", mesti(oblo(0.09, 0.02, 0.09, 0.006), x + 0.145, y + 0.096, z + 0.06));
  sennik(k, x, y + 0.255, z + 0.075, 0.46, 0.19, 9);
  for (let i = 0; i < 9; i++) k.dobavi(i % 2 ? "platnishte" : "bordo", mesti(new THREE.BoxGeometry(0.46 / 9, 0.012, 0.19), x + ((i + 0.5) / 9 - 0.5) * 0.46, y + 0.255, z - 0.095, -0.42));
};

const tseh: Pravi = (k, x, y, z) => {
  k.dobavi("svetlo", mesti(oblo(0.56, 0.2, 0.34, 0.006), x, y + 0.1, z));
  // покрив на зъби, както при старите цехове
  for (let i = 0; i < 4; i++) {
    const s = new THREE.Shape();
    s.moveTo(0, 0).lineTo(0.14, 0).lineTo(0, 0.085).closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.34, bevelEnabled: false });
    k.dobavi("bordo", mesti(g, x - 0.28 + i * 0.14, y + 0.2, z - 0.17));
  }
  k.dobavi("platnishte", mesti(new THREE.CylinderGeometry(0.026, 0.034, 0.4, 16), x + 0.2, y + 0.2, z - 0.21));
  k.dobavi("cherna", mesti(oblo(0.13, 0.12, 0.012, 0.003), x - 0.15, y + 0.062, z + 0.171), mesti(oblo(0.13, 0.12, 0.012, 0.003), x + 0.05, y + 0.062, z + 0.171));
};

export const SGRADI: Record<string, Pravi> = { o1: magazin, o2: shtand, o3: tseh };

/** Бусът гледа по +Z. */
export function bus(k: Kup) {
  k.dobavi("platnishte", mesti(oblo(0.105, 0.115, 0.17, 0.014), 0, 0.09, -0.03), mesti(oblo(0.1, 0.075, 0.08, 0.018), 0, 0.068, 0.085));
  k.dobavi("bordo", mesti(oblo(0.108, 0.026, 0.172, 0.004), 0, 0.085, -0.03));
  k.dobavi("cherna", mesti(oblo(0.086, 0.034, 0.03, 0.006), 0, 0.105, 0.075, -0.5));
  for (const z of [-0.075, 0.075]) {
    const g = new THREE.CylinderGeometry(0.022, 0.022, 0.112, 12);
    g.rotateZ(Math.PI / 2);
    k.dobavi("cherna", mesti(g, 0, 0.022, z));
  }
}

export function karfitsa(k: Kup, x: number, y: number, z: number) {
  k.dobavi("zlato", mesti(new THREE.CylinderGeometry(0.013, 0.007, 0.72, 8), x, y + 0.36, z));
  k.dobavi("lyuto", mesti(new THREE.SphereGeometry(0.1, 24, 16), x, y + 0.76, z));
}

/** Макетно дърво: стъбло и неравна корона. */
export function darvo() {
  const st = new THREE.CylinderGeometry(0.006, 0.008, 0.07, 5);
  st.translate(0, 0.035, 0);
  const c = new THREE.IcosahedronGeometry(0.058, 1);
  const p = c.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const q = 1 + Math.sin(p.getX(i) * 90 + p.getY(i) * 70) * 0.1 + Math.sin(p.getZ(i) * 110) * 0.08;
    p.setXYZ(i, p.getX(i) * q, p.getY(i) * q * 1.1 + 0.105, p.getZ(i) * q);
  }
  c.computeVertexNormals();
  const s2 = st.toNonIndexed();
  const g = mergeGeometries([s2, c]);
  for (const x of [st, s2, c]) x.dispose();
  return g;
}

/* Геометрията: кутии с UV в метри, сливане, столът, масата, трибуната. */

import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/** Кутия по център (x, y, z) с размери w × h × d и завъртане около y. */
export function kutiya(w: number, h: number, d: number, x: number, y: number, z: number, ry = 0, rx = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
  if (rx) g.rotateX(rx);
  if (ry) g.rotateY(ry);
  g.translate(x, y, z);
  return g;
}

export function cilindar(r: number, h: number, x: number, y: number, z: number, seg = 12, r2 = r) {
  const g = new THREE.CylinderGeometry(r2, r, h, seg);
  g.translate(x, y, z);
  return g;
}

/** UV в метри по посоката на нормалата — една текстура за стени с различен размер. */
export function svetUV(g: THREE.BufferGeometry, m = 1) {
  const p = g.attributes.position;
  const n = g.attributes.normal;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i));
    const ay = Math.abs(n.getY(i));
    const az = Math.abs(n.getZ(i));
    let u: number;
    let v: number;
    if (ay >= ax && ay >= az) {
      u = p.getX(i);
      v = p.getZ(i);
    } else if (ax >= az) {
      u = p.getZ(i);
      v = p.getY(i);
    } else {
      u = p.getX(i);
      v = p.getY(i);
    }
    uv[i * 2] = u / m;
    uv[i * 2 + 1] = v / m;
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return g;
}

/** Слива геометриите (всички трябва да са non-indexed или indexed еднакво) и освобождава частите. */
export function slei(chasti: THREE.BufferGeometry[]) {
  const ch = chasti.map((g) => (g.index ? g.toNonIndexed() : g));
  for (let i = 0; i < chasti.length; i++) if (ch[i] !== chasti[i]) chasti[i].dispose();
  for (const g of ch) {
    if (!g.attributes.uv) svetUV(g);
  }
  const s = mergeGeometries(ch, false);
  for (const g of ch) g.dispose();
  if (!s) throw new Error("геометрията не се слива");
  return s;
}

/** Столът гледа към −z (облегалката е откъм +z). „mek“ — тапициран (Балкан). */
export function stol(mek: boolean) {
  const tap: THREE.BufferGeometry[] = [];
  const met: THREE.BufferGeometry[] = [];
  const sh = mek ? 0.48 : 0.45;
  const sedH = 0.47;
  tap.push(kutiya(sh, mek ? 0.08 : 0.055, 0.45, 0, sedH, -0.01));
  // облегалката, леко наклонена назад
  tap.push(kutiya(sh, mek ? 0.48 : 0.4, mek ? 0.07 : 0.045, 0, sedH + (mek ? 0.29 : 0.25), 0.2, 0, 0.12));
  const k = 0.022;
  for (const [x, z] of [
    [-sh / 2 + 0.03, -0.2],
    [sh / 2 - 0.03, -0.2],
    [-sh / 2 + 0.03, 0.18],
    [sh / 2 - 0.03, 0.18],
  ])
    met.push(kutiya(k, sedH, k, x, sedH / 2, z));
  // рамката под седалката и стойките на облегалката
  met.push(kutiya(sh - 0.04, 0.025, k, 0, sedH - 0.06, -0.2));
  met.push(kutiya(sh - 0.04, 0.025, k, 0, sedH - 0.06, 0.18));
  if (!mek) {
    met.push(kutiya(k, 0.4, k, -sh / 2 + 0.03, sedH + 0.2, 0.21, 0, 0.12));
    met.push(kutiya(k, 0.4, k, sh / 2 - 0.03, sedH + 0.2, 0.21, 0, 0.12));
  }
  return { tap: slei(tap), met: slei(met) };
}

/** Маса с плот и тъмна рамка/преграда (sh по x, d по z, височина 0,75). */
export function masa(sh: number, d: number, sPregrada: boolean) {
  const plot = slei([kutiya(sh, 0.035, d, 0, 0.735, 0)]);
  const ramka: THREE.BufferGeometry[] = [];
  const k = 0.05;
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) ramka.push(kutiya(k, 0.72, k, sx * (sh / 2 - 0.05), 0.36, sz * (d / 2 - 0.05)));
  if (sPregrada) {
    // предната преграда като на снимките (откъм екрана — гледа към −z)
    ramka.push(kutiya(sh - 0.1, 0.38, 0.02, 0, 0.5, -d / 2 + 0.06));
  }
  ramka.push(kutiya(sh - 0.1, 0.06, 0.03, 0, 0.69, d / 2 - 0.05));
  return { plot, ramka: slei(ramka) };
}

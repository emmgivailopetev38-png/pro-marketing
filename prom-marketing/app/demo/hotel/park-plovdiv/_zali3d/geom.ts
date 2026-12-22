/* Основната геометрия: кутии с UV в метри, цилиндри, сливане. Формите с детайл са във forma.ts и stolove.ts. */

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

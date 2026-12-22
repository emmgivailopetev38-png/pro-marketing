// Точно рамкиране: най-близкото място на камерата, от което всички точки на
// модела влизат в кадъра с поле отстрани, и моделът стои в средата.

import * as THREE from "three";

export type Ramka = { cel: THREE.Vector3; r: number };

export function ramkirai(tochki: THREE.Vector3[], theta: number, phi: number, fov: number, aspekt: number, pole: number, celY = 0.3): Ramka {
  const nazad = new THREE.Vector3(Math.sin(phi) * Math.sin(theta), Math.cos(phi), Math.sin(phi) * Math.cos(theta));
  const napred = nazad.clone().negate();
  const dyasno = new THREE.Vector3().crossVectors(napred, new THREE.Vector3(0, 1, 0)).normalize();
  const gore = new THREE.Vector3().crossVectors(dyasno, napred);
  const tv = Math.tan((fov * Math.PI) / 360) * (1 - 2 * pole);
  // по всяка ос: точката е вътре, ако |a - ea| <= t · (d - ed)
  const os = (v: THREE.Vector3, t: number) => {
    let dolu = -Infinity;
    let gorna = Infinity;
    for (const p of tochki) {
      const a = p.dot(v);
      const d = p.dot(napred) * t;
      dolu = Math.max(dolu, a - d);
      gorna = Math.min(gorna, a + d);
    }
    return { dolu, gorna, t, ed: (gorna - dolu) / (2 * t) };
  };
  const x = os(dyasno, tv * aspekt);
  const y = os(gore, tv);
  const ed = Math.min(x.ed, y.ed);
  const oko = new THREE.Vector3()
    .addScaledVector(napred, ed)
    .addScaledVector(dyasno, (x.dolu + x.gorna) / 2)
    .addScaledVector(gore, (y.dolu + y.gorna) / 2);
  const r = (oko.y - celY) / nazad.y;
  return { cel: oko.clone().addScaledVector(napred, r), r };
}

type Pravo = { x0: number; y0: number; x1: number; y1: number };

export function ograda(osnova: Pravo, steni: Pravo, H: number, darveta: THREE.BufferGeometry | null): THREE.Vector3[] {
  const out: THREE.Vector3[] = [];
  const agli = (q: Pravo, m: number, y: number) => {
    for (const x of [q.x0 - m, q.x1 + m]) for (const z of [q.y0 - m, q.y1 + m]) out.push(new THREE.Vector3(x, y, z));
  };
  agli(osnova, 0.3, -0.5);
  agli(osnova, 0.1, 0);
  agli(steni, 0, H);
  const p = darveta?.getAttribute("position");
  if (p) for (let i = 0; i < p.count; i += 40) out.push(new THREE.Vector3(p.getX(i), p.getY(i), p.getZ(i)));
  return out;
}

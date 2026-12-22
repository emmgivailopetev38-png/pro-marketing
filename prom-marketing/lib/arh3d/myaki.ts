// Меките форми: възглавница с щипнати ъгли и тапицирана част (седалка,
// облегалка, завивка) с обла повърхност, хлътване и леки гънки. Нормалите са
// общи по целия ръб, затова тъканта прелива плавно и няма вид на дъска.

import * as THREE from "three";

// Обща нормала за всички върхове на едно и също място.
function gladki(g: THREE.BufferGeometry): THREE.BufferGeometry {
  g.computeVertexNormals();
  const p = g.getAttribute("position");
  const n = g.getAttribute("normal");
  const sbor = new Map<string, THREE.Vector3>();
  const kl = (i: number) => `${Math.round(p.getX(i) * 5e3)},${Math.round(p.getY(i) * 5e3)},${Math.round(p.getZ(i) * 5e3)}`;
  for (let i = 0; i < p.count; i++) {
    const k = kl(i);
    const v = sbor.get(k) ?? new THREE.Vector3();
    v.x += n.getX(i);
    v.y += n.getY(i);
    v.z += n.getZ(i);
    sbor.set(k, v);
  }
  for (const v of sbor.values()) v.normalize();
  for (let i = 0; i < p.count; i++) {
    const v = sbor.get(kl(i));
    if (v) n.setXYZ(i, v.x, v.y, v.z);
  }
  return g;
}

// Права възглавница: стои изправена, ширина по x, височина по y, дебелина по z.
export function vazglavnitsa(w: number, h: number, t: number, x: number, y0: number, z: number, seme = 1): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(2, 2, 2, 16, 16, 1);
  const p = g.getAttribute("position");
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i);
    const v = p.getY(i);
    const s = p.getZ(i);
    const pu = Math.pow(Math.max(0, (1 - u * u) * (1 - v * v)), 0.42);
    // между ъглите ръбът се прибира, а ъглите остават щипнати
    const kx = 1 - 0.075 * (1 - v * v);
    const ky = 1 - 0.075 * (1 - u * u);
    const gan = 0.035 * Math.sin(u * 5 + seme * 1.7) * Math.sin(v * 4.2 + seme * 2.3) * pu;
    p.setXYZ(i, x + (u * kx * w) / 2, y0 + h / 2 + (v * ky * h) / 2, z + s * (t / 2) * (pu + gan + 0.03));
  }
  return gladki(g);
}

export type Tapits = {
  r: number; // радиусът на ръба
  gore?: number; // колко се издува горната страна
  lice?: number; // колко се издуват четирите страни
  hlat?: number; // хлътване в средата отгоре (седнато е)
  ganki?: number; // дълбочина на гънките
  seme?: number;
  seg?: number;
};

export function tapits(w: number, h: number, d: number, x: number, y0: number, z: number, o: Tapits): THREE.BufferGeometry {
  const seg = o.seg ?? 12;
  const sy = Math.max(4, Math.round(seg / 2));
  const g = new THREE.BoxGeometry(2, 2, 2, seg, sy, seg);
  const p = g.getAttribute("position");
  const r = Math.min(o.r, w / 2, h / 2, d / 2);
  const hx = w / 2;
  const hy = h / 2;
  const hz = d / 2;
  // върховете се сгъстяват към ръба, за да е кръгъл там, където се вижда
  const gast = (q: number) => Math.sign(q) * (1 - Math.pow(1 - Math.abs(q), 1.7));
  const v = new THREE.Vector3();
  const jadro = new THREE.Vector3();
  const sm = o.seme ?? 0;
  for (let i = 0; i < p.count; i++) {
    const a = gast(p.getX(i));
    const b = gast(p.getY(i));
    const c = gast(p.getZ(i));
    v.set(a * hx, b * hy, c * hz);
    jadro.set(THREE.MathUtils.clamp(v.x, -hx + r, hx - r), THREE.MathUtils.clamp(v.y, -hy + r, hy - r), THREE.MathUtils.clamp(v.z, -hz + r, hz - r));
    v.sub(jadro);
    if (v.lengthSq() > 1e-10) v.setLength(r);
    v.add(jadro);
    const A = 1 - a * a;
    const B = 1 - b * b;
    const C = 1 - c * c;
    if (b > 0) v.y += b * b * ((o.gore ?? 0) * Math.sqrt(A * C) - (o.hlat ?? 0) * A * A * C * C);
    v.x += Math.sign(a) * a * a * (o.lice ?? 0) * B * C;
    v.z += Math.sign(c) * c * c * (o.lice ?? 0) * A * B;
    if (o.ganki && b > 0) v.y -= o.ganki * (0.5 + 0.5 * Math.sin(a * 6.1 + c * 3.7 + sm + 1.3 * Math.sin(c * 5.3 + sm))) * Math.sqrt(A * C);
    p.setXYZ(i, x + v.x, y0 + hy + v.y, z + v.z);
  }
  return gladki(g);
}

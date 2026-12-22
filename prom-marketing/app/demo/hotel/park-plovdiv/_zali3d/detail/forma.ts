/* Градивните форми: скосена кутия, тръба с огънати ъгли, профил (первази, корнизи),
   стругован предмет, възглавница, дипли на плат. UV винаги в метри. */

import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries, mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { shum } from "./karti";

type G = THREE.BufferGeometry;
export type T3 = [number, number, number];

/** Качеството: „fino“ — компютър, иначе телефон. */
export interface Kach {
  fino: boolean;
}

/** UV в метри по посоката на нормалата. */
export function uvM(g: G) {
  const p = g.attributes.position;
  const n = g.attributes.normal;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i));
    const ay = Math.abs(n.getY(i));
    const az = Math.abs(n.getZ(i));
    const gore = ay >= ax && ay >= az;
    uv[i * 2] = gore || az > ax ? p.getX(i) : p.getZ(i);
    uv[i * 2 + 1] = gore ? p.getZ(i) : p.getY(i);
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return g;
}

/** Слива и освобождава частите; пази само position/normal/uv (+ color, ако всички го имат). */
export function slei(ch: G[]) {
  const cvyat = ch.every((g) => g.attributes.color);
  const nn = ch.map((g) => {
    if (!g.attributes.uv) uvM(g);
    for (const k of Object.keys(g.attributes)) if (!["position", "normal", "uv"].includes(k) && !(cvyat && k === "color")) g.deleteAttribute(k);
    if (!g.index) return g;
    const x = g.toNonIndexed();
    g.dispose();
    return x;
  });
  const s = mergeGeometries(nn, false);
  for (const g of nn) g.dispose();
  if (!s) throw new Error("геометрията не се слива");
  return s;
}

/** Кутия със скосени ръбове r по център (x, y, z). */
export function skos(w: number, h: number, d: number, x: number, y: number, z: number, r = 0.004, ry = 0, rx = 0, seg = 1) {
  const g = new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
  uvM(g);
  if (rx) g.rotateX(rx);
  if (ry) g.rotateY(ry);
  g.translate(x, y, z);
  return g as G;
}

/** Обикновена кутия — за дребното и далечното. */
export function kut(w: number, h: number, d: number, x: number, y: number, z: number, ry = 0, rx = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
  uvM(g);
  if (rx) g.rotateX(rx);
  if (ry) g.rotateY(ry);
  g.translate(x, y, z);
  return g as G;
}

export function cil(r: number, h: number, x: number, y: number, z: number, seg = 16, gore = r) {
  const g = new THREE.CylinderGeometry(gore, r, h, seg);
  g.translate(x, y, z);
  return g as G;
}

/** Равнина с нормала n, център c, размер w × h; uv в метри (или 0–1). */
export function ravnina(w: number, h: number, c: T3, n: "x+" | "x-" | "z+" | "z-" | "y+" | "y-", metri = true) {
  const g = new THREE.PlaneGeometry(w, h);
  if (n === "x+") g.rotateY(Math.PI / 2);
  if (n === "x-") g.rotateY(-Math.PI / 2);
  if (n === "z-") g.rotateY(Math.PI);
  if (n === "y+") g.rotateX(-Math.PI / 2);
  if (n === "y-") g.rotateX(Math.PI / 2);
  g.translate(...c);
  return (metri ? uvM(g) : g) as G;
}

/** Стругован предмет: точки [радиус, височина] отдолу нагоре. */
export function strug(t: [number, number][], x: number, y: number, z: number, seg = 16) {
  const g = new THREE.LatheGeometry(t.map(([r, h]) => new THREE.Vector2(r, h)), seg);
  g.translate(x, y, z);
  return g as G;
}

/** Тръба по начупена линия с огънати ъгли (радиус na ogavane). */
export function traba(t: T3[], r: number, rad = 8, ogavane = 0.03, zatvorena = false) {
  const P = t.map((p) => new THREE.Vector3(...p));
  const lin: THREE.Vector3[] = [];
  const n = P.length;
  for (let i = 0; i < n; i++) {
    const kraj = !zatvorena && (i === 0 || i === n - 1);
    if (kraj || ogavane <= 0) {
      lin.push(P[i]);
      continue;
    }
    const a = P[(i + n - 1) % n].clone().sub(P[i]);
    const b = P[(i + 1) % n].clone().sub(P[i]);
    const k = Math.min(ogavane, a.length() * 0.49, b.length() * 0.49);
    a.setLength(k).add(P[i]);
    b.setLength(k).add(P[i]);
    const st = rad > 6 ? 4 : 2;
    for (let s = 0; s <= st; s++) {
      const q = s / st;
      lin.push(a.clone().multiplyScalar((1 - q) ** 2).addScaledVector(P[i], 2 * q * (1 - q)).addScaledVector(b, q * q));
    }
  }
  if (zatvorena) lin.push(lin[0].clone());
  const poz: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  const ind: number[] = [];
  const tan = (i: number) => {
    const a = lin[Math.max(0, i - 1)];
    const b = lin[Math.min(lin.length - 1, i + 1)];
    if (zatvorena && (i === 0 || i === lin.length - 1)) return lin[1].clone().sub(lin[lin.length - 2]).normalize();
    return b.clone().sub(a).normalize();
  };
  let N = new THREE.Vector3(0, 1, 0);
  let l = 0;
  for (let i = 0; i < lin.length; i++) {
    const T = tan(i);
    if (i === 0 && Math.abs(T.y) > 0.9) N.set(1, 0, 0);
    N = N.addScaledVector(T, -N.dot(T)).normalize();
    const B = T.clone().cross(N);
    if (i) l += lin[i].distanceTo(lin[i - 1]);
    for (let j = 0; j <= rad; j++) {
      const f = (j / rad) * Math.PI * 2;
      const v = N.clone().multiplyScalar(Math.cos(f)).addScaledVector(B, Math.sin(f));
      nor.push(v.x, v.y, v.z);
      poz.push(lin[i].x + v.x * r, lin[i].y + v.y * r, lin[i].z + v.z * r);
      uv.push((j / rad) * r * 6.28, l);
      if (i && j) {
        const a = (i - 1) * (rad + 1) + j - 1;
        const b = i * (rad + 1) + j - 1;
        ind.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(poz, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(ind);
  return g;
}

/** Профил (перваз, корниз): точки [навън, нагоре], дължина L по x, гледа към +z. */
export function profil(t: [number, number][], L: number) {
  const poz: number[] = [];
  const uv: number[] = [];
  let s = 0;
  for (let i = 0; i < t.length - 1; i++) {
    const [a, b] = t[i];
    const [c, d] = t[i + 1];
    const dl = Math.hypot(c - a, d - b);
    const x = L / 2;
    poz.push(-x, b, a, x, b, a, x, d, c, -x, b, a, x, d, c, -x, d, c);
    uv.push(-x, s, x, s, x, s + dl, -x, s, x, s + dl, -x, s + dl);
    s += dl;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(poz, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

/** Възглавница w × h × d (h е дебелината, по y): мек кант и леко издуване. */
export function vazglavka(w: number, h: number, d: number, nx: number, nz: number, izvivka = 0, kant = 0.45, agli = 0.045) {
  let g: G = new THREE.BoxGeometry(w, h, d, nx, 2, nz);
  g.deleteAttribute("uv");
  g.deleteAttribute("normal");
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let u = Math.max(-1, Math.min(1, (p.getX(i) / w) * 2));
    let v = Math.max(-1, Math.min(1, (p.getZ(i) / d) * 2));
    // точките се струпват към ръба, за да е заоблен
    u = Math.sign(u) * (1 - (1 - Math.abs(u)) ** 1.5);
    v = Math.sign(v) * (1 - (1 - Math.abs(v)) ** 1.5);
    const e = (kant + (1 - kant) * (1 - Math.abs(u) ** 5) ** 0.5 * (1 - Math.abs(v) ** 5) ** 0.5) * (1 + 0.1 * (1 - u * u) * (1 - v * v));
    const kt = 1 - agli * u ** 4 * v ** 4;
    p.setXYZ(i, (u * w * kt) / 2, p.getY(i) * e + izvivka * u * u, (v * d * kt) / 2);
  }
  const m = mergeVertices(g, 1e-5);
  g.dispose();
  g = m;
  g.computeVertexNormals();
  return uvM(g);
}

/** Дипли: повърхност по линия (x, z) от периметъра, пада от y1 до 0. */
function polaPoLiniya(lin: { x: number; z: number; nx: number; nz: number; s: number }[], y1: number, redove: number, izdatina: (s: number, t: number) => number) {
  const poz: number[] = [];
  const uv: number[] = [];
  const ind: number[] = [];
  const n = lin.length;
  for (let r = 0; r <= redove; r++) {
    const t = r / redove;
    for (let i = 0; i < n; i++) {
      const q = lin[i];
      const k = izdatina(q.s, t);
      poz.push(q.x + q.nx * k, y1 * (1 - t), q.z + q.nz * k);
      uv.push(q.s, y1 * (1 - t));
      if (r && i) {
        const a = (r - 1) * n + i - 1;
        const b = r * n + i - 1;
        ind.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(poz, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(ind);
  g.computeVertexNormals();
  return g;
}

/** Кръгла покривка до пода с меки, неравни дипли. */
export function pokrivkaKrag(r: number, y1: number, k: Kach, seed: number) {
  const n = k.fino ? 220 : 110;
  const g = 19;
  const lin = Array.from({ length: n + 1 }, (_, i) => {
    const a = -(i / n) * Math.PI * 2;
    return { x: Math.cos(a) * r, z: Math.sin(a) * r, nx: Math.cos(a), nz: Math.sin(a), s: -a };
  });
  const pola = polaPoLiniya(lin, y1 - 0.006, k.fino ? 10 : 5, (s, t) => {
    const f = s * g + Math.sin(s * 3 + seed) * 1.1;
    const sila = 0.55 + 0.45 * Math.sin(s * 5 + seed * 2);
    return 0.006 * Math.sin(Math.min(1, t * 8) * 1.57) + t ** 0.6 * (0.05 + 0.075 * sila * (Math.sin(f) + 0.3 * Math.sin(2 * f + 0.6)));
  });
  const gore = new THREE.CircleGeometry(r + 0.004, k.fino ? 64 : 40);
  gore.rotateX(-Math.PI / 2);
  gore.translate(0, y1 - 0.003, 0);
  return slei([pola, uvM(gore)]);
}

/** Правоъгълна бюфетна пола с плисета + плотът; център (0, 0), размер w × d. */
export function pokrivkaPrava(w: number, d: number, y1: number, k: Kach) {
  const lin: { x: number; z: number; nx: number; nz: number; s: number }[] = [];
  const st = k.fino ? 0.0125 : 0.025;
  let s = 0;
  const rb: [number, number, number, number, number, number, number][] = [
    [-w / 2, d / 2, 1, 0, w, 0, 1],
    [w / 2, d / 2, 0, -1, d, 1, 0],
    [w / 2, -d / 2, -1, 0, w, 0, -1],
    [-w / 2, -d / 2, 0, 1, d, -1, 0],
  ];
  for (const [x, z, dx, dz, L, nx, nz] of rb) {
    const n = Math.round(L / st);
    for (let i = 0; i <= n; i++) lin.push({ x: x + (dx * L * i) / n, z: z + (dz * L * i) / n, nx, nz, s: s + (L * i) / n });
    s += L;
  }
  const pola = polaPoLiniya(lin, y1 - 0.004, k.fino ? 5 : 3, (q, t) => 0.012 + 0.012 * Math.tanh(2.2 * Math.sin(q * 62.8)) + t * 0.012 * (shum(q * 6, 3) + 0.3));
  return slei([pola, skos(w + 0.03, 0.012, d + 0.03, 0, y1 - 0.004, 0, 0.005)]);
}

/** Завеса/перде с дипли: ширина w по x, височина h, центрирана; гъне се по z. */
export function dipli(w: number, h: number, gunki: number, amp: number, k: Kach, seed: number) {
  const n = gunki * (k.fino ? 10 : 6);
  const redove = k.fino ? 6 : 3;
  const poz: number[] = [];
  const uv: number[] = [];
  const ind: number[] = [];
  for (let r = 0; r <= redove; r++) {
    const t = r / redove;
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      const f = u * gunki * 6.283 + Math.sin(u * 9 + seed) * 0.8;
      const a = amp * (0.65 + 0.35 * t) * (0.75 + 0.5 * shum(u * gunki + seed, 1));
      const kl = Math.sin(t * 2.4 + u * 7 + seed) * 0.012 * t;
      poz.push((u - 0.5) * w * (0.96 + 0.04 * t) + Math.sin(f * 2) * amp * 0.22 + kl, h * (1 - t), Math.sin(f) * a + kl);
      uv.push(u * w * 1.7, h * (1 - t));
      if (r && i) {
        const p = (r - 1) * (n + 1) + i - 1;
        const q = r * (n + 1) + i - 1;
        ind.push(p, q, p + 1, q, q + 1, p + 1);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(poz, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(ind);
  g.computeVertexNormals();
  return g;
}

/** Мести/върти готова геометрия (връща същата). */
export function mesti(g: G, x: number, y: number, z: number, ry = 0) {
  if (ry) g.rotateY(ry);
  g.translate(x, y, z);
  return g;
}

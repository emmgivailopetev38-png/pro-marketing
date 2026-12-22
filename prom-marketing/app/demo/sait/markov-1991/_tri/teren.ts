/* Релефът на картата като архитектурен макет: слоеве букова дъска, изрязани по височините.
   Планините са на приблизителните си места (Стара планина, проходът Петрохан, Витоша); схема, не карта за път. */

import * as THREE from "three";
import { PAT } from "../karta-tochki";
import { fbm, smooth } from "./karti";

export const SHIR = 6.3;
export const DALG = 9.7;
export const SLOI = 0.085;
export const poz = (lat: number, lng: number) => new THREE.Vector2((lng - 23.12) * 6 * 0.727, -(lat - 43.33) * 6);

type Hrebet = { a: [number, number]; b: [number, number]; vis: number; shir: number };
const HREBETI: Hrebet[] = [
  { a: [43.62, 22.42], b: [43.38, 22.72], vis: 8, shir: 0.62 },
  { a: [43.38, 22.72], b: [43.17, 23.05], vis: 10, shir: 0.6 },
  { a: [43.17, 23.05], b: [43.12, 23.3], vis: 7.4, shir: 0.5 },
  { a: [43.12, 23.3], b: [43.08, 23.75], vis: 8.6, shir: 0.56 },
  { a: [43.08, 23.75], b: [42.9, 24], vis: 8, shir: 0.6 },
  { a: [42.95, 22.6], b: [42.86, 22.95], vis: 4.5, shir: 0.4 },
  { a: [42.53, 23.2], b: [42.55, 23.33], vis: 9.5, shir: 0.42 },
  { a: [42.5, 22.7], b: [42.62, 22.95], vis: 5, shir: 0.45 },
];

/** Разстояние от точка до отсечка. */
export function doOtsechka(x: number, z: number, a: THREE.Vector2, b: THREE.Vector2) {
  const dx = b.x - a.x;
  const dz = b.y - a.y;
  const t = Math.min(1, Math.max(0, ((x - a.x) * dx + (z - a.y) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - a.x - dx * t, z - a.y - dz * t);
}
export function doLiniya(x: number, z: number, l: THREE.Vector2[]) {
  let d = 99;
  for (let i = 1; i < l.length; i++) d = Math.min(d, doOtsechka(x, z, l[i - 1], l[i]));
  return d;
}

/** Дунав, схематично: минава покрай Видин и завива на изток. */
export const REKA = [[44.2, 22.68], [44.06, 22.95], [43.96, 22.95], [43.87, 22.86], [43.82, 22.98], [43.83, 23.2], [43.86, 23.5], [43.8, 23.8], [43.75, 24.1]].map(([a, b]) => poz(a, b));
export const PATYAT = PAT.map((p) => poz(p.lat, p.lng));

/** Височина в слоеве (дробна) на точка от плочата. */
export function relef() {
  const n1 = fbm(5, 7, 5, 3);
  const n2 = fbm(3, 4, 3, 19);
  const h = HREBETI.map((q) => ({ a: poz(...q.a), b: poz(...q.b), vis: q.vis, shir: q.shir }));
  return (x: number, z: number) => {
    const u = x / SHIR + 0.5;
    const v = z / DALG + 0.5;
    const s = n1(u, v);
    let f = 1.35 + (n2(u, v) - 0.5) * 2.2 + (s - 0.5) * 1.4 + smooth(-4.6, 0.5, z) * 0.9;
    for (const q of h) {
      const d = doOtsechka(x, z, q.a, q.b) / q.shir;
      f += q.vis * Math.exp(-d * d * 0.9) * (0.62 + s * 0.76);
    }
    // пътят е минал през по-ниското
    f = THREE.MathUtils.lerp(Math.min(f, 1.6 + Math.max(0, f - 1.6) * 0.42), f, smooth(0.05, 0.5, doLiniya(x, z, PATYAT)));
    f -= 3.2 * (1 - smooth(0.05, 0.75, doLiniya(x, z, REKA)));
    if (f > 6) f = 6 + (f - 6) * 0.62;
    return Math.min(10.95, Math.max(f, -1));
  };
}

type Tochka = [number, number, number]; // x, z, височина

/** Реже решетката по всяка височина: гладък ръб на слоя, отвесен борд, равна горна страна. */
export function sloeve(vis: (x: number, z: number) => number, gustota: number, do_ = 11) {
  const nx = Math.round(SHIR * gustota);
  const nz = Math.round(DALG * gustota);
  const X = (i: number) => (i / nx - 0.5) * SHIR;
  const Z = (j: number) => (j / nz - 0.5) * DALG;
  const F = new Float32Array((nx + 1) * (nz + 1));
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) F[j * (nx + 1) + i] = i && j && i < nx && j < nz ? vis(X(i), Z(j)) : -0.01; // борд по края на плочата
  const t = (i: number, j: number): Tochka => [X(i), Z(j), F[j * (nx + 1) + i]];
  const gore: number[] = [];
  const nivo: number[] = [];
  const bord: number[] = [];
  const nor: number[] = [];

  const reji = (tr: Tochka[], s: number) => {
    const y = s * SLOI;
    const mn: Tochka[] = [];
    const rez: Tochka[] = [];
    for (let k = 0; k < 3; k++) {
      const a = tr[k];
      const b = tr[(k + 1) % 3];
      if (a[2] >= s) mn.push(a);
      if (a[2] >= s !== b[2] >= s) {
        const q = (s - a[2]) / (b[2] - a[2]);
        const c: Tochka = [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q, s];
        mn.push(c);
        rez.push(c);
      }
    }
    for (let k = 1; k + 1 < mn.length; k++)
      for (const p of [mn[0], mn[k], mn[k + 1]]) {
        gore.push(p[0], y, p[1]);
        nivo.push(s);
      }
    if (rez.length !== 2) return;
    const [a, b] = rez;
    let nX = b[1] - a[1];
    let nZ = a[0] - b[0];
    const visok = tr.find((p) => p[2] >= s)!;
    if (nX * (visok[0] - a[0]) + nZ * (visok[1] - a[1]) > 0) [nX, nZ] = [-nX, -nZ];
    const l = Math.hypot(nX, nZ) || 1;
    for (const [p, yy] of [[a, y - SLOI], [a, y], [b, y], [a, y - SLOI], [b, y], [b, y - SLOI]] as [Tochka, number][]) {
      bord.push(p[0], yy, p[1]);
      nor.push(nX / l, 0, nZ / l);
    }
  };
  for (let s = 1; s <= do_; s++)
    for (let j = 0; j < nz; j++)
      for (let i = 0; i < nx; i++) {
        const q = [t(i, j), t(i + 1, j), t(i + 1, j + 1), t(i, j + 1)];
        if (q.every((p) => p[2] < s) || q.every((p) => p[2] > s + 1.02)) continue;
        reji([q[0], q[2], q[1]], s);
        reji([q[0], q[3], q[2]], s);
      }

  const g = new THREE.BufferGeometry();
  const n = nivo.length;
  const uv = new Float32Array(n * 2);
  const cv = new Float32Array(n * 3);
  const gn = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const s = nivo[i];
    // всеки слой е отделна дъска: друго място от шарката и малко по-светла нагоре
    uv.set([gore[i * 3] + s * 0.37, gore[i * 3 + 2] + s * 0.83], i * 2);
    const ton = 0.78 + Math.min(s, 10) * 0.034 + ((s * 7) % 3) * 0.02;
    cv.set([ton, ton, ton], i * 3);
    gn[i * 3 + 1] = 1;
  }
  g.setAttribute("position", new THREE.Float32BufferAttribute(gore, 3));
  g.setAttribute("normal", new THREE.BufferAttribute(gn, 3));
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  g.setAttribute("color", new THREE.BufferAttribute(cv, 3));
  const b = new THREE.BufferGeometry();
  b.setAttribute("position", new THREE.Float32BufferAttribute(bord, 3));
  b.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  return { gore: g, bord: b };
}

/** Лента по крива: реката (плоска) или пътят (с леко скосен ръб). */
export function lenta(tochki: THREE.Vector3[], polovin: number, vis: number, granica = true) {
  const pos: number[] = [];
  const idx: number[] = [];
  const profil: [number, number][] = vis ? [[-1, 0], [-0.8, vis], [0.8, vis], [1, 0]] : [[-1, 0], [1, 0]];
  const m = profil.length;
  tochki.forEach((p, i) => {
    const a = tochki[Math.max(0, i - 1)];
    const b = tochki[Math.min(tochki.length - 1, i + 1)];
    const l = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    for (const [q, h] of profil) {
      let x = p.x - ((b.z - a.z) / l) * q * polovin;
      let z = p.z + ((b.x - a.x) / l) * q * polovin;
      if (granica) {
        x = THREE.MathUtils.clamp(x, -SHIR / 2, SHIR / 2);
        z = THREE.MathUtils.clamp(z, -DALG / 2, DALG / 2);
      }
      pos.push(x, p.y + h, z);
    }
    if (i)
      for (let k = 0; k + 1 < m; k++) {
        const o = (i - 1) * m + k;
        idx.push(o, o + 1, o + m, o + 1, o + m + 1, o + m);
      }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  const r = g.toNonIndexed();
  g.dispose();
  r.computeVertexNormals();
  return r;
}

/* Процедурни PBR карти: от една функция „пиксел → цвят, височина, грапавост“ излизат
   цветът, нормалната карта и картата на грапавостта. Без файлове за теглене. */

import * as THREE from "three";
import { rng } from "../teksturi";

export interface Karti {
  map: THREE.DataTexture;
  normalMap: THREE.DataTexture;
  roughnessMap: THREE.DataTexture;
}

/** o = [r, g, b (0–255 sRGB), височина 0–1, грапавост 0–1] */
type Piksel = (u: number, v: number, o: Float32Array) => void;

const N = 256;
const TAB = (() => {
  const r = rng(90210);
  const t = new Float32Array(N * N);
  for (let i = 0; i < t.length; i++) t[i] = r();
  return t;
})();

/** Гладък шум 0–1 с период 256. */
export function shum(x: number, y: number) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  let fx = x - xi;
  let fy = y - yi;
  fx = fx * fx * (3 - 2 * fx);
  fy = fy * fy * (3 - 2 * fy);
  const a = xi & 255;
  const b = (xi + 1) & 255;
  const c = (yi & 255) * N;
  const d = ((yi + 1) & 255) * N;
  const p = TAB[c + a] + (TAB[c + b] - TAB[c + a]) * fx;
  const q = TAB[d + a] + (TAB[d + b] - TAB[d + a]) * fx;
  return p + (q - p) * fy;
}

export const fbm = (x: number, y: number) => shum(x, y) * 0.55 + shum(x * 2.1 + 7, y * 2.1 + 3) * 0.3 + shum(x * 4.3 + 1, y * 4.3 + 9) * 0.15;

function tex(d: Uint8Array<ArrayBuffer>, w: number, h: number, srgb: boolean) {
  const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

/** sila = колко „дълбок“ е релефът (наклон при пълна разлика между два пиксела). */
export function karti(w: number, h: number, sila: number, fn: Piksel): Karti {
  const cv = new Uint8Array(w * h * 4);
  const gr = new Uint8Array(w * h * 4);
  const nm = new Uint8Array(w * h * 4);
  const vis = new Float32Array(w * h);
  const o = new Float32Array(5);
  for (let y = 0, i = 0; y < h; y++)
    for (let x = 0; x < w; x++, i++) {
      fn((x + 0.5) / w, (y + 0.5) / h, o);
      const j = i * 4;
      for (let c = 0; c < 3; c++) cv[j + c] = Math.max(0, Math.min(255, o[c]));
      cv[j + 3] = 255;
      vis[i] = o[3];
      gr[j] = gr[j + 2] = 0;
      gr[j + 1] = Math.max(0, Math.min(255, o[4] * 255));
      gr[j + 3] = 255;
    }
  for (let y = 0, i = 0; y < h; y++) {
    const g = ((y + h - 1) % h) * w;
    const d = ((y + 1) % h) * w;
    for (let x = 0; x < w; x++, i++) {
      const dx = (vis[y * w + ((x + w - 1) % w)] - vis[y * w + ((x + 1) % w)]) * sila;
      const dy = (vis[g + x] - vis[d + x]) * sila;
      const k = 1 / Math.sqrt(dx * dx + dy * dy + 1);
      const j = i * 4;
      nm[j] = (dx * k * 0.5 + 0.5) * 255;
      nm[j + 1] = (dy * k * 0.5 + 0.5) * 255;
      nm[j + 2] = (k * 0.5 + 0.5) * 255;
      nm[j + 3] = 255;
    }
  }
  return { map: tex(cv, w, h, true), normalMap: tex(nm, w, h, false), roughnessMap: tex(gr, w, h, false) };
}

export const razbij = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Една дъска: годишни кръгове, влакно и пори. x, y в метри, s — случайното на дъската. */
function vlakno(x: number, y: number, s: number, prav: number) {
  const iz = (fbm(x * 5 + s * 31, y * 0.55 + s * 17) - 0.5) * 2;
  const cx = (s - 0.5) * 0.12;
  const yy = (y - 1.6 + (s * 7.3 - 3.6) * 0.5) * 0.05;
  const kr = mix(Math.sqrt((x - cx) * (x - cx) * 1.4 + yy * yy), Math.abs(x - cx), prav);
  const prasten = 0.5 + 0.5 * Math.sin((kr * 58 + iz * 1.5) * 6.283);
  const fin = shum(x * 420 + s * 90, y * 5 + s * 40);
  const pora = Math.max(0, shum(x * 700 + s * 13, y * 11) - 0.66) * 2.6;
  const oblak = fbm(x * 3 + s * 11, y * 1.1 + s * 5);
  // при правите нишки кръговете почти не личат — иначе плотът става на райета
  const kp = 0.42 * (1 - prav) ** 1.4;
  const ivici = shum(x * 95 + s * 21, y * 1.6 + s * 9);
  const os = 1 - kp;
  return { t: prasten * kp + os * (fin * 0.42 + ivici * 0.26 + oblak * 0.32), pora };
}

export interface DarvoP {
  w: number;
  h: number;
  /** колко метра покрива картата по x и y */
  mx: number;
  my: number;
  svetlo: string;
  tamno: string;
  /** ширините на дъските; сборът се разтяга до mx; едно число = без фуги */
  dski: number[];
  /** 0 = с „пламъци“, 1 = прави нишки */
  prav?: number;
  razlika?: number;
  gr?: number;
  seed: number;
}

/** Фурнир/ламперия: дъски с фуга между тях, влакното е по височината (v). */
export function darvo(p: DarvoP): Karti {
  const r = rng(p.seed);
  const sb = p.dski.reduce((a, b) => a + b, 0);
  let x0 = 0;
  const d = p.dski.map((w) => {
    const q = { a: x0, b: (x0 += (w / sb) * p.mx), s: r(), k: 1 + (r() - 0.5) * (p.razlika ?? 0.22) };
    return q;
  });
  const S = razbij(p.svetlo);
  const T = razbij(p.tamno);
  const imaFuga = p.dski.length > 1;
  const gr = p.gr ?? 0.62;
  let i = 0;
  return karti(p.w, p.h, 2.2, (u, v, o) => {
    const x = u * p.mx;
    const y = v * p.my;
    if (x < d[i].a || x >= d[i].b) i = Math.max(0, d.findIndex((q) => x >= q.a && x < q.b));
    const q = d[i];
    const f = vlakno(x - (q.a + q.b) / 2, y, q.s, p.prav ?? 0.2);
    const kr = imaFuga ? Math.min(x - q.a, q.b - x) : 1;
    const fuga = kr < 0.0022 ? 1 : kr < 0.0045 ? 0.35 : 0;
    const t = Math.min(1, Math.max(0, (f.t - 0.22) * 1.6));
    const k = q.k * (1 - f.pora * 0.28) * (1 - fuga * 0.72);
    for (let c = 0; c < 3; c++) o[c] = mix(T[c], S[c], t) * k;
    o[3] = 0.6 + f.t * 0.1 - f.pora * 0.12 - fuga * 0.55;
    o[4] = gr + (0.5 - f.t) * 0.14 + f.pora * 0.1 + fuga * 0.2;
  });
}

/** Подови плочки 60 × 60 с фуги (фугата е по-ниска и по-грапава). */
export function plochki(p: { w: number; broi: number; cvyat: string; petna: string; fuga: string; seed: number; gr?: number }): Karti {
  const r = rng(p.seed);
  const n = p.broi;
  const pl = Array.from({ length: n * n }, () => ({ k: 1 + (r() - 0.5) * 0.1, a: r() * 90, b: r() * 90, rot: r() > 0.5 }));
  const A = razbij(p.cvyat);
  const B = razbij(p.petna);
  const F = razbij(p.fuga);
  const fg = 0.0032 * n;
  return karti(p.w, p.w, 2.4, (u, v, o) => {
    const x = u * n;
    const y = v * n;
    const xi = Math.min(n - 1, Math.floor(x));
    const yi = Math.min(n - 1, Math.floor(y));
    const q = pl[yi * n + xi];
    let fx = x - xi;
    let fy = y - yi;
    const kr = Math.min(fx, 1 - fx, fy, 1 - fy);
    if (q.rot) [fx, fy] = [fy, fx];
    const ob = fbm(fx * 3.4 + q.a, fy * 3.4 + q.b);
    const zar = fbm(fx * 26 + q.a, fy * 26 + q.b);
    const t = Math.min(1, Math.max(0, (ob - 0.28) * 1.7 + (zar - 0.5) * 0.7));
    if (kr < fg / n) {
      const s = 0.9 + zar * 0.2;
      for (let c = 0; c < 3; c++) o[c] = F[c] * s;
      o[3] = 0.1 + zar * 0.05;
      o[4] = 0.92;
      return;
    }
    const rab = Math.min(1, (kr - fg / n) / 0.007);
    for (let c = 0; c < 3; c++) o[c] = mix(B[c], A[c], t) * q.k * (0.93 + 0.07 * rab);
    o[3] = 0.5 + rab * 0.25 + (zar - 0.5) * 0.05;
    o[4] = (p.gr ?? 0.44) + (0.5 - zar) * 0.16 + (1 - rab) * 0.15;
  });
}

/** Хотелски мокет: къса примка, тон в тон ромбове. Картата покрива 1,2 m. */
export function moket(w: number, cvyat: string, sharka: string, seed: number): Karti {
  const A = razbij(cvyat);
  const B = razbij(sharka);
  return karti(w, w, 2.6, (u, v, o) => {
    const px = u * 150;
    const py = v * 150;
    const pr = Math.abs(Math.sin(px * Math.PI)) * Math.abs(Math.sin((py + (Math.floor(px) & 1) * 0.5) * Math.PI));
    const ob = fbm(u * 8 + seed, v * 8);
    const ry = Math.abs((((u * 4 + v * 4) % 1) + 1) % 1 - 0.5) + Math.abs((((u * 4 - v * 4) % 1) + 1) % 1 - 0.5);
    const lin = Math.abs(ry - 0.5) < 0.09 ? 1 : ry < 0.16 ? 0.7 : 0;
    const zr = shum(Math.floor(px) * 3.7, Math.floor(py) * 5.1);
    const k = (0.62 + pr * 0.42) * (0.86 + zr * 0.28) * (0.94 + ob * 0.12);
    for (let c = 0; c < 3; c++) o[c] = mix(A[c], B[c], lin * 0.75) * k;
    o[3] = pr * 0.8 + zr * 0.2;
    o[4] = 0.97;
  });
}

/** Плат с видима нишка; n нишки в едно повторение. melanj — колко се различават нишките. */
export function plat(w: number, n: number, cvyat: string, melanj: number, seed: number, dalbok = 1): Karti {
  const A = razbij(cvyat);
  return karti(w, w, 1.6 * dalbok, (u, v, o) => {
    const x = u * n;
    const y = v * n;
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const gore = (xi + yi) & 1;
    const a = Math.sin((x - xi) * Math.PI);
    const b = Math.sin((y - yi) * Math.PI);
    const h = gore ? a * (0.55 + 0.45 * b) : b * (0.55 + 0.45 * a);
    const zr = 0.5 * (gore ? shum(xi * 7.7 + seed, yi * 1.3) : shum(xi * 1.3 + 50, yi * 7.7 + seed)) + 0.5 * shum(u * 256, v * 256 + seed);
    const k = (0.72 + h * 0.34) * (1 + (zr - 0.5) * melanj);
    for (let c = 0; c < 3; c++) o[c] = A[c] * k;
    o[3] = h;
    o[4] = 0.9 + (1 - h) * 0.08;
  });
}

/** Боядисана повърхност: мазилка (edro) или боядисано дърво с пори по височината. */
export function boya(w: number, cvyat: string, vid: "mazilka" | "darvo", seed: number): Karti {
  const A = razbij(cvyat);
  return karti(w, w, vid === "darvo" ? 1.3 : 0.9, (u, v, o) => {
    const e = vid === "darvo" ? shum(u * 128 + seed, v * 6) * 0.6 + shum(u * 256, v * 10 + seed) * 0.4 : fbm(u * 64 + seed, v * 64) * 0.7 + shum(u * 256, v * 256) * 0.3;
    const ob = 0.98 + fbm(u * 4 + seed, v * 4) * 0.04;
    for (let c = 0; c < 3; c++) o[c] = A[c] * ob * (vid === "darvo" ? 0.94 + e * 0.1 : 1);
    o[3] = e;
    o[4] = vid === "darvo" ? 0.52 + (1 - e) * 0.2 : 0.9;
  });
}

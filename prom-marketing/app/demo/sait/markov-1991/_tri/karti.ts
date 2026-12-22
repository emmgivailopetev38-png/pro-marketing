/* Процедурни карти: цвят, релеф и грапавост от едни и същи шумове. Без снимки и външни заявки. */

import * as THREE from "three";

/** Повтаряем генератор (еднакъв резултат при всяко зареждане). */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const mod = (a: number, n: number) => ((a % n) + n) % n;

/** Value noise, който се затваря без шев: px, py = период в клетки (цели числа). */
export function tileNoise(px: number, py: number, seed: number) {
  const r = rng(seed);
  const g = new Float32Array(px * py).map(() => r());
  return (u: number, v: number) => {
    const x = u * px, y = v * py;
    const x0 = Math.floor(x), y0 = Math.floor(y);
    let fx = x - x0, fy = y - y0;
    fx = fx * fx * (3 - 2 * fx);
    fy = fy * fy * (3 - 2 * fy);
    const at = (i: number, j: number) => g[mod(j, py) * px + mod(i, px)];
    const a = at(x0, y0) + (at(x0 + 1, y0) - at(x0, y0)) * fx;
    const b = at(x0, y0 + 1) + (at(x0 + 1, y0 + 1) - at(x0, y0 + 1)) * fx;
    return a + (b - a) * fy; // 0..1
  };
}
export function fbm(px: number, py: number, oct: number, seed: number) {
  const n = Array.from({ length: oct }, (_, i) => tileNoise(px << i, py << i, seed + i * 101));
  return (u: number, v: number) => {
    let s = 0, a = 0.5, w = 0;
    for (const f of n) { s += a * f(u, v); w += a; a *= 0.5; }
    return s / w;
  };
}

/**
 * Височинна → нормална (tangent space, OpenGL / +Y, както я чака three).
 * height: 0..1, w×h, РЕД 0 = v 0 (долу), затова се ползва с DataTexture (flipY=false).
 * depthM = реалната дълбочина на релефа в метри; sizeM = колко метра покрива текстурата.
 * Така силата е физическа и не се „нагласява на око“.
 */
export function heightToNormal(height: Float32Array, w: number, h: number, depthM: number, sizeM: [number, number]) {
  const out = new Uint8Array(w * h * 4);
  const kx = depthM / (8 * (sizeM[0] / w)); // Sobel: сумата от теглата е 8
  const ky = depthM / (8 * (sizeM[1] / h));
  const H = (x: number, y: number) => height[mod(y, h) * w + mod(x, w)]; // wrap = без шев
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = H(x + 1, y - 1) + 2 * H(x + 1, y) + H(x + 1, y + 1) - H(x - 1, y - 1) - 2 * H(x - 1, y) - H(x - 1, y + 1);
    const dy = H(x - 1, y + 1) + 2 * H(x, y + 1) + H(x + 1, y + 1) - H(x - 1, y - 1) - 2 * H(x, y - 1) - H(x + 1, y - 1);
    const nx = -dx * kx, ny = -dy * ky;
    const l = 1 / Math.hypot(nx, ny, 1), i = (y * w + x) * 4;
    out[i] = (nx * l * 0.5 + 0.5) * 255;
    out[i + 1] = (ny * l * 0.5 + 0.5) * 255;
    out[i + 2] = (l * 0.5 + 0.5) * 255;
    out[i + 3] = 255;
  }
  return out;
}

export function dataTex(data: Uint8Array, w: number, h: number, srgb: boolean, sizeM: [number, number], aniso = 8) {
  const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.UnsignedByteType);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; // цвят = sRGB, всичко друго = без
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = aniso; // Math.min(8, renderer.capabilities.getMaxAnisotropy())
  t.repeat.set(1 / sizeM[0], 1 / sizeM[1]); // UV-то е в МЕТРИ → мащабът винаги е верен
  t.needsUpdate = true;
  return t;
}

export type Karti = { map: THREE.DataTexture; normalMap: THREE.DataTexture; roughnessMap: THREE.DataTexture };
/** pix(u, v) → [r, g, b (sRGB 0..1), височина 0..1, грапавост 0..1] */
export function napravi(n: number, sizeM: [number, number], depthM: number, pix: (u: number, v: number) => number[]): Karti {
  const c = new Uint8Array(n * n * 4), r = new Uint8Array(n * n * 4), H = new Float32Array(n * n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const p = pix((x + 0.5) / n, (y + 0.5) / n), i = (y * n + x) * 4;
    c[i] = p[0] * 255; c[i + 1] = p[1] * 255; c[i + 2] = p[2] * 255; c[i + 3] = 255;
    H[y * n + x] = p[3];
    r[i] = 255; r[i + 1] = p[4] * 255; r[i + 2] = 0; r[i + 3] = 255; // three чете G = roughness, B = metalness, R = AO
  }
  return {
    map: dataTex(c, n, n, true, sizeM),
    normalMap: dataTex(heightToNormal(H, n, n, depthM, sizeM), n, n, false, sizeM),
    roughnessMap: dataTex(r, n, n, false, sizeM),
  };
}


export const clamp = (x: number) => Math.min(1, Math.max(0, x));
export const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export type RGB = [number, number, number];
export const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** Клетъчен шум: разстояние до най-близката точка и нейният случаен размер. */
export function kletki(n: number, seed: number) {
  const r = rng(seed);
  const p = Array.from({ length: n * n }, () => [r(), r(), r()]);
  return (u: number, v: number): [number, number] => {
    const x = u * n;
    const y = v * n;
    const X = Math.floor(x);
    const Y = Math.floor(y);
    let d = 9;
    let g = 0;
    for (let j = -1; j <= 1; j++)
      for (let i = -1; i <= 1; i++) {
        const q = p[mod(Y + j, n) * n + mod(X + i, n)];
        const e = Math.hypot(X + i + q[0] - x, Y + j + q[1] - y);
        if (e < d) {
          d = e;
          g = q[2];
        }
      }
    return [d, g];
  };
}

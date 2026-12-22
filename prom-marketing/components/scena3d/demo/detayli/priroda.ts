/* Растения, дървета, камъни, вода. */
import * as THREE from "three";
import type { Stroitel } from "../osnova/stroitel";
import { sluchai } from "../osnova/teksturi";

/** Огънато листо: дължина l, ширина w, увисване u. */
function listo(l: number, w: number, u: number) {
  const g = new THREE.PlaneGeometry(w, l, 2, 6);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const t = p.getY(i) / l + 0.5, sh = Math.sin(Math.PI * Math.min(1, t * 0.92 + 0.08)) ** 0.75;
    const x = p.getX(i) * sh;
    p.setXYZ(i, x, t * l * (1 - u * t * 0.35), t * t * l * u + Math.abs(x) * 0.35);
  }
  g.computeVertexNormals();
  return g;
}

export type VidRastenie = "fikus" | "palma" | "treva" | "sukulent";

export function rastenie(s: Stroitel, h = 1.1, vid: VidRastenie = "fikus", saksia = "#e9e4da", seed = 4) {
  const r = sluchai(seed * 97 + 13), ps = h * 0.17, hs = h * 0.27;
  s.strug("gips", saksia, [[0.001, 0], [ps * 0.74, 0], [ps, hs], [ps * 0.9, hs], [ps * 0.86, hs * 0.86], [0.001, hs * 0.86]]);
  s.cil("mat", "#3f2f24", ps * 0.86, ps * 0.86, 0.01, 0, hs * 0.86, 0);
  const zel = ["#3f6b45", "#4e7d4d", "#5c8f57", "#35603f", "#6d9c5d"];
  if (vid === "fikus") {
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * 6.28 + r(), x = Math.cos(a) * h * 0.1, z = Math.sin(a) * h * 0.1;
      s.traba("mat", "#6b5138", [[x * 0.2, hs * 0.8, z * 0.2], [x * 0.7, h * 0.52, z * 0.7], [x, h * 0.88, z]], h * 0.009);
    }
    for (let i = 0; i < 46; i++) {
      const t = 0.36 + 0.62 * Math.sqrt(r()), a = i * 2.4, q = h * (0.05 + 0.1 * r());
      s.geo("list", zel[i % 5], listo(h * (0.2 + r() * 0.08), h * 0.115, 0.7 + r() * 0.5), Math.cos(a) * q, h * t, Math.sin(a) * q, { ry: -a + Math.PI / 2, rx: 0.55 + r() * 0.75 - t * 0.35 });
    }
  } else if (vid === "palma") {
    for (let i = 0; i < 15; i++) {
      const a = i * 2.4;
      s.geo("list", zel[i % 5], listo(h * (0.62 + r() * 0.24), h * 0.13, 0.55 + r() * 0.7), 0, hs * 0.8, 0, { ry: a, rx: 0.12 + (i / 15) * 0.62 });
    }
  } else if (vid === "treva") {
    for (let i = 0; i < 44; i++) s.geo("list", zel[i % 5], listo(h * (0.5 + r() * 0.32), h * 0.032, 0.3 + r() * 0.9), Math.cos(i * 2.4) * ps * 0.4 * r(), hs * 0.8, Math.sin(i * 2.4) * ps * 0.4 * r(), { ry: i * 2.4, rx: r() * 0.4 });
  } else {
    for (let i = 0; i < 24; i++) s.geo("list", ["#7fa58a", "#93b597", "#6c947b"][i % 3], listo(h * (0.5 - i * 0.012), h * 0.15, 0.3), 0, hs * 0.8, 0, { ry: i * 2.4, rx: 1.15 - i * 0.045 });
  }
}

/** Дърво от макет: ствол, клони и обемна корона от буци. */
export function darvo(s: Stroitel, h = 3, cv = ["#6f9a5e", "#5f8a54", "#83ab6c"], seed = 1) {
  const r = sluchai(seed * 131 + 5);
  s.cil("mat", "#73583f", h * 0.017, h * 0.03, h * 0.5, 0, 0, 0, { seg: 10 });
  for (let i = 0; i < 4; i++) { const a = i * 1.7; s.traba("mat", "#73583f", [[0, h * 0.36, 0], [Math.cos(a) * h * 0.08, h * 0.5, Math.sin(a) * h * 0.08], [Math.cos(a) * h * 0.15, h * 0.62, Math.sin(a) * h * 0.15]], h * 0.009); }
  for (let i = 0; i < 17; i++) {
    const a = i * 2.4, t = i / 16, q = h * 0.2 * Math.sin(Math.PI * (0.22 + t * 0.7)) * (0.55 + r() * 0.55);
    const g = new THREE.IcosahedronGeometry(h * (0.105 + r() * 0.05), 2);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let k = 0; k < p.count; k++) { const f = 1 + 0.09 * Math.sin(p.getX(k) * 41 / h + i) * Math.cos(p.getY(k) * 37 / h) * 2; p.setXYZ(k, p.getX(k) * f, p.getY(k) * f * 0.86, p.getZ(k) * f); }
    g.computeVertexNormals();
    s.geo("mat", cv[i % cv.length], g, Math.cos(a) * q, h * (0.52 + t * 0.4), Math.sin(a) * q);
  }
}

export function bor(s: Stroitel, h = 3, cv = "#46694f") {
  s.cil("mat", "#6a4e38", h * 0.02, h * 0.032, h * 0.25, 0, 0, 0, { seg: 10 });
  for (let i = 0; i < 6; i++) { const t = i / 6; s.strug("mat", i % 2 ? cv : "#527a5b", [[h * 0.2 * (1 - t * 0.82), h * (0.14 + t * 0.7)], [h * 0.12 * (1 - t), h * (0.23 + t * 0.7)], [0.001, h * (0.33 + t * 0.68)]], 0, 0, 0, { seg: 14 }); }
}

export function hrast(s: Stroitel, r = 0.3, cv = "#5f8757", seed = 1) {
  const q = sluchai(seed * 31 + 2);
  for (let i = 0; i < 7; i++) {
    const g = new THREE.IcosahedronGeometry(r * (0.42 + q() * 0.2), 2);
    s.geo("mat", i % 3 ? cv : "#77a068", g, Math.cos(i * 2.4) * r * 0.5 * (i ? 1 : 0), r * (0.38 + q() * 0.3), Math.sin(i * 2.4) * r * 0.5 * (i ? 1 : 0));
  }
}

export function kamak(s: Stroitel, r: number, x: number, z: number, y = 0, seed = 1, cv = "#a7a39a") {
  const q = sluchai(seed * 53 + 7), g = new THREE.IcosahedronGeometry(r, 1);
  const p = g.attributes.position as THREE.BufferAttribute, vid = new Map<string, number>();
  for (let i = 0; i < p.count; i++) {
    const k = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => v.toFixed(4)).join();
    const f = vid.get(k) ?? 0.8 + q() * 0.38; vid.set(k, f);
    p.setXYZ(i, p.getX(i) * f * 1.15, p.getY(i) * f * 0.62, p.getZ(i) * f);
  }
  g.computeVertexNormals();
  s.geo("beton", cv, g, x, y + r * 0.34, z, { ry: q() * 6 });
}

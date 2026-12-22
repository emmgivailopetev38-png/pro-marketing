/* Дребното, което оживява сцената: кашони, папки, книги, бутилки, картини. */
import type { Stroitel } from "../osnova/stroitel";
import { sluchai } from "../osnova/teksturi";
import { DAB } from "./arhitektura";

export const KASHON = "#c79a66";

export function kashon(s: Stroitel, w = 0.4, h = 0.3, d = 0.3, x = 0, y = 0, z = 0, ry = 0, cv = KASHON) {
  s.v(x, y, z, ry, () => {
    s.kutiya("mat", cv, w, h, d, 0, 0, 0, { b: 0.006 });
    s.kutiya("mat", "#e4c795", 0.055, 0.003, d + 0.002, 0, h - 0.001, 0, { b: 0.0005 });
    s.kutiya("mat", "#e4c795", 0.055, h * 0.3, 0.003, 0, h * 0.7, d / 2, { b: 0.0005 });
    s.kutiya("mat", "#fbfbf8", Math.min(0.14, w * 0.4), Math.min(0.1, h * 0.4), 0.003, -w * 0.22, h * 0.16, d / 2, { b: 0.0005 });
    s.kutiya("mat", "#30353a", Math.min(0.09, w * 0.26), 0.02, 0.004, -w * 0.22, h * 0.24, d / 2 + 0.001, { b: 0.0005 });
  });
}

export function pale(s: Stroitel, w = 1.2, d = 0.8) {
  for (const z of [-d / 2 + 0.05, 0, d / 2 - 0.05]) { s.kutiya("darvo", "#c9a36f", w, 0.02, 0.1, 0, 0, z); for (const x of [-w / 2 + 0.07, 0, w / 2 - 0.07]) s.kutiya("darvo", "#b98f5b", 0.14, 0.08, 0.1, x, 0.02, z); }
  for (let i = 0; i < 6; i++) s.kutiya("darvo", "#cfa975", 0.12, 0.022, d, -w / 2 + 0.06 + (i * (w - 0.12)) / 5, 0.1, 0);
}

/** Пълно пале с кашони в редове. */
export function paleKashoni(s: Stroitel, redove = 3, cv = KASHON, r = sluchai(7)) {
  pale(s);
  for (let i = 0; i < redove; i++) for (let a = 0; a < 3; a++) for (let b = 0; b < 2; b++) {
    if (i === redove - 1 && a === 2 && b === 1) continue;
    kashon(s, 0.385, 0.3, 0.385, -0.4 + a * 0.4, 0.122 + i * 0.302, -0.2 + b * 0.4, (r() - 0.5) * 0.03, cv);
  }
}

/** Ред класьори с етикет и халка. Връща заетата ширина. */
export function papki(s: Stroitel, n: number, cvetove: string[], x0: number, y: number, z: number, r = sluchai(3)) {
  let x = x0;
  for (let i = 0; i < n; i++) {
    const w = 0.062 + r() * 0.016;
    s.kutiya("boya", cvetove[Math.floor(r() * cvetove.length)], w - 0.003, 0.315, 0.27, x + w / 2, y, z - r() * 0.012, { b: 0.004 });
    s.kutiya("mat", "#fafaf7", w * 0.68, 0.12, 0.003, x + w / 2, y + 0.15, z + 0.135, { b: 0.0005 });
    s.kutiya("mat", "#59626a", w * 0.42, 0.012, 0.004, x + w / 2, y + 0.215, z + 0.136, { b: 0.0005 });
    s.cil("metal", "#9da3a7", 0.011, 0.011, 0.005, x + w / 2, y + 0.055, z + 0.134, { rx: Math.PI / 2, seg: 12 });
    x += w;
  }
  return x - x0;
}

export function knigi(s: Stroitel, shir: number, x0: number, y: number, z: number, r = sluchai(5), cv = ["#8c3f36", "#2f4a5c", "#d9c7a3", "#4e6a54", "#b98a4a", "#e9e4d8", "#5a4668"]) {
  let x = x0;
  while (x < x0 + shir - 0.045) {
    const w = 0.02 + r() * 0.026, h = 0.19 + r() * 0.09;
    s.kutiya("boya", cv[Math.floor(r() * cv.length)], w - 0.002, h, 0.16 + r() * 0.03, x + w / 2, y, z, { b: 0.002 });
    x += w;
  }
}

export function butilka(s: Stroitel, h: number, cv: string, x: number, y: number, z: number, kap = "#23272a", r = 0.034) {
  s.strug("lak", cv, [[0.001, 0], [r, 0.004], [r, h * 0.62], [r * 0.42, h * 0.78], [r * 0.4, h * 0.86], [0.001, h * 0.86]], x, y, z, { seg: 16 });
  s.cil("boya", kap, r * 0.46, r * 0.46, h * 0.16, x, y + h * 0.84, z, { seg: 14 });
  s.cil("mat", "#f8f5ee", r * 1.02, r * 1.02, h * 0.3, x, y + h * 0.18, z, { seg: 16, otv: true });
}

/** Кутия с капак (протеин, крем, боя). */
export function burkan(s: Stroitel, r: number, h: number, cv: string, x: number, y: number, z: number, kap = "#1d2023", et = "#fbfaf6") {
  s.cil("boya", cv, r, r, h * 0.8, x, y, z, { seg: 22 });
  s.cil("mat", et, r * 1.012, r * 1.012, h * 0.42, x, y + h * 0.18, z, { seg: 22, otv: true });
  s.cil("boya", kap, r * 1.04, r * 1.04, h * 0.18, x, y + h * 0.82, z, { seg: 22 });
}

export function kartinaRamka(s: Stroitel, k: HTMLCanvasElement, w: number, h: number, x: number, y: number, ram = "#2a2520") {
  s.v(x, y, 0, 0, () => {
    s.kutiya("darvo", ram, w, h, 0.025, 0, 0, 0.0135, { b: 0.004 });
    s.kutiya("mat", "#faf8f3", w - 0.04, h - 0.04, 0.006, 0, 0.02, 0.026, { b: 0.001 });
    s.risunka(k, w - 0.12, h - 0.12, 0, h / 2, 0.0302, {}, false);
  });
}

export function chasha(s: Stroitel, x: number, y: number, z: number, cv = "#f7f5f0") {
  s.strug("lak", cv, [[0.001, 0.004], [0.026, 0], [0.036, 0.06], [0.033, 0.06], [0.024, 0.008], [0.001, 0.01]], x, y, z, { seg: 20 });
  s.cil("mat", "#4a2c1c", 0.032, 0.032, 0.002, x, y + 0.048, z, { seg: 18 });
}

export function kosh(s: Stroitel, x: number, z: number) { s.cil("metal", "#6d7478", 0.13, 0.11, 0.3, x, 0, z, { otv: true }); s.cil("mat", "#1c1f21", 0.122, 0.105, 0.28, x, 0.004, z); }

export function hartii(s: Stroitel, n: number, x: number, y: number, z: number, r = sluchai(9)) {
  for (let i = 0; i < n; i++) s.kutiya("mat", i % 4 === 3 ? "#f1ead9" : "#fdfdfb", 0.21, 0.004, 0.297, x + (r() - 0.5) * 0.02, y + i * 0.0042, z + (r() - 0.5) * 0.02, { ry: (r() - 0.5) * 0.16, b: 0.0008 });
}

export function podnos(s: Stroitel, w: number, d: number, cv = DAB) { s.kutiya("darvo", cv, w, 0.012, d); for (const x of [-w / 2, w / 2]) s.kutiya("darvo", cv, 0.012, 0.035, d, x, 0, 0); for (const z of [-d / 2, d / 2]) s.kutiya("darvo", cv, w, 0.035, 0.012, 0, 0, z); }

/** Двустранна стълба с площадка. */
export function stalba(s: Stroitel, h = 1.85, cv = "#c99c66", mat: "darvo" | "metal" = "darvo") {
  const n = Math.round(h / 0.32) - 1;
  for (const q of [-1, 1]) s.v(0, h, 0, { rx: q * -0.22 }, () => {
    for (const x of [-0.24, 0.24]) s.kutiya(mat, cv, 0.045, h * 1.02, 0.03, x, -h * 1.02, 0);
    for (let i = 0; i < n; i++) s.kutiya(mat, cv, 0.46, 0.028, q > 0 ? 0.09 : 0.03, 0, -h + 0.2 + i * 0.32, 0);
  });
  s.kutiya(mat, cv, 0.55, 0.035, 0.2, 0, h - 0.02, 0);
}

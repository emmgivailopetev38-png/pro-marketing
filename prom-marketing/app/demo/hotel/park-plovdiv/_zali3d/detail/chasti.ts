/* Частите, които се повтарят в двете зали и във фоайето: ламперия с ребра, шиферни панели,
   первази, корнизи, контакти, решетки, луни, врати, саксия, аплик. Всичко — „в стената“. */

import * as THREE from "three";
import { rng } from "../teksturi";
import { cil, kut, mesti, profil, ravnina, skos, strug, traba, type Kach } from "./forma";
import type { Kup } from "./kup";

export const VIS = 3.2;

/** Парче ламперия от x0 до x1 и y0 до y1, с групи тънки ребра. */
export function lamperia(k: Kup, x0: number, x1: number, y0: number, y1: number, seed: number, rebra = true) {
  const w = x1 - x0;
  const h = y1 - y0;
  k.bez("lamperia", ravnina(w, h, [x0 + w / 2, y0 + h / 2, 0], "z+"));
  if (!rebra) return;
  const r = rng(seed);
  let x = x0 + 0.25 + r() * 0.35;
  while (x + 0.34 < x1) {
    const n = 4 + Math.floor(r() * 4);
    for (let i = 0; i < n && x + 0.05 < x1; i++, x += 0.044) k.d("rebra", kut(0.029, h, 0.017, x, y0 + h / 2, 0.0085));
    x += 0.55 + r() * 0.75;
  }
}

/** Черен перваз по пода. */
export function pervaz(k: Kup, x0: number, x1: number) {
  k.d(
    "perv",
    mesti(
      profil(
        [
          [0.02, 0],
          [0.02, 0.074],
          [0.014, 0.086],
          [0, 0.088],
        ],
        x1 - x0,
      ),
      (x0 + x1) / 2,
      0,
      0,
    ),
  );
  k.bez("ao", mesti(ravnina(x1 - x0, 0.34, [0, 0, 0], "z+", false).rotateZ(Math.PI), (x0 + x1) / 2, 0.17, 0.0215));
}

/** Корниз под тавана (шифер): стъпала и валче. */
export function korniz(k: Kup, x0: number, x1: number, y: number, m = 1, mat: "shifer" | "byalaBoya" = "shifer") {
  const t: [number, number][] = [
    [0, -0.17],
    [0.018, -0.17],
    [0.018, -0.145],
    [0.026, -0.135],
    [0.03, -0.115],
    [0.05, -0.08],
    [0.078, -0.055],
    [0.084, -0.04],
    [0.1, -0.04],
    [0.1, -0.012],
    [0.11, -0.006],
    [0.11, 0],
    [0, 0.001],
  ];
  k.d(mat, mesti(profil(t.map(([a, b]) => [a * m, b * m]), x1 - x0), (x0 + x1) / 2, y, 0));
}

/** Шиферна облицовка: наредени „на тухла“ боядисани панели с фаска, горе корниз. */
export function shifer(k: Kup, x0: number, x1: number, y1: number, redove: number, seed: number, dalzh = 1.35, sKorniz = true) {
  const w = x1 - x0;
  k.d("shifer", kut(w, y1, 0.03, x0 + w / 2, y1 / 2, 0.015));
  const r = rng(seed);
  const h = (y1 - 0.1) / redove;
  for (let i = 0; i < redove; i++) {
    let x = x0 - (i % 2 ? dalzh * 0.5 : 0) - r() * 0.2;
    while (x < x1) {
      const a = Math.max(x0 + 0.004, x + 0.004);
      const b = Math.min(x1 - 0.004, x + dalzh - 0.004);
      if (b - a > 0.03) k.d("shifer", skos(b - a, h - 0.009, 0.022, (a + b) / 2, 0.1 + h * (i + 0.5), 0.038, 0.005));
      x += dalzh;
    }
  }
  k.d("shifer", skos(w, 0.1, 0.03, x0 + w / 2, 0.05, 0.045, 0.004));
  if (sKorniz) {
    korniz(k, x0 - 0.03, x1 + 0.03, y1 + 0.1, 0.75);
    k.d("shifer", skos(w + 0.12, 0.022, 0.115, x0 + w / 2, y1 + 0.11, 0.052, 0.006));
  }
}

/** Контакт или ключ: рамка, гнездо, дупки. */
export function kontakt(k: Kup, x: number, y: number, klyuch = false, z = 0.0) {
  k.d("byalo", skos(0.082, 0.082, 0.011, x, y, z + 0.0055, 0.004));
  if (klyuch) k.d("byalo", skos(0.054, 0.054, 0.007, x, y, z + 0.0125, 0.003, 0, -0.05));
  else {
    const g = new THREE.RingGeometry(0.0185, 0.024, 20);
    g.translate(x, y, z + 0.0116);
    const v = new THREE.CircleGeometry(0.019, 20);
    v.translate(x, y, z + 0.0113);
    k.bez("byalaBoya", v);
    k.bez("byalo", g);
    for (const dx of [-0.0095, 0.0095]) {
      const c = new THREE.CircleGeometry(0.0032, 8);
      c.translate(x + dx, y, z + 0.012);
      k.bez("cherno", c);
    }
  }
}

/** Климатична решетка w × h с наклонени ламели. */
export function reshetka(k: Kup, x: number, y: number, w: number, h: number) {
  k.bez("cherno", ravnina(w - 0.03, h - 0.03, [x, y, 0.004], "z+"));
  for (const s of [-1, 1]) {
    k.d("byalo", skos(w, 0.022, 0.016, x, y + s * (h / 2 - 0.011), 0.008, 0.003));
    k.d("byalo", skos(0.022, h, 0.016, x + s * (w / 2 - 0.011), y, 0.008, 0.003));
  }
  const n = Math.round((h - 0.05) / 0.022);
  for (let i = 0; i < n; i++) k.bez("byalo", kut(w - 0.04, 0.003, 0.018, x, y - h / 2 + 0.036 + i * 0.022, 0.009, 0, 0.6));
  for (const dx of [-w / 4, 0, w / 4]) k.bez("byalo", kut(0.004, h - 0.04, 0.004, x + dx, y, 0.017));
}

/** Стенен аплик: розетка, рамо, абажур; светлината по стената нагоре и надолу. */
export function aplik(k: Kup, x: number, y: number) {
  const roz = new THREE.CylinderGeometry(0.045, 0.05, 0.016, 24);
  roz.rotateX(Math.PI / 2);
  k.d("mesing", mesti(roz, x, y - 0.1, 0.008));
  k.d("mesing", traba([[x, y - 0.1, 0.01], [x, y - 0.1, 0.09], [x, y - 0.04, 0.09]], 0.007, 8, 0.03));
  k.bez("abazhur", strug([[0.06, -0.085], [0.07, 0.085]], x, y + 0.04, 0.09, 28));
  k.d("mesing", strug([[0.061, -0.088], [0.0635, -0.088], [0.0635, -0.08]], x, y + 0.04, 0.09, 28));
  for (const s of [1, -1]) {
    const g = ravnina(0.95, 0.9, [0, 0, 0], "z+", false);
    if (s > 0) g.rotateZ(Math.PI);
    k.bez("konus", mesti(g, x, y + 0.04 + s * 0.42, 0.024));
  }
}

/** Крило на двукрилата врата: чела, плочи с фаска, матова шпионка, дръжка, панти, ритник. */
export function krilo(k: Kup, w: number, h: number, sx: number) {
  const cx = (sx * w) / 2;
  const r = 0.115;
  k.d("vrata", kut(w - 0.01, h - 0.01, 0.026, cx, h / 2, 0));
  const chelo = [r, h * 0.42, h - r];
  for (const s of [-1, 1]) k.d("vrata", skos(r, h, 0.045, cx + s * (w / 2 - r / 2), h / 2, 0, 0.004));
  for (const y of [r * 0.9, h * 0.42, h - r / 2]) k.d("vrata", skos(w - 2 * r, y < 0.2 ? r * 1.8 : r, 0.044, cx, y, 0, 0.004));
  const pl: [number, number][] = [
    [r * 1.8, chelo[1] - r / 2],
    [chelo[1] + r / 2, h - r],
  ];
  for (const [a, b] of pl) for (const z of [-1, 1]) k.d("vrata", skos(w - 2 * r - 0.05, b - a - 0.05, 0.012, cx, (a + b) / 2, z * 0.014, 0.0058));
  for (const z of [-1, 1]) {
    const x = sx * (w - 0.055);
    k.d("stomana", traba([[x, 0.82, z * 0.022], [x, 0.82, z * 0.078], [x, 1.52, z * 0.078], [x, 1.52, z * 0.022]], 0.0125, 12, 0.03));
    for (const y of [0.82, 1.52]) {
      const g = new THREE.CylinderGeometry(0.023, 0.025, 0.006, 20);
      g.rotateX(Math.PI / 2);
      k.d("stomana", mesti(g, x, y, z * 0.0255));
    }
    k.bez("stomana", skos(w - 0.06, 0.17, 0.0015, cx, 0.105, z * 0.0232, 0.0006));
  }
  for (const y of [0.25, h / 2, h - 0.25]) k.d("stomana", cil(0.009, 0.1, sx * 0.004, y, 0.026, 10));
}

/** Каса с профил около отвора (от едната страна на стената). */
export function kasa(k: Kup, x0: number, x1: number, h: number, mat: "vrata" | "shifer", sh = 0.12) {
  const deb = 0.03;
  for (const [x, w, y, hh] of [
    [x0 - sh / 2, sh, (h + sh) / 2, h + sh],
    [x1 + sh / 2, sh, (h + sh) / 2, h + sh],
    [(x0 + x1) / 2, x1 - x0, h + sh / 2, sh],
  ]) {
    k.d(mat, skos(w, hh, deb, x, y, deb / 2, 0.005));
    if (w < hh) for (const s of [-1, 1]) k.d(mat, skos(0.022, hh, 0.012, x + s * (sh / 2 - 0.02), y, deb + 0.004, 0.005));
    else k.d(mat, skos(w, 0.022, 0.012, x, y + sh / 2 - 0.02, deb + 0.004, 0.005));
  }
}

/** Саксия с фикус: стъбла и огънати листа. */
export function rastenie(k: Kup, x: number, z: number, h: number, kk: Kach, seed: number) {
  const r = rng(seed);
  k.d("saksiya", strug([[0, 0], [0.145, 0], [0.155, 0.015], [0.2, 0.4], [0.205, 0.42], [0.19, 0.425], [0.183, 0.39]], x, 0, z, 28));
  k.bez("prast", mesti(new THREE.CircleGeometry(0.185, 20).rotateX(-Math.PI / 2), x, 0.39, z));
  const n = kk.fino ? 64 : 34;
  for (let s = 0; s < 3; s++) {
    const a = (s / 3) * 6.28 + r();
    k.d("prast", traba([[x + Math.cos(a) * 0.04, 0.38, z + Math.sin(a) * 0.04], [x + Math.cos(a) * 0.07, h * 0.6, z + Math.sin(a) * 0.07], [x + Math.cos(a) * 0.16, h * 0.95, z + Math.sin(a) * 0.16]], 0.009, 6, 0.2));
  }
  for (let i = 0; i < n; i++) {
    const t = i / n;
    const dl = 0.2 + r() * 0.1;
    const g = new THREE.PlaneGeometry(dl * 0.52, dl, 4, 5);
    const p = g.attributes.position;
    for (let j = 0; j < p.count; j++) {
      const v = p.getY(j) / dl + 0.5;
      const sh = Math.sin(Math.min(1, v * 1.05 + 0.03) * Math.PI) ** 0.7;
      const xx = p.getX(j) * sh;
      p.setXYZ(j, xx, v * dl, -v * v * dl * 0.55 + Math.abs(xx) * 0.35);
    }
    g.computeVertexNormals();
    const a = i * 2.4 + r() * 0.5;
    const y = 0.62 + t * (h - 0.62);
    const rr = 0.06 + 0.1 * Math.sin(t * 3.1);
    g.rotateX(0.95 - t * 0.55 + (r() - 0.5) * 0.4);
    g.rotateY(a);
    k.d("listo", mesti(g, x + Math.sin(a) * rr, y, z + Math.cos(a) * rr));
  }
}

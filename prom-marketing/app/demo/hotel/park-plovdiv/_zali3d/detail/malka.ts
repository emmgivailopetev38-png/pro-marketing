/* Малката зала по снимките: високи прозорци с тънки пердета и сиви завеси, шиферна стена
   „на тухла“, ламперия с ребра, тъмен корниз, кръгли плафониери, мокет под столовете. */

import * as THREE from "three";
import type { oborudvane } from "../podredbi";
import { kasa, kontakt, korniz, lamperia, pervaz, shifer, VIS } from "./chasti";
import { dipli, kut, mesti, ravnina, skos, traba, type Kach } from "./forma";
import type { Kup } from "./kup";
import { datchik, klimatik, plafoniera } from "./svetlinni";

type Ob = ReturnType<typeof oborudvane>;

/** Прозорец от пода почти до тавана: дограма, стъклопакет, первази. Местна система на стената. */
function prozorec(k: Kup, x: number, w: number, y0: number, y1: number, kk: Kach, i: number) {
  const h = y1 - y0;
  const dl = 0.2;
  // страниците на отвора
  k.d("byalaBoya", kut(0.012, h, dl, x - w / 2 - 0.006, (y0 + y1) / 2, -dl / 2), kut(0.012, h, dl, x + w / 2 + 0.006, (y0 + y1) / 2, -dl / 2), kut(w, 0.012, dl, x, y1 + 0.006, -dl / 2));
  k.d("byalaBoya", skos(w + 0.08, 0.03, dl + 0.05, x, y0 - 0.015, -dl / 2 + 0.025, 0.006));
  // касата, средният борд и крилата
  const z = -0.13;
  const p = 0.06;
  for (const s of [-1, 1]) k.d("byalaBoya", skos(p, h, 0.07, x + s * (w / 2 - p / 2), (y0 + y1) / 2, z, 0.006));
  for (const y of [y0 + p / 2, y0 + 0.75, y1 - p / 2]) k.d("byalaBoya", skos(w, p, 0.07, x, y, z, 0.006));
  k.d("byalaBoya", skos(0.09, h, 0.075, x, (y0 + y1) / 2, z + 0.004, 0.006));
  k.d("stomana", skos(0.024, 0.07, 0.012, x + 0.02, y0 + 1.15, z + 0.046, 0.004), skos(0.018, 0.12, 0.014, x + 0.02, y0 + 1.1, z + 0.062, 0.005));
  k.bez("staklo", ravnina(w - p, h - p, [x, (y0 + y1) / 2, z], "z+"));
  // тънкото перде зад завесите
  k.bez("perde", mesti(dipli(w + 0.36, VIS - 0.13, Math.round(w * 13), 0.022, kk, i * 3 + 1), x, 0.012, 0.09));
  for (const s of [-1, 1]) k.d("zavesa", mesti(dipli(0.5, VIS - 0.125, 7, 0.04, kk, i * 5 + s), x + s * (w / 2 + 0.17), 0.01, 0.16));
}

export function malka(k: Kup, tav: Kup, o: Ob, kk: Kach) {
  const { sh, d, cx } = o;
  const vp = o.vrata;

  // ── подът: тъмни плочки по края, мокет в средата с метална лайсна ──
  const a = 0.9;
  k.bez("pod", ravnina(sh, a, [cx, 0, a / 2], "y+"), ravnina(sh, a, [cx, 0, d - a / 2], "y+"), ravnina(a, d - 2 * a, [a / 2, 0, d / 2], "y+"), ravnina(a, d - 2 * a, [sh - a / 2, 0, d / 2], "y+"));
  k.bez("moket", ravnina(sh - 2 * a, d - 2 * a, [cx, 0.004, d / 2], "y+"));
  for (const z of [a, d - a]) k.bez("stomana", kut(sh - 2 * a + 0.02, 0.006, 0.02, cx, 0.003, z));
  for (const x of [a, sh - a]) k.bez("stomana", kut(0.02, 0.006, d - 2 * a, x, 0.003, d / 2));

  // ── челната стена: ламперия, шиферно табло, ролетен екран ──
  k.stena("chelo", sh, d, () => {
    lamperia(k, 0, sh, 0, VIS, 5);
    pervaz(k, 0, sh);
    korniz(k, 0, sh, VIS);
    k.na(cx - 1.6, 0.72, 0.018, 0, () => shifer(k, 0, 3.2, 1.72, 4, 9, 1.1, false));
    kontakt(k, cx + 1.9, 0.32, false, 0.018);
    kontakt(k, cx + 1.9, 1.15, true, 0.018);
  });
  // витрината в ъгъла
  k.na(0.78, 0, 0.21, 0, () => {
    const w = 0.56;
    const h = 1.95;
    for (const s of [-1, 1]) k.d("korpusPrav", skos(0.02, h, 0.36, s * (w / 2 - 0.01), h / 2, 0, 0.003));
    k.d("korpusPrav", skos(w, 0.022, 0.37, 0, h, 0, 0.003), kut(w - 0.03, h, 0.01, 0, h / 2, -0.175));
    k.d("byalaBoya", skos(w - 0.012, 0.62, 0.018, 0, 0.36, 0.182, 0.003));
    k.d("stomana", traba([[w / 2 - 0.05, 0.45, 0.192], [w / 2 - 0.05, 0.45, 0.215], [w / 2 - 0.05, 0.57, 0.215], [w / 2 - 0.05, 0.57, 0.192]], 0.004, 6, 0.01));
    for (const y of [0.05, 0.69, 1.12, 1.52]) k.d("korpusPrav", skos(w - 0.03, 0.018, 0.33, 0, y, 0, 0.002));
    k.bez("staklo", ravnina(w - 0.02, h - 0.72, [0, 0.7 + (h - 0.72) / 2, 0.18], "z+"));
    for (const [x, y] of [[-0.12, 1.21], [0.12, 1.21], [0, 0.79], [0, 1.61]]) {
      k.d("mesing", skos(0.16, 0.12, 0.01, x, y, 0.02, 0.002, 0, -0.15));
      k.bez("byalo", kut(0.135, 0.095, 0.002, x, y, 0.028, 0, -0.15));
    }
  });

  // ── лявата стена с прозорците ──
  k.stena("lyavo", sh, d, () => {
    const pr = [1.7, 4.0, 6.3].map((z) => d - (z * d) / 8).sort((p, q) => p - q);
    const w = 1.42;
    const y0 = 0.14;
    const y1 = 2.92;
    let x = 0;
    pr.forEach((c, i) => {
      lamperia(k, x, c - w / 2, 0, VIS, 40 + i, i > 0);
      k.bez("lamperia", ravnina(w, VIS - y1, [c, (VIS + y1) / 2, 0], "z+"), ravnina(w, y0, [c, y0 / 2, 0], "z+"));
      prozorec(k, c, w, y0, y1, kk, i);
      x = c + w / 2;
    });
    lamperia(k, x, d, 0, VIS, 47);
    pervaz(k, 0, d);
    k.bez("navan", ravnina(d + 7, 4.6, [d / 2, 1.5, -2.6], "z+", false));
    // релсата на пердетата и корнизът пред нея
    k.d("byalo", skos(d - 0.3, 0.02, 0.14, d / 2, VIS - 0.105, 0.125, 0.004));
    k.d("shifer", skos(d, 0.15, 0.022, d / 2, VIS - 0.075, 0.235, 0.004), skos(d, 0.03, 0.04, d / 2, VIS - 0.145, 0.236, 0.008));
  });

  // ── дясната стена: шиферна облицовка „на тухла“, над нея ламперия ──
  k.stena("dyasno", sh, d, () => {
    lamperia(k, 0, d, 2.15, VIS, 61);
    shifer(k, 0, d, 2.15, 6, 2, 1.45);
    k.bez("ao", mesti(ravnina(d, 0.34, [0, 0, 0], "z+", false).rotateZ(Math.PI), d / 2, 0.17, 0.062));
    korniz(k, 0, d, VIS);
    for (const x of [1.1, 4.1]) kontakt(k, x, 0.35, false, 0.05);
    kontakt(k, d - 0.5, 1.15, true, 0.05);
    kontakt(k, d - 0.41, 1.15, true, 0.05);
    k.bez("ivica", ravnina(d, 0.8, [d / 2, 1.86, 0.0515], "z+", false));
  });

  // ── задната стена ──
  k.stena("gryb", sh, d, () => {
    lamperia(k, 0, sh - vp.x1, 0, VIS, 71);
    lamperia(k, sh - vp.x0, sh, 0, VIS, 73);
    lamperia(k, sh - vp.x1, sh - vp.x0, vp.h, VIS, 2, false);
    pervaz(k, 0, sh - vp.x1 - 0.14);
    pervaz(k, sh - vp.x0 + 0.14, sh);
    kasa(k, sh - vp.x1, sh - vp.x0, vp.h, "shifer", 0.14);
    korniz(k, 0, sh, VIS);
    klimatik(k, sh - 1.2, 2.72);
    kontakt(k, sh - vp.x0 + 0.3, 1.15, true, 0.017);
  });

  // ── таванът ──
  tav.bez("tavan", ravnina(sh, d, [cx, VIS, d / 2], "y-"));
  // скрит LED над корниза: мека ивица по тавана от трите стени без прозорци
  for (const [L, x, z, ry] of [
    [sh, cx, 0.1, 0],
    [d, sh - 0.1, d / 2, -Math.PI / 2],
    [sh, cx, d - 0.1, Math.PI],
  ]) {
    const g = ravnina(L, 0.85, [0, -0.425, 0], "z+", false);
    g.rotateX(-Math.PI / 2);
    tav.bez("ivica", mesti(flip(g), x, VIS - 0.004, z, ry));
  }
  for (const u of [0.22, 0.5, 0.78]) for (const v of [0.3, 0.7]) plafoniera(tav, sh * v, d * u, VIS, 0.21);
  datchik(tav, cx, d * 0.36, VIS);

}

/** Обръща лицето на равнината надолу (за да се вижда отдолу). */
function flip(g: THREE.BufferGeometry) {
  const i = g.index!;
  for (let a = 0; a < i.count; a += 3) {
    const t = i.getX(a);
    i.setX(a, i.getX(a + 2));
    i.setX(a + 2, t);
  }
  return g;
}

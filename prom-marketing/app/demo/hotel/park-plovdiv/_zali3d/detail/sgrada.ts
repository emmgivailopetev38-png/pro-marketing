/* Сглобява помещението: избраната зала, екранът, трибуната, вратата и фоайето с табелата. */

import * as THREE from "three";
import { oborudvane } from "../podredbi";
import type { ZalaKey } from "../tipove";
import { aplik, kasa, kontakt, korniz, krilo, pervaz, rastenie } from "./chasti";
import { cil, kut, ravnina, skos, type Kach } from "./forma";
import { golyama } from "./golyama";
import { Kup } from "./kup";
import { malka } from "./malka";
import type { MatD } from "./mat";
import { lunichka } from "./svetlinni";

export interface Sgrada {
  grupa: THREE.Group;
  tavan: THREE.Group;
  krilaL: THREE.Group;
  krilaD: THREE.Group;
  ekran: THREE.Mesh;
  etiket: THREE.Mesh;
}

export const STENA = 0.2;
export const FOAYE = 7;

/** Втори комплект UV върху пода на залата — за изпечените контактни сенки. */
function uvPod(gr: THREE.Object3D, mat: THREE.Material[], sh: number, d: number) {
  gr.traverse((x) => {
    if (!(x instanceof THREE.Mesh) || !mat.includes(x.material as THREE.Material)) return;
    const p = x.geometry.attributes.position;
    const uv = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) {
      uv[i * 2] = p.getX(i) / sh;
      uv[i * 2 + 1] = 1 - p.getZ(i) / d;
    }
    x.geometry.setAttribute("uv1", new THREE.BufferAttribute(uv, 2));
  });
}

function tribuna(k: Kup, x: number, z: number, w: number, dl: number) {
  k.na(x, 0, z, 0, () => {
    const h = 1.08;
    k.d("korpusPrav", skos(w - 0.06, h - 0.08, 0.025, 0, h / 2 + 0.02, dl / 2 - 0.02, 0.003));
    for (const s of [-1, 1]) k.d("korpusPrav", skos(0.028, h - 0.05, dl - 0.03, s * (w / 2 - 0.03), h / 2 + 0.005, 0, 0.003));
    k.d("korpusPrav", skos(w - 0.08, 0.022, dl - 0.1, 0, 0.62, -0.01, 0.003));
    k.d("korpus", skos(w + 0.02, 0.07, dl + 0.02, 0, 0.035, 0, 0.005));
    k.d("korpus", skos(w + 0.06, 0.03, dl + 0.05, 0, h + 0.03, -0.005, 0.005, 0, -0.17));
    k.d("korpus", skos(w + 0.02, 0.022, 0.018, 0, h + 0.012, -dl / 2 + 0.01, 0.004, 0, -0.17));
    k.bez("znak", ravnina(0.36, 0.36, [0, 0.76, dl / 2 - 0.0055], "z+", false));
  });
}

function fuaye(k: Kup, tav: Kup, o: ReturnType<typeof oborudvane>, kk: Kach) {
  const { cx, d, sh, vrata: vp } = o;
  const w = Math.min(sh, 7);
  const h = 3;
  k.na(cx - w / 2, 0, d + STENA, 0, () => {
    k.bez("fPod", ravnina(w, FOAYE, [w / 2, 0, FOAYE / 2], "y+"));
    tav.na(cx - w / 2, 0, d + STENA, 0, () => {
      tav.bez("tavan", ravnina(w, FOAYE, [w / 2, h, FOAYE / 2], "y-"));
      for (const z of [0.5, 2.7, 5]) for (const u of [0.2, 0.5, 0.8]) lunichka(tav, w * u, z, h);
    });
    const v0 = vp.x0 - cx + w / 2;
    const v1 = vp.x1 - cx + w / 2;
    const ukrasa = (a: number, b: number) => {
      // класически рамки по стената
      const n = Math.max(1, Math.round((b - a) / 1.1));
      const s = (b - a) / n;
      for (let i = 0; i < n; i++)
        for (const [y0, y1] of [
          [0.2, 0.86],
          [1.02, 2.62],
        ]) {
          const x0 = a + i * s + 0.09;
          const x1 = a + (i + 1) * s - 0.09;
          for (const y of [y0, y1]) k.d("stena", skos(x1 - x0, 0.026, 0.014, (x0 + x1) / 2, y, 0.007, 0.005));
          for (const x of [x0, x1]) k.d("stena", skos(0.026, y1 - y0 + 0.026, 0.014, x, (y0 + y1) / 2, 0.007, 0.005));
        }
      k.d("stena", skos(b - a, 0.04, 0.024, (a + b) / 2, 0.94, 0.012, 0.008));
    };
    // стената с вратата (гледа към фоайето)
    for (const [a, b] of [[0, v0], [v1, w]]) {
      k.bez("stena", ravnina(b - a, h, [(a + b) / 2, h / 2, 0], "z+"));
      pervaz(k, a === 0 ? 0 : a + 0.12, a === 0 ? b - 0.12 : b);
      ukrasa(a === 0 ? 0 : a + 0.12, a === 0 ? b - 0.12 : b);
    }
    k.bez("stena", ravnina(v1 - v0, h - vp.h, [w / 2, (h + vp.h) / 2, 0], "z+"));
    kasa(k, v0, v1, vp.h, "vrata", 0.12);
    korniz(k, 0, w, h, 0.8, "byalaBoya");
    for (const s of [-1, 1]) aplik(k, w / 2 + s * 1.38, 1.78);
    // табелата над вратата и малката до нея
    k.d("mesing", skos(1.34, 0.42, 0.014, w / 2, vp.h + 0.36, 0.007, 0.004));
    k.bez("tabela", ravnina(1.3, 0.38, [w / 2, vp.h + 0.36, 0.0146], "z+", false));
    kontakt(k, v1 + 0.24, 1.12, true);
    // страничните и задната стена
    k.na(0, 0, FOAYE, Math.PI / 2, () => {
      k.bez("stena", ravnina(FOAYE, h, [FOAYE / 2, h / 2, 0], "z+"));
      pervaz(k, 0, FOAYE);
      korniz(k, 0, FOAYE, h, 0.8, "byalaBoya");
      ukrasa(0, FOAYE);
      for (const x of [1.65, 5]) aplik(k, x, 1.78);
      k.d("mesing", skos(1.06, 0.76, 0.03, FOAYE / 2, 1.75, 0.03, 0.006));
      k.bez("kartina", ravnina(0.96, 0.66, [FOAYE / 2, 1.75, 0.0465], "z+", false));
    });
    k.na(w, 0, 0, -Math.PI / 2, () => {
      k.bez("stena", ravnina(FOAYE, h, [FOAYE / 2, h / 2, 0], "z+"));
      pervaz(k, 0, FOAYE);
      korniz(k, 0, FOAYE, h, 0.8, "byalaBoya");
      ukrasa(0, FOAYE);
      for (const x of [1.65, 5]) aplik(k, x, 1.78);
    });
    k.bez("stena", ravnina(w, h, [w / 2, h / 2, FOAYE], "z-"));
    // растения от двете страни
    for (const s of [-1, 1]) {
      const x = w / 2 + s * Math.min(2.3, w / 2 - 0.5);
      rastenie(k, x, 0.5, 1.75, kk, 7 + s);
      k.bez("petno", ravnina(1, 1, [x, 0.003, 0.5], "y+", false));
    }
  });
}

export function postroiSgrada(zala: ZalaKey, m: MatD, kk: Kach): Sgrada {
  const o = oborudvane(zala);
  const { sh, d, cx, vrata: vp, ekran: e } = o;
  const grupa = new THREE.Group();
  const tavan = new THREE.Group();
  const k = new Kup(m);
  const t = new Kup(m);

  if (o.golyama) golyama(k, t, o);
  else malka(k, t, o, kk);

  // ── екранът ──
  const ey = e.dolu + e.h / 2;
  const ez = o.golyama ? 0.034 : 0.12;
  if (o.golyama) {
    k.d("byalaBoya", skos(e.sh + 0.05, e.h + 0.05, 0.03, cx, ey, 0.016, 0.004));
  } else {
    // ролетка: кутия, черен кант, тежест, връвчица
    k.d("byalo", skos(e.sh + 0.24, 0.085, 0.09, cx, e.dolu + e.h + 0.09, 0.115, 0.018, 0, 0, 2));
    k.d("cherno", kut(e.sh + 0.1, e.h + 0.1, 0.002, cx, ey, ez - 0.002));
    k.d("cherno", skos(e.sh + 0.12, 0.03, 0.026, cx, e.dolu - 0.06, ez, 0.008));
    k.d("cherno", cil(0.002, 0.16, cx, e.dolu - 0.15, ez, 5), cil(0.01, 0.03, cx, e.dolu - 0.24, ez, 8));
  }
  const ekran = new THREE.Mesh(ravnina(e.sh, e.h, [cx, ey, ez], "z+", false), m.ekran);
  ekran.receiveShadow = true;
  const nh = 0.32;
  const etiket = new THREE.Mesh(new THREE.PlaneGeometry(nh * m.nadpisAspekt, nh), m.etiketEkran);
  etiket.position.set(cx, e.dolu + e.h + 0.3, 0.3);
  etiket.renderOrder = 5;

  tribuna(k, o.tribuna.x, o.tribuna.z, o.tribuna.sh, o.tribuna.d);

  // ── вратата: облицовката на отвора, EXIT отвътре, фоайето ──
  const zc = d + STENA / 2;
  for (const x of [vp.x0 - 0.006, vp.x1 + 0.006]) k.d("vrata", kut(0.02, vp.h, STENA + 0.02, x, vp.h / 2, zc));
  k.d("vrata", kut(vp.x1 - vp.x0, 0.02, STENA + 0.02, cx, vp.h + 0.006, zc));
  k.bez("fPod", ravnina(vp.x1 - vp.x0, STENA, [cx, 0, zc], "y+"));
  k.bez("stomana", kut(vp.x1 - vp.x0, 0.004, 0.05, cx, 0.002, d + 0.03));
  k.stena("gryb", sh, d, () => {
    const y = o.golyama ? vp.h + 0.55 : vp.h + 0.32;
    const z = o.golyama ? 0.03 : 0.05;
    k.d("byalo", skos(0.42, 0.17, 0.05, cx, y, z, 0.006));
    k.bez("izhod", ravnina(0.4, 0.15, [cx, y, z + 0.0258], "z+", false));
  });
  fuaye(k, t, o, kk);

  k.gotovo(grupa);
  t.gotovo(tavan);
  uvPod(grupa, [m.pod, m.podKrem, m.moket], sh, d);
  grupa.add(ekran, etiket, tavan);

  const mkKrilo = (s: -1 | 1) => {
    const g = new THREE.Group();
    g.position.set(s < 0 ? vp.x0 : vp.x1, 0, d + STENA - 0.03);
    const kr = new Kup(m);
    krilo(kr, (vp.x1 - vp.x0) / 2 - 0.0008, vp.h - 0.012, -s);
    kr.gotovo(g);
    g.children.forEach((c) => (c.position.y = 0.006));
    grupa.add(g);
    return g;
  };
  return { grupa, tavan, krilaL: mkKrilo(-1), krilaD: mkKrilo(1), ekran, etiket };
}

/* Продуктите на месарницата като предмети: формата, срезът и подложката следват снимките им.
   Мястото на всеки е 0,94 × 0,5 (ширина × дълбочина), лицето е към +Z. */

import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { cherva, kanap, Kup, litse, mesti, oblo, rezen, tava, type V3 } from "./formi";
import { rng } from "./karti";
import type { Obv, Srz } from "./materiali";

type R = () => number;
const D = 0.036; // дебелина на дъската

const daska = (k: Kup) => k.dobavi("buk", mesti(oblo(0.92, D, 0.48, 0.014), 0, D / 2, 0));

function lyuta(k: Kup, x: number, z: number, ug: number, y = D, dalg = 0.16) {
  const g = cherva([[0, 0, 0], [dalg * 0.4, 0.004, 0.02], [dalg * 0.8, 0, 0.004], [dalg, 0.006, -0.03]], 0.02, { seg: 12, str: 8, kraj: [0.16, 0.75], nerav: 0.06 });
  k.dobavi("lyuto", mesti(g, x, y + 0.019, z, 0, ug));
  k.dobavi("zeleno", boya(mesti(cherva([[0, 0, 0], [-0.03, 0.01, 0], [-0.05, 0.022, 0.006]], 0.007, { seg: 6, str: 6, kraj: [0, 0.1] }), x, y + 0.019, z, 0, ug), 0.2, 0.32, 0.08));
}
function chesan(k: Kup, x: number, z: number, y = D) {
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const g = new THREE.SphereGeometry(0.03, 8, 8);
    g.scale(0.75, 1.15, 0.95);
    k.dobavi("chesan", mesti(g, x + Math.cos(a) * 0.022, y + 0.031, z + Math.sin(a) * 0.022, 0, -a));
  }
  k.dobavi("chesan", mesti(new THREE.CylinderGeometry(0.005, 0.014, 0.05, 7), x, y + 0.075, z, 0.1, 0, 0.15));
}
function boya(g: THREE.BufferGeometry, r: number, gr: number, b: number) {
  const c = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < c.length; i += 3) c.set([r, gr, b], i);
  g.setAttribute("color", new THREE.BufferAttribute(c, 3));
  return g;
}

/** Стрък магданоз: дръжка и накъдрени листенца. */
export function magdanoz(k: Kup, x: number, y: number, z: number, r: R, broi = 26, m = 1) {
  for (let i = 0; i < broi; i++) {
    const a = r() * Math.PI * 2;
    const d = Math.sqrt(r()) * 0.075 * m;
    const s = (0.022 + r() * 0.018) * m;
    const g = new THREE.CircleGeometry(s, 7);
    const p = g.attributes.position;
    for (let j = 1; j < p.count; j++) p.setXYZ(j, p.getX(j) * (j % 2 ? 1 : 0.55), p.getY(j) * (j % 2 ? 1 : 0.55), (j % 2 ? 0.006 : -0.004) * m);
    g.computeVertexNormals();
    const t = 0.7 + r() * 0.6;
    k.dobavi("zeleno", boya(mesti(g, x + Math.cos(a) * d, y + 0.012 + r() * 0.05 * m, z + Math.sin(a) * d * 0.7, -Math.PI / 2 + (r() - 0.5) * 1.5, a, (r() - 0.5) * 1.2), 0.05 * t, 0.15 * t, 0.025 * t));
  }
}

/** Рязан колбас: парчето отзад с лице към клиента и ветрило от резени отпред. */
function salam(k: Kup, r: R, s: Srz, o: Obv, rad: number, x: { ploska?: number; nerav?: number; rezeni?: number; lenta?: boolean; mrezha?: boolean; dalg?: number } = {}) {
  const { ploska = 1, nerav = 0.025, rezeni = 6, dalg = 0.56 } = x;
  daska(k);
  const seme = rad * 100 + dalg * 7;
  const y = D + rad * ploska;
  const ug = -0.62; // лицето на среза гледа към камерата, леко наляво
  const os: V3 = [Math.cos(ug), 0, Math.sin(ug)];
  const nach: V3 = [-0.02, y, 0.06];
  const t = (d: number): V3 => [nach[0] + os[0] * d, y, nach[2] + os[2] * d * 0.62];
  const posoka = Math.atan2(os[2] * 0.62, os[0]);
  k.dobavi(`o:${o}`, cherva([t(0), t(dalg * 0.33), t(dalg * 0.7), t(dalg)], rad, { ploska, nerav, seme, kraj: [0, rad / dalg / 1.1], seg: 30, str: 26 }));
  k.dobavi(`s:${s}`, mesti(litse(rad * 0.995, seme, nerav, ploska), nach[0] - Math.cos(posoka) * 0.001, y, nach[2] - Math.sin(posoka) * 0.001, 0, -posoka - Math.PI / 2));
  const kr = t(dalg);
  k.dobavi("kanap", kanap([[kr[0] - 0.012, y + 0.012, kr[2]], [kr[0] + 0.03, y + 0.03, kr[2]], [kr[0] + 0.05, y - 0.01, kr[2] + 0.02], [kr[0] + 0.07, y - rad * 0.8, kr[2] + 0.03]]));
  const prasten = (d: number, w: number, kr2: number) => {
    const g = new THREE.CylinderGeometry(rad * kr2, rad * kr2, w, 28, 1, true);
    g.scale(1, 1, ploska);
    // логото се чете по дължината и се повтаря около салама
    const u = g.attributes.uv;
    for (let i = 0; i < u.count; i++) u.setXY(i, 1 - u.getY(i), u.getX(i) * 6);
    g.rotateZ(Math.PI / 2);
    const c = t(d);
    return mesti(g, c[0], y, c[2], 0, -posoka);
  };
  if (x.lenta) k.dobavi("etiket", prasten(dalg * 0.42, 0.2, 1.022));
  if (x.mrezha) {
    for (let i = 0; i < 7; i++) k.dobavi("kanap", mesti(new THREE.TorusGeometry(rad * 1.015, 0.0055, 5, 26), ...t(dalg * (0.12 + i * 0.115)), 0, -posoka + Math.PI / 2 + (i % 2 ? 0.12 : -0.12)));
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.3;
      const tt = (d: number, kk: number): V3 => {
        const c = t(d);
        return [c[0] - Math.sin(posoka) * Math.cos(a) * rad * kk, c[1] + Math.sin(a) * rad * kk, c[2] + Math.cos(posoka) * Math.cos(a) * rad * kk];
      };
      k.dobavi("kanap", kanap([tt(dalg * 0.1, 1.01), tt(dalg * 0.4, 1.02), tt(dalg * 0.78, 1.02), tt(dalg * 0.93, 0.6)], 0.0045));
    }
  }
  // резените лягат един върху друг, първият е на дъската
  for (let i = 0; i < rezeni; i++) {
    const q = rezen(rad * (0.97 + r() * 0.04), 0.013, seme, nerav, ploska);
    const px = -0.34 + i * 0.062 * (rad / 0.13);
    const pz = 0.13 + Math.sin(i * 1.4) * 0.012 - i * 0.004;
    const nakl = -Math.PI / 2 + 0.16 + r() * 0.05;
    for (const g of [...q.litsa, q.rab]) mesti(mesti(g, 0, 0, 0, 0, 0, r() * 0.01 + i * 0.5), px, D + 0.022 + i * 0.0075, pz, nakl, 0.42, 0);
    k.dobavi(`s:${s}`, ...q.litsa);
    k.dobavi(`o:${o}`, q.rab);
  }
}

/** Парче с кора и открит разрез отпред (сланина, димляно месо, бузи). */
function parche(k: Kup, r: R, kora: Obv, lits: "slanina" | "buza" | `s:${Srz}`, w: number, h: number, d: number, rezeni: number) {
  daska(k);
  const g = new RoundedBoxGeometry(w, h, d, 5, Math.min(h * 0.32, 0.06));
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    p.setY(i, y * (1 + Math.sin(x * 9 + 1) * 0.06) + (y > 0 ? Math.sin(x * 14) * 0.006 : 0));
    p.setZ(i, p.getZ(i) * (1 + Math.sin(x * 7 + 2) * 0.05));
  }
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) uv.set([p.getX(i) + p.getY(i) * 0.3, p.getZ(i) + p.getY(i)], i * 2);
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  g.computeVertexNormals();
  const ug = 0.5;
  const cx = 0.17;
  const cz = -0.05;
  k.dobavi(`o:${kora}`, mesti(g, cx, D + h / 2, cz, 0, ug));
  const lice = (ww: number, hh: number) => {
    const s = new THREE.Shape();
    const a = ww / 2;
    const b = hh / 2;
    const q = Math.min(b * 0.55, 0.05);
    s.moveTo(-a + q, -b).lineTo(a - q, -b).quadraticCurveTo(a, -b, a, -b + q).lineTo(a, b - q).quadraticCurveTo(a, b, a - q, b);
    s.lineTo(-a + q, b).quadraticCurveTo(-a, b, -a, b - q).lineTo(-a, -b + q).quadraticCurveTo(-a, -b, -a + q, -b);
    const f = new THREE.ShapeGeometry(s, 4);
    const u = f.attributes.uv;
    for (let i = 0; i < u.count; i++) u.setXY(i, (u.getX(i) + a) / ww, (u.getY(i) + b) / hh);
    return f;
  };
  // разрезът е в лявата къса страна, обърната към клиента
  k.dobavi(lits, mesti(lice(d * 0.97, h * 0.97), cx - Math.cos(ug) * (w / 2 + 0.002), D + h / 2, cz + Math.sin(ug) * (w / 2 + 0.002), 0, ug - Math.PI / 2));
  for (let i = 0; i < rezeni; i++) {
    const hh = h * (0.95 + r() * 0.05);
    const dd = d * 0.95;
    const m = (f: THREE.BufferGeometry) => mesti(f, -0.33 + i * 0.058, D + 0.018 + i * 0.006, 0.13 + (r() - 0.5) * 0.004 - i * 0.012, -Math.PI / 2 + 0.13, 0.35 + i * 0.03, 0);
    k.dobavi(lits, m(lice(dd, hh)));
    const s = new RoundedBoxGeometry(dd, hh, 0.012, 2, 0.005);
    s.translate(0, 0, -0.0068);
    k.dobavi(`o:${kora}`, m(s));
  }
}

const podkova = (cx: number, cz: number, w: number, d: number, y: number): V3[] => [[cx - w / 2, y, cz + d], [cx - w * 0.54, y, cz + d * 0.3], [cx - w * 0.3, y, cz - d * 0.45], [cx, y, cz - d * 0.7], [cx + w * 0.3, y, cz - d * 0.45], [cx + w * 0.54, y, cz + d * 0.3], [cx + w / 2, y, cz + d]];

function navita(k: Kup, kakvo: Obv, rad: number, broi: number, y: number, m = 0.215) {
  const t: V3[] = [];
  const n = Math.ceil(broi * 12);
  for (let i = 0; i <= n; i++) {
    const a = (i / 12) * Math.PI * 2;
    const q = m - (i / n) * (m - rad * 0.9);
    t.push([Math.cos(a) * q * 1.32, y + rad, Math.sin(a) * q * 0.98]);
  }
  k.dobavi(`o:${kakvo}`, cherva(t, rad, { seg: n * 3, str: 10, nerav: 0.07, kraj: [0.015, 0.02] }));
}

function etiketVarhu(k: Kup, x: number, y: number, z: number, ug = 0) {
  const g = new THREE.PlaneGeometry(0.2, 0.145);
  k.dobavi("etiket", mesti(g, x, y, z, -Math.PI / 2, ug));
}

type Pravi = (k: Kup, r: R, broi: number) => void;
const NA_TEGLO = 3;

export const MODELI: Record<string, Pravi> = {
  lukanka: (k, r, broi) => {
    daska(k);
    for (let i = 0; i < Math.min(broi, NA_TEGLO); i++) {
      const y = D + 0.046 + (i === 2 ? 0.085 : 0);
      const z = i === 2 ? -0.09 : -0.15 + i * 0.13;
      const x = i === 2 ? 0.06 : 0.04 + i * 0.05;
      k.dobavi("o:lukanka", mesti(cherva([[-0.36, 0, 0.02], [-0.12, 0, -0.01], [0.14, 0, 0], [0.36, 0, 0.03]], 0.075, { ploska: 0.6, nerav: 0.05, seme: i + 2, seg: 34, str: 18, kraj: [0.09, 0.09] }), x, y, z, 0, 0.05 - i * 0.07));
      k.dobavi("kanap", kanap([[x + 0.34, y, z], [x + 0.39, y + 0.02, z + 0.01], [x + 0.41, y - 0.03, z + 0.05], [x + 0.4, D + 0.006, z + 0.09]]));
    }
    for (let i = 0; i < 6; i++) {
      const q = rezen(0.072, 0.012, 3, 0.03, 0.62);
      for (const g of [...q.litsa, q.rab]) mesti(g, -0.36 + i * 0.05, D + 0.02 + i * 0.004, 0.16 - i * 0.004, -Math.PI / 2 + 0.2, 0.5);
      k.dobavi("s:lukanka", ...q.litsa);
      k.dobavi("o:lukanka", q.rab);
    }
    lyuta(k, 0.1, 0.18, 0.3);
    chesan(k, 0.34, 0.16);
    void r;
  },
  sudzhuk: (k, _r, broi) => {
    daska(k);
    const n = Math.min(broi, NA_TEGLO);
    for (let i = 0; i < n; i++) {
      const cx = n === 1 ? 0 : -0.2 + i * 0.2;
      const y = D + 0.056 + (i % 2) * 0.09;
      k.dobavi("o:plesen", cherva(podkova(cx, -0.02 + (i % 2) * 0.03, 0.3, 0.2, y), 0.057, { nerav: 0.07, seme: i * 3 + 1, seg: 44, str: 16, kraj: [0.07, 0.07] }));
      k.dobavi("kanap", kanap([[cx - 0.15, y, 0.19], [cx - 0.08, y + 0.03, 0.225], [cx + 0.06, y + 0.02, 0.225], [cx + 0.15, y, 0.19]]));
    }
    lyuta(k, 0.28, 0.14, 0.9);
  },
  petrohan: (k, _r, broi) => {
    daska(k);
    const p: [number, number, number, number][] = [[0, 0, -0.13, 0.08], [0.02, 0, 0.0, -0.06], [-0.02, 1, -0.07, 0.26], [0.0, 0, 0.12, 0.03], [0.04, 1, 0.05, -0.18]];
    for (let i = 0; i < (broi === NA_TEGLO ? 5 : Math.min(broi, 5)); i++) {
      const [x, red, z, u] = p[i];
      k.dobavi("o:tamno", mesti(cherva([[-0.38, 0, 0], [-0.15, 0, 0.018], [0.1, 0, -0.012], [0.38, 0, 0.01]], 0.041, { nerav: 0.13, seme: i * 2 + 1, seg: 34, str: 12, kraj: [0.05, 0.05] }), x, D + 0.041 + red * 0.078, z, 0, u));
    }
    chesan(k, 0.36, 0.2);
  },
  "sushen-vrat": (k, r) => salam(k, r, "vrat", "tamno", 0.142, { nerav: 0.07, mrezha: true, rezeni: 5, dalg: 0.5 }),
  "delikatesen-shpek": (k, r) => salam(k, r, "shpek", "plesen", 0.118, { nerav: 0.05, rezeni: 6 }),
  "zagrebski-shpek": (k, r) => salam(k, r, "zagrebski", "plesen", 0.104, { nerav: 0.04, rezeni: 7, dalg: 0.62 }),
  "shpekov-salam": (k, r) => salam(k, r, "shpekov", "piper", 0.112, { nerav: 0.04, rezeni: 6 }),
  "tsarska-slanina": (k, r) => {
    parche(k, r, "piper", "slanina", 0.42, 0.17, 0.25, 6);
    lyuta(k, 0.12, 0.19, 0.1);
  },
  "dimlyano-meso": (k, r) => parche(k, r, "pusheno", "s:dimlyano", 0.42, 0.19, 0.24, 6),
  "pusheni-buzi": (k, r) => parche(k, r, "pusheno", "buza", 0.36, 0.18, 0.29, 5),
  "varena-nadenitsa": (k) => {
    daska(k);
    for (let i = 0; i < 3; i++) k.dobavi("o:varena", cherva(podkova(-0.24 + i * 0.24, -0.02 + (i % 2) * 0.04, 0.24, 0.18, D + 0.06 + (i === 1 ? 0.075 : 0)), 0.06, { nerav: 0.03, seme: i + 1, seg: 44, str: 18, kraj: [0.09, 0.09] }));
    chesan(k, 0.4, 0.19);
  },
  "salam-kamchia": (k, r) => salam(k, r, "kamchia", "portokal", 0.13, { nerav: 0.012, rezeni: 6, lenta: true, dalg: 0.58 }),
  "hamburgski-salam": (k, r) => salam(k, r, "hamburg", "portokal", 0.15, { nerav: 0.012, rezeni: 5, lenta: true, dalg: 0.5 }),
  babe: (k, r) => salam(k, r, "babe", "bledo", 0.155, { nerav: 0.05, rezeni: 4, dalg: 0.46 }),
  bahur: (k, r) => salam(k, r, "babe", "bledo", 0.098, { nerav: 0.06, rezeni: 6, dalg: 0.6 }),
  kebapche: (k) => {
    k.dobavi("penka", ...tava(0.9, 0.06, 0.48));
    for (let i = 0; i < 10; i++) k.dobavi("o:surovo", mesti(cherva([[0, 0, -0.18], [0.003, 0, 0], [0, 0, 0.18]], 0.036, { nerav: 0.1, seme: i * 1.7, seg: 18, str: 12, kraj: [0.07, 0.07] }), -0.365 + i * 0.081, 0.05, (i % 3) * 0.006 - 0.006, 0, (i % 2 ? 1 : -1) * 0.02));
    etiketVarhu(k, 0.0, 0.0905, 0.03);
  },
  kyufte: (k) => {
    k.dobavi("penka", ...tava(0.9, 0.06, 0.48));
    for (let i = 0; i < 8; i++) {
      const g = new THREE.SphereGeometry(0.098, 24, 14);
      const p = g.attributes.position;
      for (let j = 0; j < p.count; j++) {
        const a = Math.atan2(p.getZ(j), p.getX(j));
        const q = 1 + Math.sin(a * 3 + i * 2) * 0.03 + Math.sin(a * 7 + i) * 0.015;
        p.setXYZ(j, p.getX(j) * q, p.getY(j) * 0.36, p.getZ(j) * q);
      }
      g.computeVertexNormals();
      const uv = g.attributes.uv;
      for (let j = 0; j < uv.count; j++) uv.setXY(j, p.getX(j) + i * 0.17, p.getZ(j) + p.getY(j));
      k.dobavi("o:surovo", mesti(g, -0.315 + (i % 4) * 0.21, 0.052, i < 4 ? -0.108 : 0.108, 0, i));
    }
  },
  karnache: (k) => {
    k.dobavi("penka", ...tava(0.9, 0.06, 0.5, 0.2));
    navita(k, "surovo", 0.027, 3.6, 0.014, 0.21);
    etiketVarhu(k, 0, 0.069, 0);
  },
  "surova-nadenitsa": (k) => {
    k.dobavi("cherna", ...tava(0.9, 0.05, 0.5));
    navita(k, "surovo", 0.043, 2.3, 0.014, 0.2);
  },
  kayma: (k, r) => {
    k.dobavi("cherna", ...tava(0.9, 0.06, 0.5));
    for (let i = 0; i < 210; i++) {
      const a = r() * Math.PI * 2;
      const q = Math.sqrt(r());
      const x = Math.cos(a) * q * 0.37;
      const z = Math.sin(a) * q * 0.17;
      const vis = 0.03 + (1 - q * q) * 0.105;
      const u = r() * Math.PI * 2;
      const l = 0.06 + r() * 0.05;
      const dx = Math.cos(u) * l;
      const dz = Math.sin(u) * l * 0.7;
      k.dobavi("o:kayma", cherva([[x - dx, vis - 0.02 * r(), z - dz], [x - dx * 0.3 + (r() - 0.5) * 0.03, vis + 0.012, z - dz * 0.3], [x + dx * 0.4, vis + 0.008, z + dz * 0.4 + (r() - 0.5) * 0.03], [x + dx, vis - 0.025 * r(), z + dz]], 0.0125, { seg: 9, str: 6, kraj: [0.06, 0.06], nerav: 0.08, seme: i }));
    }
  },
  "svinski-vrat": (k, r) => {
    k.dobavi("cherna", ...tava(0.9, 0.05, 0.5));
    for (let i = 0; i < 4; i++) {
      const q = rezen(0.155, 0.045, 4.2 + i * 0.35, 0.16, 0.74);
      for (const g of [...q.litsa, q.rab]) mesti(g, -0.26 + i * 0.165, 0.055 + i * 0.012, 0.02 - i * 0.01, -Math.PI / 2 + 0.28, 0.75, r() * 0.01);
      k.dobavi("s:presen", ...q.litsa);
      k.dobavi("o:surovo", q.rab);
    }
  },
};

/** Плоските стоки в тава. */
export const TAVI = new Set(["kebapche", "kyufte", "karnache", "surova-nadenitsa", "kayma", "svinski-vrat"]);

export function produkt(id: string, broi = 3) {
  const k = new Kup();
  (MODELI[id] ?? MODELI.lukanka)(k, rng(id.length * 31 + id.charCodeAt(1)), broi);
  return k;
}

// Около къщата: основа като на архитектурен макет (плоча с трева и настилка),
// цокъл, веранда с дъски и мебели, макетни дървета. Апартаментът стои върху
// етажна плоча. Отгоре стои в студио, при разходка се вижда от прозорците.

import * as THREE from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { Formi } from "./formi";
import type { AProekt, Pravo } from "./tipove";

export const NIVO_TEREN = -0.16;

export type TerenOpis = { zona: Pravo; pateka: Pravo[]; formi: Formi; darveta: THREE.BufferGeometry | null };

export function granici(p: AProekt): Pravo {
  const r = p.steni.map((s) => s.r);
  return { x0: Math.min(...r.map((q) => q.x0)), y0: Math.min(...r.map((q) => q.y0)), x1: Math.max(...r.map((q) => q.x1)), y1: Math.max(...r.map((q) => q.y1)) };
}

// Входната врата: точката пред нея и посоката навън.
function vhodat(p: AProekt): { x: number; y: number; dx: number; dy: number; sh: number } | null {
  for (const s of p.steni) {
    const o = s.otvori.find((q) => q.vid === "vhodna");
    if (!o) continue;
    const c = (o.ot + o.do) / 2;
    const navan = s.lice.minus === null ? -1 : 1;
    const f = s.os === "h" ? (navan < 0 ? s.r.y0 : s.r.y1) : navan < 0 ? s.r.x0 : s.r.x1;
    return s.os === "h" ? { x: c, y: f, dx: 0, dy: navan, sh: o.do - o.ot } : { x: f, y: c, dx: navan, dy: 0, sh: o.do - o.ot };
  }
  return null;
}

const smesheno = (x: number, y: number, z: number) => Math.sin(x * 3.1 + y * 1.7) * 0.5 + Math.sin(y * 4.3 + z * 2.9) * 0.3 + Math.sin(z * 5.1 + x * 2.3) * 0.2;

// Макетно дърво: мека топка от пяна върху тънък ствол.
function korona(x: number, y: number, z: number, r: number, k: number): THREE.BufferGeometry {
  const surova = new THREE.IcosahedronGeometry(r, 7);
  surova.deleteAttribute("uv");
  surova.deleteAttribute("normal");
  const g = mergeVertices(surova, 1e-4);
  surova.dispose();
  const p = g.getAttribute("position");
  for (let i = 0; i < p.count; i++) {
    const [a, b, c] = [p.getX(i) / r, p.getY(i) / r, p.getZ(i) / r];
    const s = 1 + 0.12 * smesheno(a * 2 + k, b * 2, c * 2 + k) + 0.06 * smesheno(a * 6 + k, b * 6, c * 6) + 0.05 * smesheno(a * 15 + k, b * 15, c * 15);
    p.setXYZ(i, a * r * s, b * r * s * 1.08, c * r * s);
  }
  g.computeVertexNormals();
  g.translate(x, y, z);
  return g;
}

export function postroiKashtaOkolo(p: AProekt, veranda: Pravo | null): TerenOpis {
  const f = new Formi();
  const g = granici(p);
  const v = veranda ?? g;
  const zona: Pravo = { x0: Math.min(g.x0, v.x0) - 2.3, y0: Math.min(g.y0, v.y0) - 2, x1: Math.max(g.x1, v.x1) + 2.1, y1: Math.max(g.y1, v.y1) + 1.7 };
  // цокълът под външните стени и подът на къщата
  for (const s of p.steni) if (s.vid === "vanshna") f.kut("cokal", s.r.x0 - 0.012, NIVO_TEREN - 0.02, s.r.y0 - 0.012, s.r.x1 + 0.012, -0.004, s.r.y1 + 0.012);
  // основата на макета
  f.kut("osnova", zona.x0, NIVO_TEREN - 0.34, zona.y0, zona.x1, NIVO_TEREN - 0.012, zona.y1);
  f.kut("osnovaRab", zona.x0 - 0.07, NIVO_TEREN - 0.46, zona.y0 - 0.07, zona.x1 + 0.07, NIVO_TEREN - 0.34, zona.y1 + 0.07, 0.012);

  const pateka: Pravo[] = [];
  const e = vhodat(p);
  if (e) {
    // площадка пред входа и плочи до края на парцела
    const w = e.sh / 2 + 0.3;
    const pl = (d0: number, d1: number, ww: number): Pravo =>
      e.dx ? { x0: Math.min(e.x + e.dx * d0, e.x + e.dx * d1), x1: Math.max(e.x + e.dx * d0, e.x + e.dx * d1), y0: e.y - ww, y1: e.y + ww } : { y0: Math.min(e.y + e.dy * d0, e.y + e.dy * d1), y1: Math.max(e.y + e.dy * d0, e.y + e.dy * d1), x0: e.x - ww, x1: e.x + ww };
    const st = pl(0.012, 1.05, w);
    f.kut("kamak", st.x0, NIVO_TEREN - 0.01, st.y0, st.x1, -0.03, st.y1, 0.008);
    for (let d = 1.2; d < 9; d += 0.62) {
      const q = pl(d, d + 0.5, 0.42);
      if (q.x0 < zona.x0 + 0.15 || q.y0 < zona.y0 + 0.15 || q.x1 > zona.x1 - 0.15 || q.y1 > zona.y1 - 0.15) break;
      pateka.push(q);
    }
  }
  if (veranda) {
    f.kut("deska", veranda.x0, -0.05, veranda.y0 + 0.002, veranda.x1, -0.006, veranda.y1);
    f.kut("deskaRab", veranda.x0 + 0.03, NIVO_TEREN - 0.01, veranda.y0 + 0.03, veranda.x1 - 0.03, -0.05, veranda.y1 - 0.03);
    mebeliNaVerandata(f, veranda);
  }
  // дърветата стоят отзад и встрани: не закриват макета от началния ъгъл
  const kr: THREE.BufferGeometry[] = [];
  const darvo = (x: number, y: number, r: number, h: number, k: number) => {
    f.cil("stvol", 0.045, h, x, NIVO_TEREN, y, 10, 0.028);
    kr.push(korona(x, NIVO_TEREN + h + r * 0.55, y, r, k));
  };
  darvo(zona.x0 + 1.05, zona.y0 + 1.1, 0.8, 1.25, 1);
  darvo(zona.x0 + 2.35, zona.y0 + 2.6, 0.55, 0.85, 2.2);
  darvo(zona.x1 - 0.85, zona.y0 + 0.95, 0.62, 1.0, 3.7);
  darvo(zona.x1 - 0.95, g.y1 - 1.2, 0.5, 0.75, 5.1);
  for (let i = 0; i < 7; i++) kr.push(korona(g.x1 + 0.5 + (i % 2) * 0.12, NIVO_TEREN + 0.2, g.y0 + 0.9 + i * 0.62, 0.27 + (i % 3) * 0.05, i));
  const koroni = new Formi();
  for (const q of kr) koroni.dobavi("k", q);
  const mesh = koroni.meshove(() => new THREE.MeshBasicMaterial())[0];
  (mesh.material as THREE.Material).dispose();
  return { zona, pateka, formi: f, darveta: mesh.geometry };
}

function mebeliNaVerandata(f: Formi, v: Pravo) {
  const cx = v.x0 + (v.x1 - v.x0) * 0.27;
  const cy = (v.y0 + v.y1) / 2 + 0.35;
  const kreslo = (x: number, posoka: 1 | -1) => {
    const s = posoka;
    const X = (a: number, b: number): [number, number] => [Math.min(x + a * s, x + b * s), Math.max(x + a * s, x + b * s)];
    const kut = (mat: string, a: number, b: number, y0: number, y1: number, z0: number, z1: number, r = 0) => {
      const [p, q] = X(a, b);
      f.kut(mat, p, y0, cy + z0, q, y1, cy + z1, r, 3);
    };
    for (const z of [-0.36, 0.33]) {
      kut("darvoVan", -0.36, -0.32, 0, 0.66, z, z + 0.035);
      kut("darvoVan", 0.3, 0.34, 0, 0.56, z, z + 0.035);
      kut("darvoVan", -0.36, 0.36, 0.54, 0.57, z - 0.012, z + 0.047, 0.006);
    }
    kut("darvoVan", -0.34, 0.34, 0.22, 0.26, -0.34, 0.34);
    kut("platVan", -0.27, 0.34, 0.26, 0.4, -0.31, 0.31, 0.045);
    kut("platVan", -0.36, -0.22, 0.36, 0.78, -0.31, 0.31, 0.055);
  };
  kreslo(cx - 0.95, 1);
  kreslo(cx + 0.95, -1);
  f.cil("darvoVan", 0.3, 0.028, cx, 0.4, cy, 40);
  f.cil("metalVan", 0.018, 0.4, cx, 0, cy, 12);
  f.cil("metalVan", 0.17, 0.014, cx, -0.004, cy, 32);
  f.tyalo(
    "keramikaVan",
    [
      [0.001, 0],
      [0.045, 0],
      [0.055, 0.05],
      [0.03, 0.12],
      [0.033, 0.13],
      [0.001, 0.13],
    ],
    cx + 0.05,
    0.428,
    cy - 0.05,
  );
  // кашпи в двата предни ъгъла
  for (const x of [v.x0 + 0.45, v.x1 - 0.45]) {
    f.kut("betonVan", x - 0.24, -0.004, v.y1 - 0.62, x + 0.24, 0.46, v.y1 - 0.14, 0.018);
    f.dobavi("zelenoVan", korona(x, 0.68, v.y1 - 0.38, 0.33, x));
  }
}

export function postroiEtazh(p: AProekt): TerenOpis {
  const f = new Formi();
  const g = granici(p);
  const m = 0.42;
  const zona: Pravo = { x0: g.x0 - m, y0: g.y0 - m, x1: g.x1 + m, y1: g.y1 + m };
  // етажната плоча в разрез: бетон, под нея тънка тъмна фуга и основата на макета
  f.kut("beton", zona.x0, -0.3, zona.y0, zona.x1, -0.012, zona.y1);
  f.kut("osnova", zona.x0 + 0.12, -0.36, zona.y0 + 0.12, zona.x1 - 0.12, -0.3, zona.y1 - 0.12);
  f.kut("osnovaRab", zona.x0 - 0.3, -0.44, zona.y0 - 0.3, zona.x1 + 0.3, -0.36, zona.y1 + 0.3, 0.012);
  const e = vhodat(p);
  const pateka: Pravo[] = [];
  if (e) {
    const w = e.sh / 2 - 0.02;
    const q: Pravo = e.dx ? { x0: Math.min(e.x + e.dx * 0.03, e.x + e.dx * 0.4), x1: Math.max(e.x + e.dx * 0.03, e.x + e.dx * 0.4), y0: e.y - w, y1: e.y + w } : { x0: e.x - w, x1: e.x + w, y0: Math.min(e.y + e.dy * 0.03, e.y + e.dy * 0.4), y1: Math.max(e.y + e.dy * 0.03, e.y + e.dy * 0.4) };
    f.kut("izt", q.x0, -0.012, q.y0, q.x1, 0.002, q.y1, 0.003);
  }
  return { zona, pateka, formi: f, darveta: null };
}

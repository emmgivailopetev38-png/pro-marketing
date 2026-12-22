// Чисти функции за геометрията: събирач на четириъгълници (Sbor), кутии,
// наклонени призми, UV в метри от позицията в света и готовите форми за
// мебелите (заоблени кутии, цилиндри, тела на въртене, тръби).
// Осите в 3D: x = x от плана, y = нагоре (z от плана), z = y от плана.

import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { MatId } from "./materiali3d";

export type V3 = [number, number, number];
export type Lice = "px" | "nx" | "py" | "ny" | "pz" | "nz";

const NORMALI: Record<Lice, V3> = {
  px: [1, 0, 0],
  nx: [-1, 0, 0],
  py: [0, 1, 0],
  ny: [0, -1, 0],
  pz: [0, 0, 1],
  nz: [0, 0, -1],
};

// UV в метри: проекция по най-голямата съставка на нормалата.
export function uvSvyat(x: number, y: number, z: number, nx: number, ny: number, nz: number, o: V3): [number, number] {
  const ax = Math.abs(nx);
  const ay = Math.abs(ny);
  const az = Math.abs(nz);
  if (ay >= ax && ay >= az) return [x - o[0], z - o[2]];
  if (ax >= az) return [z - o[2], y - o[1]];
  return [x - o[0], y - o[1]];
}

export function svetovniUv(g: THREE.BufferGeometry, o: V3 = [0, 0, 0]) {
  const p = g.getAttribute("position");
  const n = g.getAttribute("normal");
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const [u, v] = uvSvyat(p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i), o);
    uv[i * 2] = u;
    uv[i * 2 + 1] = v;
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
}

// ───────── събирачът на четириъгълници ─────────

export class Sbor {
  p: number[] = [];
  n: number[] = [];
  t: number[] = [];
  i: number[] = [];

  get prazen() {
    return this.i.length === 0;
  }

  vrah(p: V3, n: V3, uv: [number, number]): number {
    this.p.push(p[0], p[1], p[2]);
    this.n.push(n[0], n[1], n[2]);
    this.t.push(uv[0], uv[1]);
    return this.p.length / 3 - 1;
  }

  tri(a: number, b: number, c: number) {
    this.i.push(a, b, c);
  }

  // Четириъгълник a-b-c-d (по реда на обиколката) с нормала n.
  // Посоката на обхождане се оправя сама според нормалата.
  quad(a: V3, b: V3, c: V3, d: V3, n: V3, o: V3 = [0, 0, 0], uvs?: [number, number][]) {
    const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const cr = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    const obratno = cr[0] * n[0] + cr[1] * n[1] + cr[2] * n[2] < 0;
    const tochki = [a, b, c, d];
    const idx = tochki.map((p, k) => this.vrah(p, n, uvs ? uvs[k] : uvSvyat(p[0], p[1], p[2], n[0], n[1], n[2], o)));
    if (obratno) {
      this.tri(idx[0], idx[2], idx[1]);
      this.tri(idx[0], idx[3], idx[2]);
    } else {
      this.tri(idx[0], idx[1], idx[2]);
      this.tri(idx[0], idx[2], idx[3]);
    }
  }

  geometria(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.t, 2));
    g.setIndex(this.i);
    g.computeBoundingSphere();
    return g;
  }
}

export type Sbori = Map<MatId, Sbor>;

export function sbor(s: Sbori, id: MatId): Sbor {
  let x = s.get(id);
  if (!x) {
    x = new Sbor();
    s.set(id, x);
  }
  return x;
}

// Кутия по оси, с материал за всяко лице (null = без лице).
export function kutiyaS(s: Sbori, mn: V3, mx: V3, mat: MatId | ((l: Lice) => MatId | null), o?: V3) {
  const [x0, y0, z0] = mn;
  const [x1, y1, z1] = mx;
  const lica: [Lice, V3, V3, V3, V3][] = [
    ["px", [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]],
    ["nx", [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]],
    ["py", [x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0]],
    ["ny", [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]],
    ["pz", [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]],
    ["nz", [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [x1, y0, z0]],
  ];
  for (const [l, a, b, c, d] of lica) {
    const m = typeof mat === "function" ? mat(l) : mat;
    if (m) sbor(s, m).quad(a, b, c, d, NORMALI[l], o);
  }
}

// Правоъгълна призма, завъртяна в плана: център (x, z), посока dir по дължината.
export function prizma(s: Sbori, cx: number, cz: number, dx: number, dz: number, dalzh: number, shir: number, y0: number, y1: number, mat: MatId) {
  const l = Math.hypot(dx, dz) || 1;
  const ux = dx / l;
  const uz = dz / l;
  const vx = -uz;
  const vz = ux;
  const a = dalzh / 2;
  const b = shir / 2;
  const ag: [number, number][] = [
    [cx - ux * a - vx * b, cz - uz * a - vz * b],
    [cx + ux * a - vx * b, cz + uz * a - vz * b],
    [cx + ux * a + vx * b, cz + uz * a + vz * b],
    [cx - ux * a + vx * b, cz - uz * a + vz * b],
  ];
  const sb = sbor(s, mat);
  for (let k = 0; k < 4; k++) {
    const p = ag[k];
    const q = ag[(k + 1) % 4];
    let nx = q[1] - p[1];
    let nz = -(q[0] - p[0]);
    const mx = (p[0] + q[0]) / 2 - cx;
    const mz = (p[1] + q[1]) / 2 - cz;
    if (nx * mx + nz * mz < 0) {
      nx = -nx;
      nz = -nz;
    }
    const nl = Math.hypot(nx, nz) || 1;
    sb.quad([p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]], [nx / nl, 0, nz / nl]);
  }
  sb.quad([ag[0][0], y1, ag[0][1]], [ag[1][0], y1, ag[1][1]], [ag[2][0], y1, ag[2][1]], [ag[3][0], y1, ag[3][1]], [0, 1, 0]);
  sb.quad([ag[0][0], y0, ag[0][1]], [ag[1][0], y0, ag[1][1]], [ag[2][0], y0, ag[2][1]], [ag[3][0], y0, ag[3][1]], [0, -1, 0]);
}

// ───────── форми за мебелите (локални координати, после се местят) ─────────

export type Chast = { g: THREE.BufferGeometry; mat: MatId; svoiUv?: boolean };

// Кутия с долен ръб y0 и център (x, z); r > 0 = заоблени/скосени ръбове.
export function kutiya(w: number, h: number, d: number, x: number, y0: number, z: number, r = 0.004, seg?: number): THREE.BufferGeometry {
  const rr = Math.min(r, w / 2, h / 2, d / 2);
  const g = rr > 0.0008 ? new RoundedBoxGeometry(w, h, d, seg ?? (rr > 0.02 ? 3 : 1), rr) : new THREE.BoxGeometry(w, h, d);
  g.translate(x, y0 + h / 2, z);
  return g;
}

// Цилиндър по оста y, долен ръб y0.
export function cilindar(r: number, h: number, x: number, y0: number, z: number, seg = 20, rGore?: number): THREE.BufferGeometry {
  const g = new THREE.CylinderGeometry(rGore ?? r, r, h, seg);
  g.translate(x, y0 + h / 2, z);
  return g;
}

// Тяло на въртене от профил [радиус, височина] (отдолу навън и нагоре).
export function vartene(profil: [number, number][], seg = 32): THREE.BufferGeometry {
  return new THREE.LatheGeometry(
    profil.map(([r, y]) => new THREE.Vector2(r, y)),
    seg,
  );
}

export function tuba(tochki: V3[], r: number, seg = 24): THREE.BufferGeometry {
  const kriva = new THREE.CatmullRomCurve3(tochki.map((p) => new THREE.Vector3(...p)));
  return new THREE.TubeGeometry(kriva, seg, r, 8, false);
}

// Завърта геометрия около ос през точка.
export function zavarti(g: THREE.BufferGeometry, os: "x" | "y" | "z", ugal: number, okolo: V3 = [0, 0, 0]): THREE.BufferGeometry {
  g.translate(-okolo[0], -okolo[1], -okolo[2]);
  if (os === "x") g.rotateX(ugal);
  else if (os === "y") g.rotateY(ugal);
  else g.rotateZ(ugal);
  g.translate(okolo[0], okolo[1], okolo[2]);
  return g;
}

// Слива частите по материал. Частите вече са в света.
export function slei(chasti: Chast[]): Map<MatId, THREE.BufferGeometry> {
  const po = new Map<MatId, THREE.BufferGeometry[]>();
  for (const c of chasti) {
    const g = c.g.index ? c.g : c.g.setIndex([...Array(c.g.getAttribute("position").count).keys()]);
    for (const ime of Object.keys(g.attributes)) {
      if (ime !== "position" && ime !== "normal" && ime !== "uv" && !(ime === "color" && (c.mat === "lista" || c.mat === "treva"))) g.deleteAttribute(ime);
    }
    g.morphAttributes = {};
    g.clearGroups();
    const l = po.get(c.mat) ?? [];
    l.push(g);
    po.set(c.mat, l);
  }
  const izhod = new Map<MatId, THREE.BufferGeometry>();
  for (const [mat, l] of po) {
    const g = l.length === 1 ? l[0] : mergeGeometries(l, false);
    if (g) {
      g.computeBoundingSphere();
      izhod.set(mat, g);
    }
    if (l.length > 1) for (const x of l) x.dispose();
  }
  return izhod;
}

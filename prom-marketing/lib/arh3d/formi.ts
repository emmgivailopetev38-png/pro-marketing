// Събирач на форми за детайлите: всичко с еднакъв материал се слива в една
// геометрия, UV е в метри (както в двигателя), за да са шарките в реален размер.

import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { AMebel } from "./tipove";

function uvMetri(g: THREE.BufferGeometry) {
  const p = g.getAttribute("position");
  const n = g.getAttribute("normal");
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i));
    const ay = Math.abs(n.getY(i));
    const az = Math.abs(n.getZ(i));
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const [u, v] = ay >= ax && ay >= az ? [x, z] : ax >= az ? [z, y] : [x, y];
    uv[i * 2] = u;
    uv[i * 2 + 1] = v;
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
}

export class Formi {
  private po = new Map<string, THREE.BufferGeometry[]>();

  // svoiUv: геометрията носи готови UV (картини)
  dobavi(mat: string, g: THREE.BufferGeometry, svoiUv = false) {
    const x = g;
    if (!x.index) x.setIndex([...Array(x.getAttribute("position").count).keys()]);
    if (!svoiUv) uvMetri(x);
    for (const ime of Object.keys(x.attributes)) if (ime !== "position" && ime !== "normal" && ime !== "uv") x.deleteAttribute(ime);
    x.clearGroups();
    x.morphAttributes = {};
    const l = this.po.get(mat) ?? [];
    l.push(x);
    this.po.set(mat, l);
  }

  // Кутия от ъгъл до ъгъл; r > 0 = заоблени ръбове.
  kut(mat: string, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, r = 0, seg = 2) {
    const [w, h, d] = [Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)];
    if (w < 1e-4 || h < 1e-4 || d < 1e-4) return;
    const rr = Math.min(r, w / 2.01, h / 2.01, d / 2.01);
    const g = rr > 0.0008 ? new RoundedBoxGeometry(w, h, d, seg, rr) : new THREE.BoxGeometry(w, h, d);
    g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    this.dobavi(mat, g);
  }

  cil(mat: string, r: number, h: number, x: number, y0: number, z: number, seg = 20, rGore = r, otvoren = false) {
    const g = new THREE.CylinderGeometry(rGore, r, h, seg, 1, otvoren);
    g.translate(x, y0 + h / 2, z);
    this.dobavi(mat, g);
  }

  // Тяло на въртене от профил [радиус, височина].
  tyalo(mat: string, profil: [number, number][], x: number, y: number, z: number, seg = 28) {
    const g = new THREE.LatheGeometry(
      profil.map(([r, h]) => new THREE.Vector2(r, h)),
      seg,
    );
    g.translate(x, y, z);
    this.dobavi(mat, g);
  }

  meshove(vzemi: (id: string) => THREE.Material): THREE.Mesh[] {
    const out: THREE.Mesh[] = [];
    for (const [id, l] of this.po) {
      const g = l.length === 1 ? l[0] : mergeGeometries(l, false);
      if (l.length > 1) for (const x of l) x.dispose();
      if (!g) continue;
      g.computeBoundingSphere();
      const m = new THREE.Mesh(g, vzemi(id));
      m.userData.mat = id;
      out.push(m);
    }
    this.po.clear();
    return out;
  }
}

// Локални координати на мебел: lx по широчината, lz от гърба (−) към лицето (+).
export function lokal(m: AMebel): { t: number; na: (lx: number, lz: number) => [number, number] } {
  const t = m.lice === "S" ? 0 : m.lice === "N" ? Math.PI : m.lice === "E" ? Math.PI / 2 : -Math.PI / 2;
  const c = Math.cos(t);
  const s = Math.sin(t);
  return { t, na: (lx, lz) => [m.x + lx * c + lz * s, m.y - lx * s + lz * c] };
}

// Кутия в локалните координати на мебел (завъртянията са кратни на 90°).
export function kutM(f: Formi, m: AMebel, mat: string, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, r = 0, seg = 2) {
  const { na } = lokal(m);
  const [ax, az] = na(x0, z0);
  const [bx, bz] = na(x1, z1);
  f.kut(mat, Math.min(ax, bx), y0, Math.min(az, bz), Math.max(ax, bx), y1, Math.max(az, bz), r, seg);
}

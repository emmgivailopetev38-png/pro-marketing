/* Екстрите: проектор (лъч към екрана), микрофон и 2 тонколони, флипчарт, кафе-пауза;
   и президиумът в голямата зала. */

import * as THREE from "three";
import { oborudvane } from "../podredbi";
import type { ZalaKey } from "../tipove";
import { VIS } from "./chasti";
import { cil, kut, mesti, skos, strug, traba, type Kach } from "./forma";
import { byufet, kraglaMasa, mestaKragli } from "./kafe";
import { Kup } from "./kup";
import type { MatD } from "./mat";
import { buket } from "./predmeti";
import { masa } from "./stolove";

export interface EkstriGrupi {
  proektor: THREE.Group;
  mikrofoni: THREE.Group;
  flipchart: THREE.Group;
  kafe: THREE.Group;
  /** кръглите маси: само когато зад последния ред има място */
  kragli: THREE.Group;
  proektorTelo: THREE.Group;
  lach: THREE.Mesh;
  pz: number;
}

/** Президиумът — за сблъсъците при разходката. */
export const PREZIDIUM = { dx: 0.55, z: 1.12, sh: 2.1, d: 0.62 };

const grupa = (m: MatD, fn: (k: Kup) => void) => {
  const g = new THREE.Group();
  const k = new Kup(m);
  fn(k);
  k.gotovo(g);
  return g;
};

function mikrofonShiya(k: Kup, x: number, y: number, z: number) {
  k.d("cherno", strug([[0, 0], [0.045, 0], [0.047, 0.01], [0.03, 0.022], [0.008, 0.026]], x, y, z, 20), traba([[x, y + 0.02, z], [x, y + 0.2, z], [x, y + 0.31, z - 0.09], [x, y + 0.33, z - 0.15]], 0.0042, 7, 0.08));
  const g = new THREE.CapsuleGeometry(0.011, 0.035, 4, 10);
  g.rotateX(Math.PI / 2 - 0.15);
  k.d("cherno", mesti(g, x, y + 0.333, z - 0.175));
}

function kolona(k: Kup) {
  k.d("cherno", skos(0.31, 0.54, 0.27, 0, 1.6, 0, 0.022, 0, 0, 2));
  k.d("chernMetal", skos(0.275, 0.49, 0.012, 0, 1.6, 0.137, 0.005));
  for (let i = 0; i < 24; i++) k.bez("cherno", kut(0.262, 0.004, 0.003, 0, 1.375 + i * 0.0196, 0.1437));
  k.bez("byalo", kut(0.012, 0.005, 0.002, 0.11, 1.348, 0.1445));
  k.d("cherno", cil(0.0175, 1.25, 0, 0.72, 0, 12), cil(0.026, 0.09, 0, 0.62, 0, 12));
  for (let i = 0; i < 3; i++) {
    const u = (i / 3) * 6.283 + 0.5;
    const c = Math.cos(u);
    const s = Math.sin(u);
    k.d("cherno", traba([[c * 0.024, 0.62, s * 0.024], [c * 0.3, 0.02, s * 0.3]], 0.0095, 8, 0), traba([[c * 0.02, 0.22, s * 0.02], [c * 0.21, 0.22, s * 0.21]], 0.006, 6, 0), cil(0.014, 0.03, c * 0.3, 0.015, s * 0.3, 10));
  }
}

function flip(k: Kup) {
  const naklon = 0.11;
  for (const s of [-1, 1]) k.d("chernMetal", traba([[s * 0.36, 0, 0.12], [s * 0.3, 1.9, -0.09]], 0.012, 10, 0), cil(0.017, 0.03, s * 0.36, 0.015, 0.12, 10));
  k.d("chernMetal", traba([[0, 1.75, -0.1], [0, 0, -0.42]], 0.012, 10, 0));
  k.d("byalo", skos(0.7, 1.02, 0.018, 0, 1.36, -0.015, 0.006, 0, -naklon));
  k.d("stomana", skos(0.68, 0.045, 0.03, 0, 1.845, -0.055, 0.008, 0, -naklon), skos(0.6, 0.016, 0.06, 0, 0.845, 0.065, 0.005));
  const l = new THREE.PlaneGeometry(0.63, 0.93, 1, 8);
  const p = l.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, 0.013 + 0.03 * Math.max(0, -p.getY(i) - 0.2) ** 1.5);
  l.computeVertexNormals();
  l.rotateX(-naklon);
  k.d("flipList", mesti(l, 0, 1.355, -0.015));
  for (let i = 0; i < 3; i++) {
    const mr = new THREE.CylinderGeometry(0.0085, 0.0085, 0.12, 10);
    mr.rotateZ(Math.PI / 2);
    k.d(i === 1 ? "himikal" : "cherno", mesti(mr, -0.18 + i * 0.16, 0.862, 0.07));
  }
}

/** Бюрото пред екрана с аранжировка и лаптоп (както на снимките). */
function prezidium(k: Kup, x: number, kk: Kach) {
  const { z, sh, d } = PREZIDIUM;
  k.na(x, 0, z, Math.PI, () => {
    const t = masa(sh, d, true, false);
    k.d("plot", t.plot);
    k.d("korpusPrav", t.osnova);
  });
  const n = kk.fino ? 1 : 0.55;
  k.d("cherno", skos(0.5, 0.05, 0.14, x + 0.35, 0.776, z, 0.01));
  k.d("cvetya", buket(x + 0.35, 0.8, z, 0.11, Math.round(34 * n), 3), buket(x + 0.2, 0.79, z + 0.01, 0.085, Math.round(20 * n), 4), buket(x + 0.5, 0.79, z + 0.01, 0.085, Math.round(20 * n), 6));
  k.na(x - 0.35, 0.7505, z - 0.05, Math.PI + 0.12, () => {
    k.d("stomana", skos(0.33, 0.014, 0.23, 0, 0.008, 0.02, 0.005), skos(0.33, 0.22, 0.008, 0, 0.12, -0.127, 0.004, 0, -0.3));
    k.bez("cherno", kut(0.28, 0.0015, 0.1, 0, 0.0158, -0.01));
  });
}

export function postroiEkstri(zala: ZalaKey, m: MatD, kk: Kach, koren: THREE.Group): EkstriGrupi {
  const o = oborudvane(zala);
  const { cx, sh, d, ekran: e } = o;

  // ── проекторът на тавана и лъчът ──
  const pz = o.golyama ? 5.2 : 3.6;
  const py = VIS - 0.36;
  const ox = cx - 0.07;
  const telo = grupa(m, (k) => {
    k.d("byalo", skos(0.34, 0.105, 0.27, cx, py, pz, 0.022, 0, 0, 3), cil(0.017, VIS - py - 0.05, cx, (VIS + py + 0.05) / 2, pz, 14), strug([[0.06, -0.012], [0.065, 0]], cx, VIS, pz, 24), skos(0.16, 0.012, 0.16, cx, py + 0.06, pz, 0.004));
    k.d("cherno", mesti(new THREE.CylinderGeometry(0.032, 0.036, 0.035, 24).rotateX(Math.PI / 2), ox, py + 0.005, pz - 0.145));
    k.bez("led", mesti(new THREE.CircleGeometry(0.025, 20).rotateY(Math.PI), ox, py + 0.005, pz - 0.1635));
    for (let i = 0; i < 7; i++) k.bez("cherno", kut(0.1, 0.0035, 0.002, cx + 0.08, py - 0.028 + i * 0.009, pz - 0.1355));
  });
  const proektor = new THREE.Group();
  const q = [
    [cx - e.sh / 2, e.dolu],
    [cx + e.sh / 2, e.dolu],
    [cx + e.sh / 2, e.dolu + e.h],
    [cx - e.sh / 2, e.dolu + e.h],
  ];
  const poz: number[] = [];
  for (let i = 0; i < 4; i++) poz.push(ox, py, pz - 0.16, q[i][0], q[i][1], 0.13, q[(i + 1) % 4][0], q[(i + 1) % 4][1], 0.13);
  const lg = new THREE.BufferGeometry();
  lg.setAttribute("position", new THREE.Float32BufferAttribute(poz, 3));
  const lach = new THREE.Mesh(lg, m.lach);
  lach.renderOrder = 3;
  proektor.add(telo, lach);

  const mikrofoni = grupa(m, (k) => {
    mikrofonShiya(k, o.tribuna.x + 0.12, 1.12, o.tribuna.z + 0.02);
    for (const kl of o.koloni) k.na(kl.x, 0, kl.z, kl.x < cx ? 0.35 : -0.35, () => kolona(k));
  });
  const flipchart = grupa(m, (k) => k.na(o.flipchart.x, 0, o.flipchart.z, -0.12, () => flip(k)));
  const kafe = grupa(m, (k) => byufet(k, o.kafe, kk));
  const kragli = grupa(m, (k) => mestaKragli(sh, d).forEach((p, i) => kraglaMasa(k, p.x, p.z, kk, i + 1)));
  if (o.golyama) koren.add(grupa(m, (k) => prezidium(k, cx + PREZIDIUM.dx, kk)));

  for (const g of [proektor, mikrofoni, flipchart, kafe, kragli]) {
    g.visible = false;
    koren.add(g);
  }
  return { proektor, mikrofoni, flipchart, kafe, kragli, proektorTelo: telo, lach, pz };
}

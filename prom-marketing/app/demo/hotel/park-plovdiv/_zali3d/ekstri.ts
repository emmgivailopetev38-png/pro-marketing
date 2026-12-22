/* Екстрите: проектор (лъч към екрана), микрофон + 2 тонколони, флипчарт, кафе-пауза. */

import * as THREE from "three";
import { cilindar, kutiya, slei } from "./geom";
import type { Materiali } from "./materiali";
import { oborudvane, VISOCHINA as H } from "./podredbi";
import { senkaKvadrat } from "./scena";
import type { ZalaKey } from "./tipove";

export interface EkstriGrupi {
  proektor: THREE.Group;
  mikrofoni: THREE.Group;
  flipchart: THREE.Group;
  kafe: THREE.Group;
  /** тялото на проектора (на тавана) и лъчът; pz — къде виси */
  proektorTelo: THREE.Group;
  lach: THREE.Mesh;
  pz: number;
}

const ms = (g: THREE.BufferGeometry, m: THREE.Material) => new THREE.Mesh(g, m);

export function postroiEkstri(zala: ZalaKey, m: Materiali, koren: THREE.Group): EkstriGrupi {
  const o = oborudvane(zala);
  const { cx } = o;
  const e = o.ekran;

  // ── проекторът на тавана и лъчът към екрана ──
  const proektor = new THREE.Group();
  const pz = o.golyama ? 5.2 : 3.6;
  const py = H - 0.42;
  const telo = new THREE.Group();
  proektor.add(telo);
  telo.add(ms(slei([kutiya(0.36, 0.13, 0.3, cx, py, pz), cilindar(0.015, 0.3, cx, py + 0.21, pz, 6), kutiya(0.2, 0.02, 0.2, cx, H - 0.01, pz)]), m.byalo));
  telo.add(ms(kutiya(0.09, 0.09, 0.02, cx, py, pz - 0.155), m.cherno));
  // пирамидата на лъча: от лещата до четирите ъгъла на екрана
  const a = new THREE.Vector3(cx, py, pz - 0.16);
  const x0 = cx - e.sh / 2;
  const x1 = cx + e.sh / 2;
  const y0 = e.dolu;
  const y1 = e.dolu + e.h;
  const z = 0.04;
  const c = [new THREE.Vector3(x0, y0, z), new THREE.Vector3(x1, y0, z), new THREE.Vector3(x1, y1, z), new THREE.Vector3(x0, y1, z)];
  const poz: number[] = [];
  for (let i = 0; i < 4; i++) {
    const p = c[i];
    const q = c[(i + 1) % 4];
    poz.push(a.x, a.y, a.z, p.x, p.y, p.z, q.x, q.y, q.z);
  }
  const lg = new THREE.BufferGeometry();
  lg.setAttribute("position", new THREE.Float32BufferAttribute(poz, 3));
  const lach = ms(lg, m.lach);
  lach.renderOrder = 3;
  proektor.add(lach);

  // ── микрофон на трибуната + 2 тонколони на стойки ──
  const mikrofoni = new THREE.Group();
  const t = o.tribuna;
  const vrat = new THREE.CylinderGeometry(0.008, 0.008, 0.36, 6);
  vrat.rotateX(-0.5);
  vrat.translate(t.x + 0.12, 1.29, t.z - 0.04);
  const glava = new THREE.SphereGeometry(0.035, 10, 8);
  glava.scale(1, 1.4, 1);
  glava.translate(t.x + 0.12, 1.45, t.z - 0.13);
  mikrofoni.add(ms(slei([vrat, glava, cilindar(0.03, 0.03, t.x + 0.12, 1.14, t.z + 0.05, 10)]), m.cherno));
  for (const k of o.koloni) {
    const chasti = [kutiya(0.3, 0.5, 0.26, k.x, 1.55, k.z, k.x < cx ? 0.35 : -0.35), cilindar(0.018, 1.3, k.x, 0.65, k.z, 8)];
    for (let i = 0; i < 3; i++) {
      const ug = (i / 3) * Math.PI * 2;
      const krak = new THREE.CylinderGeometry(0.012, 0.012, 0.62, 6);
      krak.rotateZ(0.75);
      krak.rotateY(ug);
      krak.translate(k.x + Math.cos(ug) * 0.2, 0.2, k.z - Math.sin(ug) * 0.2);
      chasti.push(krak);
    }
    mikrofoni.add(ms(slei(chasti), m.cherno));
    mikrofoni.add(ms(kutiya(0.24, 0.42, 0.01, k.x, 1.55, k.z, k.x < cx ? 0.35 : -0.35), m.ramkaEkran));
    mikrofoni.add(senkaKvadrat(m, k.x, k.z, 0.75, 0.75));
  }

  // ── флипчарт до екрана ──
  const flipchart = new THREE.Group();
  const f = o.flipchart;
  const krachta: THREE.BufferGeometry[] = [];
  for (const dx of [-0.3, 0.3]) krachta.push(kutiya(0.03, 1.85, 0.03, f.x + dx, 0.92, f.z, 0, -0.12));
  krachta.push(kutiya(0.03, 1.7, 0.03, f.x, 0.85, f.z + 0.3, 0, 0.25));
  krachta.push(kutiya(0.72, 0.04, 0.06, f.x, 0.88, f.z - 0.06));
  flipchart.add(ms(slei(krachta), m.stolMet));
  const list = new THREE.PlaneGeometry(0.68, 0.95);
  list.rotateX(-0.12);
  list.translate(f.x, 1.38, f.z - 0.075);
  flipchart.add(ms(list, m.flipList));
  flipchart.add(senkaKvadrat(m, f.x, f.z + 0.1, 0.9, 0.8));

  // ── маса за кафе-пауза до входа: бяла покривка, чаши, термоси ──
  const kafe = new THREE.Group();
  const k = o.kafe;
  const kx = (k.x0 + k.x1) / 2;
  const kz = (k.z0 + k.z1) / 2;
  const kw = k.x1 - k.x0;
  const kd = k.z1 - k.z0;
  kafe.add(ms(slei([kutiya(kw, 0.76, kd, kx, 0.38, kz), kutiya(kw + 0.04, 0.02, kd + 0.04, kx, 0.765, kz)]), m.pokrivka));
  const chashi: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 2; j++) {
      const x = k.x0 + 0.55 + i * 0.13;
      const zz = kz - 0.12 + j * 0.16;
      chashi.push(cilindar(0.035, 0.07, x, 0.81, zz, 10, 0.04), cilindar(0.06, 0.01, x, 0.78, zz, 12));
    }
  kafe.add(ms(slei(chashi), m.byalo));
  const termosi: THREE.BufferGeometry[] = [];
  for (const dx of [0.15, 0.33]) termosi.push(cilindar(0.075, 0.32, k.x0 + dx, 0.935, kz, 14), cilindar(0.03, 0.05, k.x0 + dx, 1.12, kz, 8));
  kafe.add(ms(slei(termosi), m.stomana));
  kafe.add(ms(kutiya(0.34, 0.03, 0.24, k.x1 - 0.3, 0.79, kz), m.cherno));
  kafe.add(senkaKvadrat(m, kx, kz, kw + 0.4, kd + 0.35));

  for (const g of [proektor, mikrofoni, flipchart, kafe]) {
    g.visible = false;
    koren.add(g);
  }
  return { proektor, mikrofoni, flipchart, kafe, proektorTelo: telo, lach, pz };
}

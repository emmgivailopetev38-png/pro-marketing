/* Екстрите: проектор (сноп към екрана), микрофон + 2 тонколони, флипчарт, кафе-пауза. */

import * as THREE from "three";
import { mesti, strug, traba } from "./forma";
import { cilindar, kutiya, slei } from "./geom";
import type { Materiali } from "./materiali";
import { oborudvane, VISOCHINA as H } from "./podredbi";
import { KASETA_H, podium } from "./razmeri";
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

const ms = (g: THREE.BufferGeometry, m: THREE.Material) => {
  const x = new THREE.Mesh(g, m);
  x.castShadow = true;
  x.receiveShadow = true;
  return x;
};

/** Покривка: права горе, с меки гънки по полата. */
function pokrivka(kx: number, kz: number, kw: number, kd: number) {
  const R = 0.03;
  const kontur: [number, number, number, number][] = [];
  const st = 0.035;
  const strana = (x0: number, z0: number, x1: number, z1: number, nx: number, nz: number) => {
    const L = Math.hypot(x1 - x0, z1 - z0);
    const n = Math.round(L / st);
    for (let i = 0; i < n; i++) kontur.push([x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n, nx, nz]);
  };
  const w = kw / 2 + R;
  const d = kd / 2 + R;
  strana(-w, d, w, d, 0, 1);
  strana(w, d, w, -d, 1, 0);
  strana(w, -d, -w, -d, 0, -1);
  strana(-w, -d, -w, d, -1, 0);
  const N = kontur.length;
  const red = 5;
  const p: number[] = [];
  const c: number[] = [];
  const uv: number[] = [];
  const ix: number[] = [];
  for (let j = 0; j <= red; j++) {
    const t = j / red;
    for (let i = 0; i <= N; i++) {
      const [x, z, nx, nz] = kontur[i % N];
      const v = Math.sin(i * 0.78) * 0.5 + Math.sin(i * 0.31 + 1) * 0.5;
      const a = v * 0.02 * t ** 0.7 + 0.012 * t;
      p.push(kx + x + nx * a, 0.762 - 0.752 * t, kz + z + nz * a);
      const k = 0.78 + 0.22 * (v * 0.5 + 0.5) * t + 0.22 * (1 - t);
      c.push(k, k, k);
      uv.push(i * st, t * 0.75);
      if (j < red && i < N) {
        const q = j * (N + 1) + i;
        ix.push(q, q + N + 1, q + 1, q + 1, q + N + 1, q + N + 2);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(c, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(ix);
  g.computeVertexNormals();
  const top = new THREE.PlaneGeometry(2 * w, 2 * d);
  top.rotateX(-Math.PI / 2);
  top.translate(kx, 0.763, kz);
  top.setAttribute("color", new THREE.Float32BufferAttribute(new Array(12).fill(1), 3));
  return slei([g, top]);
}

export function postroiEkstri(zala: ZalaKey, m: Materiali, koren: THREE.Group): EkstriGrupi {
  const o = oborudvane(zala);
  const { cx } = o;
  const e = o.ekran;
  const y0 = podium(zala)?.h ?? 0;

  // ── проекторът на тавана и снопът към екрана ──
  const proektor = new THREE.Group();
  const pz = o.golyama ? 5.2 : 3.6;
  const py = H - 0.42;
  const telo = new THREE.Group();
  proektor.add(telo);
  telo.add(ms(slei([kutiya(0.38, 0.1, 0.3, cx, py, pz), kutiya(0.34, 0.03, 0.26, cx, py + 0.06, pz), cilindar(0.055, 0.04, 0, 0, 0, 20).rotateX(Math.PI / 2).translate(cx + 0.09, py, pz - 0.165)]), m.byalo));
  telo.add(ms(slei([cilindar(0.017, 0.34 + KASETA_H, cx, py + 0.245 + KASETA_H / 2, pz, 10), kutiya(0.2, 0.012, 0.2, cx, py + 0.085, pz), kutiya(0.18, 0.02, 0.18, cx, H + KASETA_H - 0.01, pz)]), m.aluminii));
  const re: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 6; i++) re.push(kutiya(0.09, 0.004, 0.004, cx - 0.11, py - 0.03 + i * 0.011, pz - 0.151));
  telo.add(ms(slei(re), m.cherno));
  const leshta = new THREE.CircleGeometry(0.036, 20);
  leshta.rotateY(Math.PI);
  leshta.translate(cx + 0.09, py, pz - 0.187);
  telo.add(ms(leshta, m.led));

  const a = new THREE.Vector3(cx + 0.09, py, pz - 0.19);
  const x0 = cx - e.sh / 2;
  const x1 = cx + e.sh / 2;
  const z = 0.09;
  const c = [new THREE.Vector3(x0, e.dolu, z), new THREE.Vector3(x1, e.dolu, z), new THREE.Vector3(x1, e.dolu + e.h, z), new THREE.Vector3(x0, e.dolu + e.h, z)];
  const poz: number[] = [];
  const cv: number[] = [];
  for (let i = 0; i < 4; i++) {
    const p = c[i];
    const q = c[(i + 1) % 4];
    poz.push(a.x, a.y, a.z, p.x, p.y, p.z, q.x, q.y, q.z);
    cv.push(1, 1, 1, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1);
  }
  const lg = new THREE.BufferGeometry();
  lg.setAttribute("position", new THREE.Float32BufferAttribute(poz, 3));
  lg.setAttribute("color", new THREE.Float32BufferAttribute(cv, 3));
  const lach = new THREE.Mesh(lg, m.lach);
  lach.renderOrder = 6;
  lach.userData.bezAO = true;
  proektor.add(lach);

  // ── микрофон на трибуната + 2 тонколони на стойки ──
  const mikrofoni = new THREE.Group();
  const t = o.tribuna;
  const mx = t.x + 0.12;
  const vrat = traba([[mx, y0 + 1.1, t.z + 0.04], [mx, y0 + 1.26, t.z + 0.02], [mx, y0 + 1.4, t.z - 0.08], [mx, y0 + 1.42, t.z - 0.13]], 0.006, 12, 6, 0.5);
  const glava = new THREE.SphereGeometry(0.02, 12, 10);
  glava.scale(1, 1, 1.7);
  glava.translate(mx, y0 + 1.425, t.z - 0.155);
  mikrofoni.add(ms(slei([vrat, glava, cilindar(0.036, 0.02, mx, y0 + 1.115, t.z + 0.04, 16)]), m.cherno));
  for (const k of o.koloni) {
    const r = k.x < cx ? 0.35 : -0.35;
    const chasti: THREE.BufferGeometry[] = [kutiya(0.3, 0.52, 0.27, k.x, y0 + 1.62, k.z, r), cilindar(0.018, 1.32, k.x, y0 + 0.68, k.z, 12), cilindar(0.03, 0.1, k.x, y0 + 0.62, k.z, 12)];
    for (let i = 0; i < 3; i++) {
      const ug = (i / 3) * Math.PI * 2 + 0.4;
      const s = Math.sin(ug) * 0.36;
      const q = Math.cos(ug) * 0.36;
      chasti.push(traba([[k.x, y0 + 0.62, k.z], [k.x + q, y0 + 0.012, k.z + s]], 0.01, 2, 6), traba([[k.x, y0 + 0.2, k.z], [k.x + q * 0.68, y0 + 0.2, k.z + s * 0.68]], 0.006, 2, 5));
    }
    mikrofoni.add(ms(slei(chasti), m.cherno));
    // решетката, говорителят и рупорът
    const dx = Math.sin(r);
    const dz = Math.cos(r);
    const lice = (g: THREE.BufferGeometry, y: number, izv: number) => mesti(g, k.x + dx * izv, y0 + y, k.z + dz * izv, r);
    mikrofoni.add(ms(slei([lice(new THREE.TorusGeometry(0.105, 0.008, 8, 28), 1.52, 0.137), lice(new THREE.CircleGeometry(0.04, 20), 1.52, 0.139), lice(new THREE.TorusGeometry(0.05, 0.006, 8, 22), 1.77, 0.137)]), m.stolMet));
    mikrofoni.add(senkaKvadrat(m, k.x, k.z, 0.85, 0.85, y0 + 0.004));
  }

  // ── флипчарт до екрана ──
  const flipchart = new THREE.Group();
  const f = o.flipchart;
  const kr: THREE.BufferGeometry[] = [];
  for (const s of [-1, 1]) kr.push(traba([[f.x + s * 0.36, y0, f.z + 0.2], [f.x + s * 0.2, y0 + 1.95, f.z - 0.02]], 0.011, 2, 8));
  kr.push(traba([[f.x, y0, f.z - 0.32], [f.x, y0 + 1.9, f.z - 0.05]], 0.011, 2, 8));
  kr.push(kutiya(0.72, 0.028, 0.05, f.x, y0 + 0.93, f.z + 0.125), kutiya(0.72, 0.05, 0.03, f.x, y0 + 1.96, f.z + 0.0));
  flipchart.add(ms(slei(kr), m.aluminii));
  const daska = new THREE.BoxGeometry(0.7, 1.02, 0.014);
  daska.rotateX(-0.1);
  daska.translate(f.x, y0 + 1.45, f.z + 0.06);
  flipchart.add(ms(daska, m.byalo));
  const list = new THREE.PlaneGeometry(0.66, 0.95);
  list.rotateX(-0.1);
  list.translate(f.x, y0 + 1.45, f.z + 0.071);
  flipchart.add(ms(list, m.flipList));
  flipchart.add(ms(slei([0, 1, 2].map((i) => cilindar(0.008, 0.12, 0, 0, 0, 8).rotateZ(Math.PI / 2).translate(f.x - 0.2 + i * 0.16, y0 + 0.953, f.z + 0.13))), m.sinyo));
  flipchart.add(senkaKvadrat(m, f.x, f.z, 1.0, 0.85, y0 + 0.004));

  // ── маса за кафе-пауза до входа: покривка с гънки, чаши, термоси, сладки ──
  const kafe = new THREE.Group();
  const k = o.kafe;
  const kx = (k.x0 + k.x1) / 2;
  const kz = (k.z0 + k.z1) / 2;
  const kw = k.x1 - k.x0 - 0.1;
  const kd = k.z1 - k.z0 - 0.1;
  const Y = 0.764;
  kafe.add(ms(pokrivka(kx, kz, kw, kd), m.pokrivka));
  const porcelan: THREE.BufferGeometry[] = [];
  const pyllno: THREE.BufferGeometry[] = [];
  const krag: [number, number][] = [[0, 0], [0.024, 0], [0.027, 0.006], [0.04, 0.05], [0.0425, 0.064], [0.039, 0.064], [0.034, 0.05], [0.02, 0.012]];
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 2; j++) {
      const x = k.x0 + 0.6 + i * 0.145;
      const zz = kz - 0.1 + j * 0.18;
      porcelan.push(strug(krag, 16).translate(x, Y + 0.008, zz), strug([[0, 0.002], [0.045, 0.002], [0.074, 0.013], [0.074, 0.016], [0.044, 0.007], [0, 0.006]], 18).translate(x, Y, zz), mesti(new THREE.TorusGeometry(0.016, 0.0038, 6, 12), x + 0.047, Y + 0.044, zz));
      const kf = new THREE.CircleGeometry(0.0365, 14);
      kf.rotateX(-Math.PI / 2);
      pyllno.push(kf.translate(x, Y + 0.062, zz));
    }
  // чиния на две нива
  const sx = k.x1 - 0.32;
  for (const [y, r] of [[0.03, 0.15], [0.2, 0.105]]) porcelan.push(strug([[0, 0], [r * 0.7, 0], [r, 0.016], [r, 0.02], [r * 0.68, 0.005], [0, 0.005]], 26).translate(sx, Y + y, kz));
  porcelan.push(cilindar(0.045, 0.03, sx, Y + 0.015, kz, 18));
  kafe.add(ms(slei(porcelan), m.byalo), ms(slei(pyllno), m.kafe));
  const sl: THREE.BufferGeometry[] = [];
  for (const [y, r, n] of [[0.05, 0.095, 9], [0.22, 0.06, 6]])
    for (let i = 0; i < n; i++) {
      const g = new THREE.SphereGeometry(0.027, 9, 7);
      g.scale(1.25, 0.7, 0.85);
      sl.push(mesti(g, sx + Math.cos((i / n) * 6.283) * r, Y + y, kz + Math.sin((i / n) * 6.283) * r, i * 1.3));
    }
  kafe.add(ms(slei(sl), m.sladki));
  const termosi: THREE.BufferGeometry[] = [cilindar(0.006, 0.2, sx, Y + 0.12, kz, 8)];
  for (const dx of [0.17, 0.38]) {
    const x = k.x0 + dx;
    termosi.push(strug([[0, 0], [0.082, 0], [0.085, 0.01], [0.085, 0.24], [0.07, 0.285], [0.045, 0.3], [0.045, 0.335], [0.03, 0.35], [0, 0.352]], 26).translate(x, Y, kz));
    termosi.push(traba([[x - 0.08, Y + 0.24, kz], [x - 0.125, Y + 0.22, kz], [x - 0.125, Y + 0.1, kz], [x - 0.08, Y + 0.08, kz]], 0.008, 12, 6, 0.3), traba([[x + 0.075, Y + 0.25, kz], [x + 0.115, Y + 0.28, kz]], 0.012, 2, 8));
  }
  kafe.add(ms(slei(termosi), m.stomana));
  kafe.add(senkaKvadrat(m, kx, kz, kw + 0.5, kd + 0.5));

  for (const g of [proektor, mikrofoni, flipchart, kafe]) {
    g.visible = false;
    koren.add(g);
  }
  return { proektor, mikrofoni, flipchart, kafe, proektorTelo: telo, lach, pz };
}

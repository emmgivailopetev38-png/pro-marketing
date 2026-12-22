/* Таванът: гипсов борд с касети, скрита светлина по ръба им, линейни тела (или кръгли
   плафони в малката зала), лунички с пръстен, вентилационни процепи. */

import * as THREE from "three";
import { strug } from "./forma";
import { kutiya, slei } from "./geom";
import type { Materiali } from "./materiali";
import { oborudvane, VISOCHINA as H } from "./podredbi";
import { KASETA_H, kaseti, lunichki } from "./razmeri";
import { izpechi, sasSvetlina, uvSvetlina, type Pravo, type Svyat } from "./svetlina";
import type { ZalaKey } from "./tipove";

/** Четириъгълник, който гледа надолу. */
function nadolu(x0: number, x1: number, z0: number, z1: number, y: number) {
  const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0);
  g.rotateX(Math.PI / 2);
  g.translate((x0 + x1) / 2, y, (z0 + z1) / 2);
  return g;
}

/** Вътрешността на касетата с нарисувана скрита светлина (вертексен цвят). */
function kasetaSvetlina(x: number, z: number, w: number, d: number) {
  const top = H + KASETA_H;
  const n = 12;
  const g = new THREE.PlaneGeometry(w, d, n, n);
  g.rotateX(Math.PI / 2);
  g.translate(x, top, z);
  const p = g.attributes.position;
  const c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const a = Math.min(w / 2 - Math.abs(p.getX(i) - x), d / 2 - Math.abs(p.getZ(i) - z));
    const k = 0.66 + 0.95 * Math.exp(-a / 0.2) + 0.12 * Math.exp(-a / 0.7);
    c.set([k, k * 0.915, k * 0.79], i * 3);
  }
  g.setAttribute("color", new THREE.BufferAttribute(c, 3));
  const strani: THREE.BufferGeometry[] = [g];
  for (const [sx, sz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const L = sx ? d : w;
    const q = new THREE.PlaneGeometry(L, KASETA_H, 1, 4);
    // нормалата гледа към средата на касетата
    q.rotateY(sx ? (sx > 0 ? -Math.PI / 2 : Math.PI / 2) : sz > 0 ? Math.PI : 0);
    q.translate(x + (sx * w) / 2, H + KASETA_H / 2, z + (sz * d) / 2);
    const pp = q.attributes.position;
    const cc = new Float32Array(pp.count * 3);
    for (let i = 0; i < pp.count; i++) {
      const t = (pp.getY(i) - H) / KASETA_H;
      const k = 0.55 + 1.05 * t;
      cc.set([k, k * 0.915, k * 0.79], i * 3);
    }
    q.setAttribute("color", new THREE.BufferAttribute(cc, 3));
    strani.push(q);
  }
  return strani;
}

/** Светещите тела не хвърлят тъмнина върху осветеното от тях. */
const bezAO = (x: THREE.Mesh) => {
  x.userData.bezAO = true;
  return x;
};

export function postroiTavan(zala: ZalaKey, m: Materiali, sv: Svyat) {
  const { d, sh, golyama } = oborudvane(zala);
  const g = new THREE.Group();
  const ks = kaseti(zala);
  const pravo: Pravo = { o: [0, H, 0], u: [sh, 0, 0], v: [0, 0, d], n: [0, -1, 0] };
  const lm = izpechi(pravo, sv, 0.12);
  const gips = sasSvetlina(m.tavan, lm);

  // бордът и гредите: всичко между касетите
  const zv = [...new Set(ks.map((k) => k.z))].sort((a, b) => a - b);
  const xv = [...new Set(ks.map((k) => k.x))].sort((a, b) => a - b);
  const kw = ks[0].w;
  const kd = ks[0].d;
  const plosk: THREE.BufferGeometry[] = [];
  let z = 0;
  for (const zz of zv) {
    plosk.push(nadolu(0, sh, z, zz - kd / 2, H));
    let x = 0;
    for (const xx of xv) {
      plosk.push(nadolu(x, xx - kw / 2, zz - kd / 2, zz + kd / 2, H));
      x = xx + kw / 2;
    }
    plosk.push(nadolu(x, sh, zz - kd / 2, zz + kd / 2, H));
    z = zz + kd / 2;
  }
  plosk.push(nadolu(0, sh, z, d, H));
  g.add(new THREE.Mesh(uvSvetlina(slei(plosk), pravo), gips));

  // касетите: устна по ръба (зад нея е лентата) и светещото дъно
  const ustni: THREE.BufferGeometry[] = [];
  const dana: THREE.BufferGeometry[] = [];
  const U = 0.075;
  for (const k of ks) {
    for (const s of [-1, 1]) {
      ustni.push(kutiya(k.w + 0.04, 0.05, U, k.x, H - 0.012, k.z + s * (k.d / 2 - U / 2 + 0.02)));
      ustni.push(kutiya(U, 0.05, k.d - 2 * U + 0.04, k.x + s * (k.w / 2 - U / 2 + 0.02), H - 0.012, k.z));
    }
    dana.push(...kasetaSvetlina(k.x, k.z, k.w, k.d));
  }
  g.add(new THREE.Mesh(uvSvetlina(slei(ustni), pravo), gips));
  const dg = slei(dana);
  g.add(new THREE.Mesh(dg, m.kasetaSvetlina));

  // осветителните тела
  const telo: THREE.BufferGeometry[] = [];
  const svet: THREE.BufferGeometry[] = [];
  for (const k of ks) {
    if (golyama) {
      const L = k.w * 0.74;
      const y = H + 0.09;
      telo.push(kutiya(L, 0.05, 0.075, k.x, y + 0.026, k.z));
      for (const s of [-1, 1]) telo.push(kutiya(0.004, KASETA_H - 0.14, 0.004, k.x + s * L * 0.36, (y + 0.05 + H + KASETA_H) / 2, k.z));
      svet.push(kutiya(L - 0.01, 0.012, 0.058, k.x, y - 0.002, k.z));
    } else {
      const y = H + KASETA_H;
      telo.push(strug([[0.215, -0.078], [0.235, -0.07], [0.235, 0]], 28).translate(k.x, y, k.z));
      svet.push(strug([[0, -0.088], [0.19, -0.084], [0.215, -0.074]], 28).translate(k.x, y, k.z));
    }
  }
  g.add(bezAO(new THREE.Mesh(slei(telo), m.aluminii)), bezAO(new THREE.Mesh(slei(svet), m.led)));

  const prasten: THREE.BufferGeometry[] = [];
  const oko: THREE.BufferGeometry[] = [];
  for (const l of lunichki(zala)) {
    prasten.push(strug([[0.044, -0.001], [0.05, -0.01], [0.062, -0.01], [0.066, 0]], 16).translate(l.x, H, l.z));
    const c = new THREE.CircleGeometry(0.046, 14);
    c.rotateX(Math.PI / 2);
    c.translate(l.x, H - 0.002, l.z);
    oko.push(c);
  }
  g.add(bezAO(new THREE.Mesh(slei(prasten), m.aluminii)), bezAO(new THREE.Mesh(slei(oko), m.led)));

  // процепите на вентилацията в гредите и датчиците
  const procep: THREE.BufferGeometry[] = [];
  const datchik: THREE.BufferGeometry[] = [];
  for (let i = 0; i + 1 < zv.length; i += 1) {
    const zz = (zv[i] + zv[i + 1]) / 2;
    if (i % 2 === 0) for (const xx of xv) for (const s of [-1, 1]) procep.push(kutiya(1.1, 0.004, 0.018, xx, H - 0.001, zz + s * 0.022));
    else datchik.push(strug([[0, -0.04], [0.03, -0.038], [0.05, -0.02], [0.05, 0]], 14).translate(sh / 2, H, zz));
  }
  g.add(new THREE.Mesh(slei(procep), m.cherno));
  if (datchik.length) g.add(new THREE.Mesh(slei(datchik), m.byalo));
  return g;
}

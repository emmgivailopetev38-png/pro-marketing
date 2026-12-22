/* Примерният град като архитектурен макет: квартали с фасади, река с кейове, мостове и паркове.
   Градът е измислен, трите обекта са на местата си от danni. */

import * as THREE from "three";
import { OBEKTI } from "../danni";
import { mesti, oblo, uvMetri, type Kup } from "./formi";
import { rng } from "./karti";

export const R = 5.25; // радиус на плочата
export const TLO = 0.09; // колко е вкопана реката

const [O1, O2, O3] = OBEKTI;
/** Улиците минават през обектите, за да върви доставката по тях. */
const PO_X = [-4.35, -3.3, O1.x, -1, 0.3, O2.x, O3.x, 3.45, 4.4];
const PO_Z = [-4.3, -3.35, -2.6, O2.z, -1, O1.z, 1.4, O3.z, 3.1, 4.1];
/** От цеха през пазара до магазина. */
export const MARSHRUT: [number, number][] = [[O3.x, O3.z], [O3.x, O2.z], [O2.x, O2.z], [-1, O2.z], [-1, O1.z], [O1.x, O1.z]];

const osReka = new THREE.CatmullRomCurve3([[-6, 0.62], [-5.2, 0.4], [-2, -0.1], [1, -0.3], [3.2, 0.25], [5.2, 1.2], [6.2, 1.8]].map(([x, z]) => new THREE.Vector3(x, 0, z)), false, "centripetal").getSpacedPoints(120);
export const POL = 0.24; // половин ширина на реката
export const rekaZ = (x: number) => {
  for (let i = 1; i < osReka.length; i++) {
    const a = osReka[i - 1];
    const b = osReka[i];
    if (b.x >= x) return a.z + ((b.z - a.z) * (x - a.x)) / (b.x - a.x);
  }
  return osReka[osReka.length - 1].z;
};
/** Брегът: реката е по-широка по отвес там, където тече косо. */
const brqg = (x: number, s: 1 | -1) => rekaZ(x) + s * POL * Math.hypot(1, (rekaZ(x + 0.05) - rekaZ(x - 0.05)) / 0.1);

/** Двете половини на сушата: кръг, срязан по бреговете. */
export function susha() {
  return ([-1, 1] as const).map((s) => {
    const t: THREE.Vector2[] = [];
    // краищата: където брегът среща кръга
    let a = -R;
    while (Math.hypot(a, brqg(a, s)) > R) a += 0.01;
    let b = R;
    while (Math.hypot(b, brqg(b, s)) > R) b -= 0.01;
    for (let i = 0; i <= 90; i++) {
      const x = a + ((b - a) * i) / 90;
      t.push(new THREE.Vector2(x, -brqg(x, s)));
    }
    const u0 = Math.atan2(-brqg(b, s), b);
    let u1 = Math.atan2(-brqg(a, s), a);
    if (s < 0) while (u1 < u0) u1 += Math.PI * 2;
    else while (u1 > u0) u1 -= Math.PI * 2;
    for (let i = 1; i < 90; i++) {
      const u = u0 + ((u1 - u0) * i) / 90;
      t.push(new THREE.Vector2(Math.cos(u) * R, Math.sin(u) * R));
    }
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(t), { depth: TLO, bevelEnabled: false });
    g.rotateX(-Math.PI / 2);
    g.translate(0, -TLO, 0);
    return uvMetri(g);
  });
}

/** Стените на сграда: прозорците вървят по обиколката, етажите започват от земята. */
function steni(w: number, h: number, d: number, x: number, y: number, z: number) {
  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  const g4: [number, number][] = [[-w / 2, d / 2], [w / 2, d / 2], [w / 2, -d / 2], [-w / 2, -d / 2]];
  for (let i = 0; i < 4; i++) {
    const a = g4[i];
    const b = g4[(i + 1) % 4];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    // цял брой прозорци на всяка стена
    const pr = Math.max(1, Math.round(l / 0.06)) * 0.06;
    const n = [(b[1] - a[1]) / -l, 0, (b[0] - a[0]) / l];
    n[0] = i === 1 ? 1 : i === 3 ? -1 : 0;
    n[2] = i === 0 ? 1 : i === 2 ? -1 : 0;
    for (const [p, v, q] of [[a, 0, 0], [b, 0, pr], [b, h, pr], [a, 0, 0], [b, h, pr], [a, h, 0]] as [[number, number], number, number][]) {
      pos.push(x + p[0], y + v, z + p[1]);
      nor.push(...n);
      uv.push(q, v);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

function dvuskaten(w: number, d: number, h: number, x: number, y: number, z: number) {
  const po = w > d;
  const [l, s] = po ? [w, d] : [d, w];
  const f = new THREE.Shape();
  f.moveTo(-s / 2 - 0.014, 0).lineTo(s / 2 + 0.014, 0).lineTo(0, h).closePath();
  const g = new THREE.ExtrudeGeometry(f, { depth: l + 0.02, bevelEnabled: false });
  g.translate(0, 0, -l / 2 - 0.01);
  return mesti(uvMetri(g), x, y, z, 0, po ? Math.PI / 2 : 0);
}

export type Darvo = [number, number, number, number]; // x, y, z, размер

/** Пълни кварталите; връща дърветата. zaeto = кръгове, в които не се строи. */
export function kvartali(k: Kup, zaeto: [number, number, number][]) {
  const r = rng(23);
  const darveta: Darvo[] = [];
  const Y = 0.022;
  const svobodno = (x: number, z: number, m: number) =>
    Math.hypot(x, z) < R - 0.16 - m && Math.abs(z - rekaZ(x)) > POL + 0.17 + m && zaeto.every(([a, b, q]) => Math.hypot(x - a, z - b) > q + m);
  const redX = [-R, ...PO_X, R];
  const redZ = [-R, ...PO_Z, R];
  for (let i = 1; i < redX.length; i++)
    for (let j = 1; j < redZ.length; j++) {
      const x0 = redX[i - 1] + 0.1;
      const x1 = redX[i] - 0.1;
      const z0 = redZ[j - 1] + 0.1;
      const z1 = redZ[j] - 0.1;
      const cx = (x0 + x1) / 2;
      const cz = (z0 + z1) / 2;
      if (x1 - x0 < 0.2 || z1 - z0 < 0.2) continue;
      const park = (i * 7 + j * 5) % 9 === 0;
      const nx = Math.max(2, Math.round((x1 - x0) / 0.4));
      const nz = Math.max(2, Math.round((z1 - z0) / 0.38));
      const sx = (x1 - x0) / nx;
      const sz = (z1 - z0) / nz;
      const tsentar = Math.max(0, 1 - Math.hypot(cx - 0.2, cz + 1.2) / 5);
      for (let a = 0; a < nx; a++)
        for (let b = 0; b < nz; b++) {
          const x = x0 + (a + 0.5) * sx;
          const z = z0 + (b + 0.5) * sz;
          if (!svobodno(x, z, 0.12)) continue;
          k.dobavi(park ? "zeleno" : "svetlo", park ? treva(sx + 0.002, sz + 0.002, x, Y / 2, z) : mesti(uvMetri(new THREE.BoxGeometry(sx + 0.002, Y, sz + 0.002)), x, Y / 2, z));
          const vatre = a > 0 && a < nx - 1 && b > 0 && b < nz - 1;
          if (park || vatre) {
            const n = park ? 3 : 1;
            for (let q = 0; q < n; q++) darveta.push([x + (r() - 0.5) * sx * 0.8, Y, z + (r() - 0.5) * sz * 0.8, 0.8 + r() * 0.6]);
            continue;
          }
          if (r() < 0.07) continue;
          // между пазара и реката е ниско, за да се вижда маршрутът
          const nisko = x > -1.1 && x < O3.x + 0.1 && z > O2.z && z < rekaZ(x);
          const et = nisko ? 1 + Math.floor(r() * 2) : 1 + Math.floor(r() * 3 + tsentar * tsentar * 13 * (0.25 + r() * 0.75));
          const h = et * 0.06 + 0.012;
          const w = sx * (0.9 + r() * 0.1) - 0.012;
          const d = sz * (0.9 + r() * 0.1) - 0.012;
          k.dobavi("fasada", steni(w, h, d, x, Y, z));
          if (et < 4 && r() < 0.62) k.dobavi(r() < 0.25 ? "daska" : "svetlo", dvuskaten(w, d, 0.05 + r() * 0.03, x, Y + h, z));
          else {
            // плосък покрив: корниз, борд и капандура
            k.dobavi("svetlo", mesti(uvMetri(new THREE.BoxGeometry(w + 0.012, 0.012, d + 0.012)), x, Y + h, z));
            k.dobavi("svetlo", mesti(uvMetri(new THREE.BoxGeometry(w * 0.4, 0.035, d * 0.35)), x + (r() - 0.5) * w * 0.3, Y + h + 0.02, z));
          }
        }
    }
  // дървета по кейовете
  for (let x = -4.7; x < 4.7; x += 0.27)
    for (const s of [-1, 1] as const) {
      const z = brqg(x, s) + s * 0.07;
      if (Math.hypot(x, z) < R - 0.15 && [-1, O3.x, ...PO_X].every((q) => Math.abs(q - x) > 0.13)) darveta.push([x + (r() - 0.5) * 0.06, 0, z, 0.62 + r() * 0.3]);
    }
  // паркирани коли край тротоарите
  const obK = new THREE.BoxGeometry(0.03, 0.016, 0.06);
  for (let i = 0; i < 150; i++) {
    const po = r() < 0.5;
    const ul = (po ? PO_X : PO_Z)[Math.floor(r() * (po ? PO_X : PO_Z).length)];
    const l = (r() - 0.5) * 2 * R;
    const x = po ? ul + (r() < 0.5 ? 0.072 : -0.072) : l;
    const z = po ? l : ul + (r() < 0.5 ? 0.072 : -0.072);
    if (Math.hypot(x, z) > R - 0.2 || Math.abs(z - rekaZ(x)) < POL + 0.2 || !(po ? PO_Z : PO_X).every((q) => Math.abs(q - l) > 0.2)) continue;
    const c = r();
    const g = [obK.clone(), new THREE.BoxGeometry(0.026, 0.012, 0.032).translate(0, 0.013, -0.004)];
    for (const q of g) k.dobavi(c < 0.55 ? "platnishte" : c < 0.8 ? "daska" : "bordo", mesti(uvMetri(q), x, 0.013, z, 0, po ? 0 : Math.PI / 2));
  }
  obK.dispose();
  return darveta;
}

function treva(w: number, d: number, x: number, y: number, z: number) {
  const g = new THREE.BoxGeometry(w, 0.022, d);
  const c = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < c.length; i += 3) c.set([0.3, 0.33, 0.14], i);
  g.setAttribute("color", new THREE.BufferAttribute(c, 3));
  return mesti(g, x, y, z);
}

/** Мост по улицата x: леко извит плот, парапети и две опори. */
export function most(k: Kup, x: number) {
  const z = rekaZ(x);
  const d = POL * 2 + 0.24;
  k.dobavi("platnishte", mesti(oblo(0.2, 0.026, d, 0.006), x, 0.008, z));
  for (const s of [-1, 1]) {
    k.dobavi("daska", mesti(oblo(0.012, 0.034, d, 0.003), x + s * 0.094, 0.036, z));
    k.dobavi("platnishte", mesti(new THREE.BoxGeometry(0.16, TLO, 0.035), x, -TLO / 2, z + s * 0.1));
  }
}
export const MOSTOVE = [...PO_X.filter((x) => Math.abs(x) < 4)];

/* Дребното по масите: бутилка, чаша, папка, химикал, порцелан, цветя, сладки. */

import * as THREE from "three";
import { rng } from "../teksturi";
import { razbij } from "./karti";
import { cil, kut, mesti, slei, strug, traba, type Kach } from "./forma";

type G = THREE.BufferGeometry;

/** Един цвят за цялата геометрия (за материалите с цвят по върхове). */
function oboyadi(g: G, h: string, k = 1) {
  const [r, gr, b] = razbij(h).map((x) => Math.min(1, (x * k) / 255));
  const c = new THREE.Color(r, gr, b).convertSRGBToLinear();
  const n = g.attributes.position.count;
  const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  g.setAttribute("color", new THREE.BufferAttribute(a, 3));
  return g;
}

/** Завърта групата части около собствения ѝ център (x, z). */
function okolo(ch: G[], x: number, z: number, ry: number) {
  const t = new THREE.Matrix4().makeTranslation(x, 0, z).multiply(new THREE.Matrix4().makeRotationY(ry)).multiply(new THREE.Matrix4().makeTranslation(-x, 0, -z));
  for (const g of ch) g.applyMatrix4(t);
}

/** Нещата пред един участник: центърът е (0, 0,75, 0), човекът гледа към −z. */
export function naMqsto(golyama: boolean, k: Kach) {
  const s = k.fino ? 16 : 9;
  const y = 0.7505;
  const butilka = slei([
    strug([[0, 0], [0.028, 0.001], [0.031, 0.008], [0.031, 0.05], [0.0285, 0.062], [0.031, 0.074], [0.031, 0.13], [0.026, 0.152], [0.0145, 0.176], [0.0135, 0.196]], 0.215, y, -0.02, s),
    strug([[0, 0.004], [0.0275, 0.006], [0.0285, 0.13], [0.022, 0.15], [0, 0.15]], 0.215, y, -0.02, Math.max(7, s - 6)),
  ]);
  const kapachka = slei([cil(0.0155, 0.017, 0.215, y + 0.202, -0.02, s)]);
  const etiket = slei([new THREE.CylinderGeometry(0.0316, 0.0316, 0.042, s, 1, true).translate(0.215, y + 0.102, -0.02)]);
  const chasha = slei([strug([[0, 0.006], [0.026, 0.006], [0.0325, 0.098], [0.034, 0.098], [0.028, 0], [0, 0]], 0.215, y, 0.075, s)]);
  const papka: G = new THREE.BoxGeometry(0.215, golyama ? 0.006 : 0.0014, 0.303);
  papka.translate(-0.01, y + (golyama ? 0.003 : 0.0008), 0);
  const him = slei([new THREE.CylinderGeometry(0.0042, 0.0042, 0.128, 8), new THREE.CylinderGeometry(0.0042, 0.001, 0.014, 8).translate(0, -0.071, 0), kut(0.002, 0.036, 0.003, 0, 0.044, 0.0052)]);
  him.rotateX(Math.PI / 2);
  him.rotateY(0.35);
  him.translate(0.062, y + (golyama ? 0.0105 : 0.006), 0.02);
  return { butilka, kapachka, etiket, chasha, papka, himikal: him };
}

/** Чаша за кафе с чинийка, дръжка и лъжичка. */
export function kafeChasha(x: number, y: number, z: number, ry: number, k: Kach, palna = false) {
  const s = k.fino ? 20 : 12;
  const porc: G[] = [
    strug([[0, 0.002], [0.03, 0.002], [0.04, 0.005], [0.071, 0.013], [0.072, 0.0155], [0.04, 0.009], [0, 0.007]], x, y, z, s),
    strug([[0, 0.009], [0.021, 0.009], [0.024, 0.013], [0.037, 0.036], [0.0405, 0.062], [0.0385, 0.062], [0.034, 0.036], [0, 0.016]], x, y, z, s),
    mesti(traba([[0.036, 0.05, 0], [0.062, 0.052, 0], [0.058, 0.026, 0], [0.032, 0.024, 0]], 0.0034, 6, 0.012), x, y, z),
  ];
  const lz: G[] = [mesti(traba([[-0.05, 0.0165, 0.04], [0.045, 0.0165, 0.052]], 0.0018, 5, 0), x, y, z), mesti(new THREE.SphereGeometry(0.0105, 8, 6).scale(1.4, 0.25, 0.9), x + 0.052, y + 0.0165, z + 0.053)];
  okolo([...porc, ...lz], x, z, ry);
  const kf: G[] = palna ? [mesti(new THREE.CircleGeometry(0.0375, 18).rotateX(-Math.PI / 2), x, y + 0.053, z)] : [];
  return { porc, lz, kf };
}

export function chiniya(r: number, x: number, y: number, z: number, k: Kach): G {
  return strug([[0, 0.003], [r * 0.6, 0.003], [r * 0.68, 0.005], [r, 0.017], [r, 0.0195], [r * 0.68, 0.009], [0, 0.0075]], x, y, z, k.fino ? 32 : 18);
}

/** Чаша на столче. */
export function vinena(x: number, y: number, z: number, m: number, k: Kach): G {
  const t: [number, number][] = [[0, 0.001], [0.033, 0.001], [0.034, 0.003], [0.006, 0.008], [0.0038, 0.03], [0.0038, 0.085], [0.012, 0.094], [0.031, 0.118], [0.0375, 0.15], [0.031, 0.2], [0.03, 0.2], [0.0365, 0.15], [0.03, 0.12], [0, 0.098]];
  return strug(t.map(([a, b]) => [a * m, b * m]), x, y, z, k.fino ? 22 : 12);
}

function listence(dl: number, sh: number, cv: string, kk: number) {
  const g = new THREE.PlaneGeometry(sh, dl, 2, 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const v = p.getY(i) / dl + 0.5;
    p.setXYZ(i, p.getX(i) * (v < 0.1 ? 0.35 : v > 0.9 ? 0.5 : 1), v * dl, Math.sin(v * 2.2) * dl * 0.22);
  }
  g.computeVertexNormals();
  return oboyadi(g, cv, kk);
}

/** Нисък букет: цветове с листенца и зеленина. */
export function buket(x: number, y: number, z: number, r: number, broi: number, seed: number, cvetove = ["#c9636b", "#e8d9c4", "#d98f52", "#96364a", "#dcae4d", "#c995aa"]) {
  const rn = rng(seed);
  const ch: G[] = [];
  const nagore = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < broi; i++) {
    const a = i * 2.4;
    const q = Math.sqrt((i + 0.5) / broi);
    const os = new THREE.Vector3(Math.cos(a) * q, 0.95 * Math.sqrt(1 - q * q * 0.8), Math.sin(a) * q).normalize();
    const R = r * (0.86 + rn() * 0.22);
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x + os.x * R, y + os.y * R * 0.8, z + os.z * R), new THREE.Quaternion().setFromUnitVectors(nagore, os), new THREE.Vector3(1, 1, 1));
    const zel = rn() < 0.2;
    const cv = zel ? "#5d7a45" : cvetove[Math.floor(rn() * cvetove.length)];
    const gl = r * (0.22 + rn() * 0.12);
    for (let w = 0; w < (zel ? 1 : 3); w++) {
      const n = zel ? 5 : 8 - w * 2;
      for (let j = 0; j < n; j++) {
        const l = listence(gl * (1 - w * 0.25) * (zel ? 1.6 : 1), gl * 0.62, cv, 0.82 + w * 0.14 + rn() * 0.12);
        l.rotateX(1.25 - w * 0.42);
        l.rotateY((j / n) * 6.283 + w * 0.5);
        ch.push(l.applyMatrix4(m));
      }
    }
    if (!zel) ch.push(oboyadi(new THREE.IcosahedronGeometry(gl * 0.2, 0), "#b9892f").applyMatrix4(m));
  }
  return slei(ch);
}

/** Кроасан: дъга с пръстени, по-дебела в средата. */
export function kroasan(x: number, y: number, z: number, ry: number, m: number) {
  const L = Math.PI * 1.15;
  const g = new THREE.TorusGeometry(0.036, 0.017, 7, 18, L);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const px = p.getX(i);
    const py = p.getY(i);
    const a = Math.atan2(py, px);
    const t = Math.min(1, Math.max(0, (a < -1.2 ? a + 6.283 : a) / L));
    const s = (0.35 + 0.75 * Math.sin(t * Math.PI)) * (1 + 0.12 * Math.sin(t * 44));
    const cx = Math.cos(a) * 0.036;
    const cy = Math.sin(a) * 0.036;
    p.setXYZ(i, (cx + (px - cx) * s) * m, (cy + (py - cy) * s) * m, p.getZ(i) * s * m);
  }
  g.computeVertexNormals();
  g.rotateX(-Math.PI / 2);
  mesti(oboyadi(g, "#b87838", 0.9 + Math.abs(Math.sin(x * 91 + z * 37)) * 0.2), x, y + 0.015 * m, z);
  okolo([g], x, z, ry);
  return g as G;
}

export function biskvita(x: number, y: number, z: number, i: number) {
  return oboyadi(strug([[0, 0], [0.022, 0], [0.025, 0.004], [0.022, 0.009], [0, 0.011]], x, y, z, 12), i % 3 === 0 ? "#6d4326" : "#c79250", 0.9 + ((i * 37) % 20) / 100);
}

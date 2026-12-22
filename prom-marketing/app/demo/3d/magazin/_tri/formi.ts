/* Формите: обвивка по крива с истински край, рязан резен, парче с кора, тава, връзка. */

import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Klyuch, Materiali } from "./materiali";

export type V3 = [number, number, number];

/** Събира частите по материал, за да е всеки продукт няколко рисувания, а не стотици. */
export class Kup {
  private k = new Map<Klyuch, THREE.BufferGeometry[]>();
  dobavi(m: Klyuch, ...g: THREE.BufferGeometry[]) {
    const l = this.k.get(m) ?? [];
    for (const x of g) {
      const y = x.index ? x.toNonIndexed() : x;
      if (y !== x) x.dispose();
      for (const a of Object.keys(y.attributes)) if (!["position", "normal", "uv", "color"].includes(a) || (a === "color" && m !== "zeleno")) y.deleteAttribute(a);
      l.push(y);
    }
    this.k.set(m, l);
  }
  grupa(m: Materiali, bezSyanka: Klyuch[] = []) {
    const g = new THREE.Group();
    for (const [key, l] of this.k) {
      const geo = mergeGeometries(l);
      l.forEach((x) => x.dispose());
      const mesh = new THREE.Mesh(geo, m.vzemi(key));
      mesh.castShadow = !bezSyanka.includes(key);
      mesh.receiveShadow = true;
      g.add(mesh);
    }
    return g;
  }
}

export function mesti<G extends THREE.BufferGeometry>(g: G, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0): G {
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, "YXZ")), new THREE.Vector3(1, 1, 1)));
  return g;
}

/** UV в единици от сцената според посоката на стената; along = накъде върви шарката. */
export function uvMetri(g: THREE.BufferGeometry, along: "x" | "z" = "x") {
  const p = g.attributes.position;
  const n = g.attributes.normal;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i));
    const ay = Math.abs(n.getY(i));
    const az = Math.abs(n.getZ(i));
    let a: number;
    let b: number;
    if (ay >= ax && ay >= az) [a, b] = [p.getZ(i), p.getX(i)];
    else if (az >= ax) [a, b] = [p.getY(i), p.getX(i)];
    else [a, b] = [p.getY(i), p.getZ(i)];
    if (along === "z" && ay >= ax && ay >= az) [a, b] = [b, a];
    uv[i * 2] = a;
    uv[i * 2 + 1] = b;
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return g;
}

export const oblo = (w: number, h: number, d: number, r: number, along: "x" | "z" = "x", seg = 2) => uvMetri(new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), along);

const vulna = (a: number, b: number, s: number) => Math.sin(a * 2.1 + s) * 0.5 + Math.sin(b * 3 + a * 1.3 + s * 2.7) * 0.3 + Math.sin(b * 5 - a * 3.1 + s * 1.9) * 0.2;

type Cherva = { seg?: number; str?: number; ploska?: number; nerav?: number; seme?: number; kraj?: [number, number]; zatvoren?: boolean };
/**
 * Обвивка по крива. kraj = колко от дължината заема заобленият край в началото и накрая
 * (0 = отрязан равно). ploska < 1 сплесква по височина, като пресована луканка.
 */
export function cherva(tochki: V3[], r: number, o: Cherva = {}) {
  const { seg = 28, str = 14, ploska = 1, nerav = 0.05, seme = 1, kraj = [0.12, 0.12] } = o;
  const c = new THREE.CatmullRomCurve3(tochki.map((t) => new THREE.Vector3(...t)), false, "centripetal");
  const L = c.getLength();
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const T = new THREE.Vector3();
  const N = new THREE.Vector3();
  const B = new THREE.Vector3();
  const p = new THREE.Vector3();
  const okolo = Math.max(1, Math.round((2 * Math.PI * r) / 0.5)) * 0.5;
  const gore = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i <= seg; i++) {
    // по-гъсти пръстени в заоблените краища
    const s = i / seg;
    const t = s - Math.sin(s * Math.PI * 2) * 0.09;
    c.getPointAt(clamp01(t), p);
    c.getTangentAt(clamp01(t), T);
    B.crossVectors(T, Math.abs(T.y) > 0.95 ? new THREE.Vector3(1, 0, 0) : gore).normalize();
    N.crossVectors(B, T).normalize();
    let k = 1;
    if (kraj[0] && t < kraj[0]) k = Math.sqrt(Math.max(0, 1 - (1 - t / kraj[0]) ** 2));
    if (kraj[1] && t > 1 - kraj[1]) k = Math.min(k, Math.sqrt(Math.max(0, 1 - (1 - (1 - t) / kraj[1]) ** 2)));
    k = Math.max(k, 0.02);
    for (let j = 0; j <= str; j++) {
      const a = (j / str) * Math.PI * 2;
      const rr = r * k * (1 + vulna((t * L) / r, a, seme) * nerav);
      const x = Math.cos(a) * rr;
      const y = Math.sin(a) * rr * ploska;
      pos.push(p.x + B.x * x + N.x * y, p.y + B.y * x + N.y * y, p.z + B.z * x + N.z * y);
      uv.push((j / str) * okolo, t * L);
    }
  }
  for (let i = 0; i < seg; i++)
    for (let j = 0; j < str; j++) {
      const a = i * (str + 1) + j;
      const b = a + str + 1;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  shev(g, seg, str);
  return g;
}
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

/** Нормалите по шева се изравняват, иначе се вижда ръб по дължината. */
function shev(g: THREE.BufferGeometry, seg: number, str: number) {
  const n = g.attributes.normal;
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) {
    const p = i * (str + 1);
    a.fromBufferAttribute(n, p).add(b.fromBufferAttribute(n, p + str)).normalize();
    n.setXYZ(p, a.x, a.y, a.z);
    n.setXYZ(p + str, a.x, a.y, a.z);
  }
}

/** Лице на среза: кръг с леки неравности, лежи в равнината XY и гледа към +Z. */
export function litse(r: number, seme = 1, nerav = 0.03, ploska = 1, str = 30) {
  const g = new THREE.CircleGeometry(r, str);
  const p = g.attributes.position;
  for (let i = 1; i < p.count; i++) {
    const a = ((i - 1) / str) * Math.PI * 2;
    const k = 1 + (Math.sin(a * 2 + seme) * 0.5 + Math.sin(a * 3 + seme * 2.3) * 0.5) * nerav;
    p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * ploska, 0);
  }
  return g;
}

/** Рязан резен с дебелина h, лежи по XY; лицата и ръбът са отделни материали. */
export function rezen(r: number, h: number, seme = 1, nerav = 0.03, ploska = 1) {
  const a = litse(r, seme, nerav, ploska, 26);
  const b = a.clone();
  a.translate(0, 0, h / 2);
  b.rotateY(Math.PI);
  // огледалото по X сменя неравностите; лицето е отзад и не личи
  b.translate(0, 0, -h / 2);
  const rab = new THREE.CylinderGeometry(r, r, h, 26, 1, true);
  rab.rotateX(Math.PI / 2);
  const p = rab.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const ug = Math.atan2(p.getY(i), p.getX(i));
    const k = 1 + (Math.sin(ug * 2 + seme) * 0.5 + Math.sin(ug * 3 + seme * 2.3) * 0.5) * nerav;
    p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * ploska, p.getZ(i));
  }
  return { litsa: [a, b], rab };
}

/** Тава със заоблени ъгли и борд: стиропорена, черна или инокс. */
export function tava(w: number, h: number, d: number, r = 0.07, deb = 0.018) {
  const kontur = (ww: number, dd: number, rr: number) => {
    const s = new THREE.Shape();
    const x = ww / 2;
    const y = dd / 2;
    s.moveTo(-x + rr, -y);
    s.lineTo(x - rr, -y).quadraticCurveTo(x, -y, x, -y + rr);
    s.lineTo(x, y - rr).quadraticCurveTo(x, y, x - rr, y);
    s.lineTo(-x + rr, y).quadraticCurveTo(-x, y, -x, y - rr);
    s.lineTo(-x, -y + rr).quadraticCurveTo(-x, -y, -x + rr, -y);
    return s;
  };
  const dolu = new THREE.ExtrudeGeometry(kontur(w - 0.04, d - 0.04, r), { depth: 0.012, bevelEnabled: false, curveSegments: 5 });
  const s = kontur(w, d, r);
  s.holes.push(kontur(w - deb * 2, d - deb * 2, r - 0.01));
  const bord = new THREE.ExtrudeGeometry(s, { depth: h - 0.008, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.004, bevelSegments: 2, curveSegments: 5 });
  for (const g of [dolu, bord]) g.rotateX(-Math.PI / 2);
  bord.translate(0, 0.004, 0);
  return [dolu, bord];
}

/** Връзка: тънък канап. */
export function kanap(t: V3[], r = 0.006, seg = 16) {
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(t.map((x) => new THREE.Vector3(...x))), seg, r, 5);
}

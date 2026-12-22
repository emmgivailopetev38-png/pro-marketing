/* Формите с детайл: тапицирани възглавници, огънати тръби, релефни панели със
   затъмнени страни, драперии, растение. Всичко е в метри. */

import * as THREE from "three";

/** Тапицирана възглавница: заоблена кутия с меки нормали; izd — издуване отпред, kriv — извивка по ширина. */
export function vazglavnica(w: number, h: number, d: number, r: number, o: { nx?: number; ny?: number; nz?: number; izd?: number; kriv?: number } = {}) {
  const g = new THREE.BoxGeometry(w, h, d, o.nx ?? 5, o.ny ?? 4, o.nz ?? 1);
  const p = g.attributes.position;
  const n = g.attributes.normal;
  const v = new THREE.Vector3();
  const q = new THREE.Vector3();
  const vatre = new THREE.Vector3(Math.max(1e-4, w / 2 - r), Math.max(1e-4, h / 2 - r), Math.max(1e-4, d / 2 - r));
  const uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const lx = Math.abs(n.getX(i)) > 0.5;
    const ly = Math.abs(n.getY(i)) > 0.5;
    v.fromBufferAttribute(p, i);
    q.set(THREE.MathUtils.clamp(v.x, -vatre.x, vatre.x), THREE.MathUtils.clamp(v.y, -vatre.y, vatre.y), THREE.MathUtils.clamp(v.z, -vatre.z, vatre.z));
    v.sub(q).normalize();
    n.setXYZ(i, v.x, v.y, v.z);
    q.addScaledVector(v, r);
    const ax = (2 * q.x) / w;
    const ay = (2 * q.y) / h;
    const az = (2 * q.z) / d;
    const iz = o.izd ?? 0;
    // издува се по най-тънката ос
    if (h <= d) {
      if (v.y > 0) q.y += iz * (1 - ax * ax) * (1 - az * az);
    } else q.z += Math.sign(v.z || 1) * Math.abs(v.z) * iz * (1 - ax * ax) * (1 - ay * ay);
    if (o.kriv) {
      q.z -= o.kriv * q.x * q.x;
      v.x += 2 * o.kriv * q.x * v.z;
      v.normalize();
      n.setXYZ(i, v.x, v.y, v.z);
    }
    p.setXYZ(i, q.x, q.y, q.z);
    // шарката в метри по страната на кутията: по заоблените ръбове дамаската не се разтегля
    uv.setXY(i, lx ? q.z : q.x, ly ? q.z : q.y);
  }
  return g;
}

/** Тръба през точки с меки завои. */
export function traba(tochki: [number, number, number][], r: number, seg = 14, strani = 6, tension = 0.12) {
  const k = new THREE.CatmullRomCurve3(tochki.map((t) => new THREE.Vector3(...t)), false, "catmullrom", tension);
  return new THREE.TubeGeometry(k, seg, r, strani, false);
}

/** Ротационно тяло: профил [радиус, височина]. */
export function strug(profil: [number, number][], seg = 14) {
  return new THREE.LatheGeometry(profil.map(([r, y]) => new THREE.Vector2(r, y)), seg);
}

export function mesti<G extends THREE.BufferGeometry>(g: G, x: number, y: number, z: number, ry = 0, rx = 0): G {
  if (rx) g.rotateX(rx);
  if (ry) g.rotateY(ry);
  g.translate(x, y, z);
  return g;
}

/** Събирач на релефни плочки в равнината на стена (u надясно, y нагоре, z към стаята).
    Лицето е светло, страните са затъмнени — така фугата се вижда и без скъпо AO. */
export class Relef {
  private p: number[] = [];
  private n: number[] = [];
  private uv: number[] = [];
  private c: number[] = [];

  private chetiri(a: number[][], n: number[], uv: number[][], c: number[]) {
    for (const i of [0, 1, 2, 0, 2, 3]) {
      this.p.push(a[i][0], a[i][1], a[i][2]);
      this.n.push(n[0], n[1], n[2]);
      this.uv.push(uv[i][0], uv[i][1]);
      this.c.push(c[i], c[i], c[i]);
    }
  }

  /** Плочка от (u0, y0) до (u1, y1), с лице на z1 и основа на z0. ou/oy местят шарката, fas — скосен ръб. */
  plocha(u0: number, u1: number, y0: number, y1: number, z0: number, z1: number, o: { ou?: number; oy?: number; fas?: number; leg?: boolean; k?: number; dolu?: boolean } = {}) {
    const f = o.fas ?? 0;
    const k = o.k ?? 1;
    const ou = o.ou ?? 0;
    const oy = o.oy ?? 0;
    // leg: жилките вървят по дължината u, вместо нагоре
    const t = (u: number, y: number) => (o.leg ? [y + oy, u + ou] : [u + ou, y + oy]);
    const T = 0.34 * k;
    const S = 0.62 * k;
    this.chetiri([[u0 + f, y0 + f, z1], [u1 - f, y0 + f, z1], [u1 - f, y1 - f, z1], [u0 + f, y1 - f, z1]], [0, 0, 1], [t(u0 + f, y0 + f), t(u1 - f, y0 + f), t(u1 - f, y1 - f), t(u0 + f, y1 - f)], [k, k, k, k]);
    const zf = f ? z1 - f : z1;
    if (f) {
      const s = Math.SQRT1_2;
      const pr = (a: number[][], n: number[], q: number) => this.chetiri(a, n, a.map((v) => t(v[0], v[1])), [q, q, q, q]);
      pr([[u0, y0, zf], [u0 + f, y0 + f, z1], [u0 + f, y1 - f, z1], [u0, y1, zf]], [-s, 0, s], 0.8 * k);
      pr([[u1 - f, y0 + f, z1], [u1, y0, zf], [u1, y1, zf], [u1 - f, y1 - f, z1]], [s, 0, s], 0.8 * k);
      pr([[u0 + f, y1 - f, z1], [u1 - f, y1 - f, z1], [u1, y1, zf], [u0, y1, zf]], [0, s, s], 1.08 * k);
      pr([[u0, y0, zf], [u1, y0, zf], [u1 - f, y0 + f, z1], [u0 + f, y0 + f, z1]], [0, -s, s], 0.62 * k);
    }
    const st = (a: number[][], n: number[], c: number[]) => this.chetiri(a, n, a.map((v) => t(v[0] + v[2], v[1])), c);
    st([[u0, y0, z0], [u0, y0, zf], [u0, y1, zf], [u0, y1, z0]], [-1, 0, 0], [T, S, S, T]);
    st([[u1, y0, zf], [u1, y0, z0], [u1, y1, z0], [u1, y1, zf]], [1, 0, 0], [S, T, T, S]);
    st([[u0, y1, zf], [u1, y1, zf], [u1, y1, z0], [u0, y1, z0]], [0, 1, 0], [k, k, S, S]);
    st([[u0, y0, z0], [u1, y0, z0], [u1, y0, zf], [u0, y0, zf]], [0, -1, 0], [T, T, 0.5 * k, 0.5 * k]);
    return this;
  }

  /** Плоска основа зад плочките (дъното на фугата). */
  dano(u0: number, u1: number, y0: number, y1: number, z: number, k = 0.3) {
    this.chetiri([[u0, y0, z], [u1, y0, z], [u1, y1, z], [u0, y1, z]], [0, 0, 1], [[u0, y0], [u1, y0], [u1, y1], [u0, y1]], [k, k, k, k]);
    return this;
  }

  get prazno() {
    return this.p.length === 0;
  }

  gotovo(m?: THREE.Matrix4) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute("color", new THREE.Float32BufferAttribute(this.c, 3));
    if (m) g.applyMatrix4(m);
    return g;
  }
}

/** Драперия с истински гънки: от u0 до u1 (по u), падаща от y1 до y0; събрана горе, по-широка долу. */
export function draperia(u0: number, u1: number, y0: number, y1: number, z: number, o: { vulna?: number; dalb?: number; faza?: number } = {}) {
  const vulna = o.vulna ?? 0.12;
  const dalb = o.dalb ?? 0.05;
  const L = u1 - u0;
  const nu = Math.max(8, Math.round((L / vulna) * 10));
  const ny = 6;
  const g = new THREE.PlaneGeometry(1, 1, nu, ny);
  const p = g.attributes.position;
  const uv = g.attributes.uv;
  const c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const a = p.getX(i) + 0.5;
    const b = p.getY(i) + 0.5;
    const s = a * L;
    const f = (s / vulna) * Math.PI * 2 + (o.faza ?? 0) + Math.sin(a * 9 + b * 1.3) * 0.7;
    const am = dalb * (0.62 + 0.38 * (1 - b)) * (0.8 + 0.2 * Math.sin(a * 23));
    const sin = Math.sin(f);
    p.setXYZ(i, u0 + s + Math.cos(f) * vulna * 0.1, y0 + (y1 - y0) * b, z + sin * am);
    uv.setXY(i, s, (y1 - y0) * b);
    const k = 0.62 + 0.38 * (sin * 0.5 + 0.5);
    c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = k;
  }
  g.setAttribute("color", new THREE.BufferAttribute(c, 3));
  g.computeVertexNormals();
  return g;
}

/** Растение: извити листа на розетка (фикус/драцена) над саксията. */
export function rastenie(x: number, y: number, z: number, vis: number, broi: number, seme = 1) {
  const chasti: THREE.BufferGeometry[] = [];
  let s = seme * 7919;
  const r = () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
  for (let i = 0; i < broi; i++) {
    const etaj = i / broi;
    const dalzh = vis * (0.42 + 0.3 * r());
    const shir = 0.045 + 0.03 * r();
    const g = new THREE.PlaneGeometry(shir * 2, dalzh, 2, 6);
    const p = g.attributes.position;
    const naklon = 0.25 + (1 - etaj) * 1.15 + r() * 0.2;
    for (let j = 0; j < p.count; j++) {
      const t = p.getY(j) / dalzh + 0.5;
      const w = Math.sin(Math.min(1, t * 1.02 + 0.06) * Math.PI) ** 0.7;
      const a = naklon * (0.25 + t * 0.95);
      const px = p.getX(j);
      p.setXYZ(j, px * w, Math.cos(a) * t * dalzh, Math.sin(a) * t * dalzh - Math.abs(px) * 0.35);
    }
    g.rotateY(i * 2.39996 + r() * 0.4);
    g.translate(x, y + etaj * vis * 0.45, z);
    g.computeVertexNormals();
    chasti.push(g);
  }
  return chasti;
}

// Довършителните работи по сградата: корниз със скрит LED и сиянието му,
// спотове и плафони, аплици, пендели над острова, ключове и контакти, картини
// в рамки, профили по стените. Заедно с геометрията връща и списъка на
// светлинните източници, за да съвпадат лампите със светлината им.

import * as THREE from "three";
import { TAVAN, type Pravoagalnik } from "./danni";
import type { Mebel, Proekt, ProektStaia } from "./tipove";
import { Sbor, cilindar, kutiya, svetovniUv, type Chast, type V3 } from "./geometria";
import type { MatId } from "./materiali3d";
import { stil } from "./stil3d";
import type { Iztochnik } from "./svetlini3d";

export type Detaili = { steni: Chast[]; tavan: Chast[]; iztochnici: Iztochnik[] };
export type Rab = { a0: number; a1: number; k: number; nav: number; hor: boolean };

const H = TAVAN;

// Кутия по световни граници (x, y нагоре, z).
export function kb(ch: Chast[], x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, mat: MatId, r = 0.003) {
  const g = kutiya(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0), (x0 + x1) / 2, Math.min(y0, y1), (z0 + z1) / 2, r);
  svetovniUv(g);
  ch.push({ g, mat, svoiUv: true });
}

const cil = (ch: Chast[], r: number, h: number, x: number, y0: number, z: number, mat: MatId, seg = 20, rGore?: number) => ch.push({ g: cilindar(r, h, x, y0, z, seg, rGore), mat, svoiUv: true });

// Външните ръбове на пода на стаята (без общите между двете части на Г-то).
export function rabove(st: ProektStaia): Rab[] {
  const chasti = st.chasti.length ? st.chasti : [st.r];
  const out: Rab[] = [];
  for (const c of chasti) {
    const kand: Rab[] = [
      { a0: c.x0, a1: c.x1, k: c.y0, nav: 1, hor: true },
      { a0: c.x0, a1: c.x1, k: c.y1, nav: -1, hor: true },
      { a0: c.y0, a1: c.y1, k: c.x0, nav: 1, hor: false },
      { a0: c.y0, a1: c.y1, k: c.x1, nav: -1, hor: false },
    ];
    for (const e of kand) {
      let iv: [number, number][] = [[e.a0, e.a1]];
      for (const q of chasti) {
        if (q === c) continue;
        const dopira = e.hor ? Math.abs((e.nav > 0 ? q.y1 : q.y0) - e.k) < 1e-3 : Math.abs((e.nav > 0 ? q.x1 : q.x0) - e.k) < 1e-3;
        if (!dopira) continue;
        const [d0, d1] = e.hor ? [q.x0, q.x1] : [q.y0, q.y1];
        iv = iv.flatMap(([a, b]): [number, number][] => (d1 <= a || d0 >= b ? [[a, b]] : [...(d0 > a ? [[a, d0] as [number, number]] : []), ...(d1 < b ? [[d1, b] as [number, number]] : [])]));
      }
      for (const [a, b] of iv) if (b - a > 0.05) out.push({ ...e, a0: a, a1: b });
    }
  }
  return out;
}

// Точка по ръба: a по дължината, c навътре от стената.
const T = (e: Rab, a: number, y: number, c: number): V3 => (e.hor ? [a, y, e.k + e.nav * c] : [e.k + e.nav * c, y, a]);

function siyanie(ch: Chast[], e: Rab, y0: number, c0: number, y1: number, c1: number, n: V3) {
  const s = new Sbor();
  s.quad(T(e, e.a0, y0, c0), T(e, e.a1, y0, c0), T(e, e.a1, y1, c1), T(e, e.a0, y1, c1), n, [0, 0, 0], [
    [0, 1],
    [1, 1],
    [1, 0],
    [0, 0],
  ]);
  ch.push({ g: s.geometria(), mat: "siyanie", svoiUv: true });
}

// Корниз със скрита LED лента по периметъра на стаята.
function korniz(d: Detaili, st: ProektStaia) {
  const D = 0.15;
  for (const e of rabove(st)) {
    const p = T(e, e.a0, 2.415, 0);
    const q = T(e, e.a1, 2.47, D);
    kb(d.steni, p[0], 2.415, p[2], q[0], 2.47, q[2], "pervaz", 0.006);
    const p2 = T(e, e.a0, 2.47, D - 0.014);
    kb(d.steni, p2[0], 2.47, p2[2], q[0], 2.505, q[2], "pervaz", 0.004);
    const l0 = T(e, e.a0 + 0.02, 2.471, 0.03);
    const l1 = T(e, e.a1 - 0.02, 2.477, 0.045);
    kb(d.steni, l0[0], l0[1], l0[2], l1[0], l1[1], l1[2], "led", 0);
    siyanie(d.tavan, e, H - 0.003, 0, H - 0.003, 0.85, [0, -1, 0]);
    const nn: V3 = e.hor ? [0, 0, e.nav] : [e.nav, 0, 0];
    siyanie(d.steni, e, H, 0.002, 2.47, 0.002, nn);
    const L = e.a1 - e.a0;
    const br = Math.max(1, Math.round(L / 2.6));
    for (let i = 0; i < br; i++) {
      const t = T(e, e.a0 + (L * (i + 0.5)) / br, 2.4, 0.3);
      d.iztochnici.push({ x: t[0], y: t[1], z: t[2], sila: 0.75, obhvat: 4.2 });
    }
  }
}

// Холкер: малък профил в ъгъла стена–таван.
function holker(d: Detaili, st: ProektStaia) {
  for (const e of rabove(st)) {
    const p = T(e, e.a0, H - 0.055, 0);
    const q = T(e, e.a1, H, 0.03);
    kb(d.tavan, p[0], H - 0.055, p[2], q[0], H, q[2], "pervaz", 0.01);
    const p2 = T(e, e.a0, H - 0.022, 0);
    const q2 = T(e, e.a1, H, 0.06);
    kb(d.tavan, p2[0], H - 0.022, p2[2], q2[0], H, q2[2], "pervaz", 0.008);
  }
}

function spot(d: Detaili, x: number, z: number, sila = 1.5) {
  cil(d.tavan, 0.042, 0.095, x, H - 0.095, z, "pervaz", 20);
  cil(d.tavan, 0.034, 0.004, x, H - 0.099, z, "krushka", 16);
  d.iztochnici.push({ x, y: H - 0.3, z, sila, obhvat: 4.6 });
}

function plafon(d: Detaili, x: number, z: number) {
  const g = new THREE.CylinderGeometry(0.27, 0.27, 0.17, 44, 1, true);
  g.translate(x, H - 0.16, z);
  svetovniUv(g);
  d.tavan.push({ g, mat: "abazhur", svoiUv: true });
  cil(d.tavan, 0.262, 0.006, x, H - 0.245, z, "abazhur", 40);
  cil(d.tavan, 0.05, 0.075, x, H - 0.075, z, "metalMebeli", 20);
  d.iztochnici.push({ x, y: H - 0.42, z, sila: 2.6, obhvat: 5.5 });
}

// Аплик на стена: планка, рамо и цилиндричен абажур. (nx, nz) сочи към стаята.
function aplik(d: Detaili, x: number, y: number, z: number, nx: number, nz: number) {
  kb(d.steni, x - (nz ? 0.035 : 0), y - 0.06, z - (nx ? 0.035 : 0), x + (nz ? 0.035 : 0) + nx * 0.015, y + 0.06, z + (nx ? 0.035 : 0) + nz * 0.015, "metalMebeli", 0.004);
  const cx = x + nx * 0.085;
  const cz = z + nz * 0.085;
  kb(d.steni, Math.min(x, cx) - 0.006, y - 0.045, Math.min(z, cz) - 0.006, Math.max(x, cx) + 0.006, y - 0.033, Math.max(z, cz) + 0.006, "metalMebeli", 0.002);
  cil(d.steni, 0.008, 0.07, cx, y - 0.045, cz, "metalMebeli", 10);
  const g = new THREE.CylinderGeometry(0.05, 0.05, 0.2, 28, 1, true);
  g.translate(cx, y + 0.11, cz);
  svetovniUv(g);
  d.steni.push({ g, mat: "abazhur", svoiUv: true });
  cil(d.steni, 0.02, 0.07, cx, y + 0.05, cz, "krushka", 12);
  d.iztochnici.push({ x: x + nx * 0.3, y: y + 0.15, z: z + nz * 0.3, sila: 1.0, obhvat: 3.6 });
}

function pendel(d: Detaili, x: number, z: number, y: number) {
  cil(d.steni, 0.05, 0.02, x, H - 0.02, z, "metalMebeli", 20);
  cil(d.steni, 0.003, H - 0.02 - (y + 0.26), x, y + 0.26, z, "cherno", 6);
  cil(d.steni, 0.022, 0.06, x, y + 0.2, z, "metalMebeli", 14);
  const g = new THREE.CylinderGeometry(0.062, 0.062, 0.24, 28, 1, true);
  g.translate(x, y + 0.1, z);
  d.steni.push({ g, mat: "staklo", svoiUv: true });
  cil(d.steni, 0.064, 0.008, x, y + 0.215, z, "metalMebeli", 28);
  cil(d.steni, 0.02, 0.1, x, y + 0.07, z, "krushka", 12);
  d.iztochnici.push({ x, y: y - 0.05, z, sila: 1.5, obhvat: 4.2 });
}

// Картина в рамка на стена: (x, z) е точка на стената, (nx, nz) сочи към стаята.
function kartinaVRamka(d: Detaili, x: number, y: number, z: number, nx: number, nz: number, sh: number, v: number, koya: 1 | 2 | 3) {
  const hx = nz !== 0 ? sh / 2 : 0;
  const hz = nx !== 0 ? sh / 2 : 0;
  const r = 0.028;
  const b = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, m: MatId) => kb(d.steni, x0, y0, z0, x1, y1, z1, m, 0.004);
  const dx = nx * 0.03;
  const dz = nz * 0.03;
  b(x - hx, y + v / 2 - r, z - hz, x + hx + dx, y + v / 2, z + hz + dz, "metalMebeli");
  b(x - hx, y - v / 2, z - hz, x + hx + dx, y - v / 2 + r, z + hz + dz, "metalMebeli");
  for (const s of [-1, 1]) {
    const ex = x + s * hx;
    const ez = z + s * hz;
    b(ex - (hx ? (s > 0 ? r : 0) : 0), y - v / 2, ez - (hz ? (s > 0 ? r : 0) : 0), ex + (hx ? (s > 0 ? 0 : r) : 0) + dx, y + v / 2, ez + (hz ? (s > 0 ? 0 : r) : 0) + dz, "metalMebeli");
  }
  const s = new Sbor();
  const o = 0.012;
  const P = (su: number, sv: number): V3 => [x + su * (hx - r) + nx * o, y + sv * (v / 2 - r), z + su * (hz - r) + nz * o];
  const flip = nz > 0 || nx < 0 ? 1 : -1;
  s.quad(P(-1, -1), P(1, -1), P(1, 1), P(-1, 1), [nx, 0, nz], [0, 0, 0], flip > 0 ? [[0, 0], [1, 0], [1, 1], [0, 1]] : [[1, 0], [0, 0], [0, 1], [1, 1]]);
  d.steni.push({ g: s.geometria(), mat: `kartina${koya}`, svoiUv: true });
}

// Рамка от тънък профил по стена (декоративните пана на класиката).
function profilRamka(d: Detaili, x0: number, x1: number, y0: number, y1: number, z: number, nz: number) {
  const t = 0.022;
  const z1 = z + nz * 0.012;
  kb(d.steni, x0, y0, z, x1, y0 + t, z1, "pervaz", 0.004);
  kb(d.steni, x0, y1 - t, z, x1, y1, z1, "pervaz", 0.004);
  kb(d.steni, x0, y0, z, x0 + t, y1, z1, "pervaz", 0.004);
  kb(d.steni, x1 - t, y0, z, x1, y1, z1, "pervaz", 0.004);
}

function klyuch(d: Detaili, x: number, y: number, z: number, nx: number, nz: number) {
  const a = 0.041;
  kb(d.steni, x - (nz ? a : 0), y - a, z - (nx ? a : 0), x + (nz ? a : 0) + nx * 0.009, y + a, z + (nx ? a : 0) + nz * 0.009, "pervaz", 0.003);
  const b = 0.027;
  kb(d.steni, x - (nz ? b : 0) + nx * 0.009, y - b, z - (nx ? b : 0) + nz * 0.009, x + (nz ? b : 0) + nx * 0.012, y + b, z + (nx ? b : 0) + nz * 0.012, "ramka", 0.002);
}

// Контакт (шуко): плочка с кръгло гнездо.
function kontakt(d: Detaili, x: number, y: number, z: number, nx: number, nz: number) {
  const a = 0.041;
  kb(d.steni, x - (nz ? a : 0), y - a, z - (nx ? a : 0), x + (nz ? a : 0) + nx * 0.009, y + a, z + (nx ? a : 0) + nz * 0.009, "pervaz", 0.003);
  const g = new THREE.CylinderGeometry(0.02, 0.02, 0.004, 20);
  if (nx) g.rotateZ(Math.PI / 2);
  else g.rotateX(Math.PI / 2);
  g.translate(x + nx * 0.0085, y, z + nz * 0.0085);
  svetovniUv(g);
  d.steni.push({ g, mat: "ramka", svoiUv: true });
}

const sreda = (r: Pravoagalnik): [number, number] => [(r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2];

export function postroiDetaili(p: Proekt): Detaili {
  const d: Detaili = { steni: [], tavan: [], iztochnici: [] };
  const st = (id: string) => p.stai.find((s) => s.id === id);
  const klasika = stil().profili;
  const dn = st("dnevna");
  if (dn) {
    korniz(d, dn);
    const [a, b] = dn.chasti;
    for (const fx of [0.3, 0.7]) for (const fz of [0.3, 0.72]) spot(d, a.x0 + (a.x1 - a.x0) * fx * 0.62, a.y0 + (a.y1 - a.y0) * fz, 1.2);
    if (b) for (const fx of [0.3, 0.72]) spot(d, b.x0 + (b.x1 - b.x0) * fx, b.y0 + (b.y1 - b.y0) * 0.5, 1.2);
    const os = p.mebeli.find((m) => m.vid === "ostrov");
    if (os) {
      const n = os.sh >= 1.5 ? 3 : 2;
      for (let i = 0; i < n; i++) pendel(d, os.x, os.y - os.sh / 2 + (os.sh * (i + 0.5)) / n, 1.62);
    } else spot(d, a.x1 - 1.6, (a.y0 + a.y1) / 2, 1.4);
    // картина над дивана до северната стена на горната част
    const dv = p.mebeli.find((m) => m.id === "divan-2");
    if (dv && b) {
      kartinaVRamka(d, dv.x, 1.55, b.y0, 0, 1, 1.1, 0.7, 2);
      if (klasika) for (const sg of [-1, 1]) aplik(d, dv.x + sg * 0.86, 1.5, b.y0, 0, 1);
    }
  }
  const ko = st("koridor");
  if (ko) {
    korniz(d, ko);
    const [cx, cz] = sreda(ko.r);
    spot(d, cx - 0.9, cz, 1.3);
    spot(d, cx + 0.9, cz, 1.3);
    kartinaVRamka(d, ko.r.x0 + 0.52, 1.5, ko.r.y0, 0, 1, 0.5, 0.7, 3);
  }
  for (const id of ["spalnya1", "spalnya2"]) {
    const s = st(id);
    if (!s) continue;
    const [cx, cz] = sreda(s.r);
    plafon(d, cx, cz + 0.2);
    if (klasika) holker(d, s);
    const lg = p.mebeli.find((m) => m.id === `leglo-${id}`);
    if (!lg) continue;
    const zs = s.r.y0;
    for (const sg of [-1, 1]) aplik(d, lg.x + sg * (lg.sh / 2 + 0.24), 1.42, zs, 0, 1);
    kartinaVRamka(d, lg.x, 1.72, zs, 0, 1, 1.05, 0.56, id === "spalnya1" ? 1 : 2);
    if (klasika) {
      profilRamka(d, s.r.x0 + 0.12, lg.x - lg.sh / 2 - 0.5, 0.95, 2.3, zs, 1);
      profilRamka(d, lg.x + lg.sh / 2 + 0.5, s.r.x1 - 0.12, 0.95, 2.3, zs, 1);
      profilRamka(d, lg.x - lg.sh / 2 - 0.42, lg.x + lg.sh / 2 + 0.42, 1.18, 2.3, zs, 1);
    }
  }
  for (const id of ["banya", "wc", "ppom"]) {
    const s = st(id);
    if (!s) continue;
    for (const c of s.chasti.length ? s.chasti : [s.r]) {
      const [cx, cz] = sreda(c);
      spot(d, cx, cz, id === "banya" ? 1.5 : 1.2);
    }
  }
  // контакти над кухненския плот (на стената зад долния ред)
  const red = p.mebeli.filter((m) => m.id.startsWith("kuhnya-s"));
  if (red.length) {
    const zf = Math.min(...red.map((m) => m.y - m.d / 2));
    const xa = Math.min(...red.map((m) => m.x - m.sh / 2));
    const xb = Math.max(...red.map((m) => m.x + m.sh / 2));
    kontakt(d, xa + 0.32, 1.14, zf + 0.012, 0, 1);
    kontakt(d, xb - 0.32, 1.14, zf + 0.012, 0, 1);
  }
  // ключ до всяка врата (откъм бравата), на 1,05 м
  for (const w of p.steni) {
    for (const o of w.otvori) {
      if (o.vid !== "vrata") continue;
      const info = p.otvori.find((x) => x.id === o.id);
      const a = info?.panta === "krai" ? o.ot - 0.19 : o.do + 0.19;
      if (w.os === "h") {
        if (w.lice.minus) {
          klyuch(d, a, 1.05, w.r.y0, 0, -1);
          kontakt(d, a, 0.3, w.r.y0, 0, -1);
        }
        if (w.lice.plus) {
          klyuch(d, a, 1.05, w.r.y1, 0, 1);
          kontakt(d, a, 0.3, w.r.y1, 0, 1);
        }
      } else {
        if (w.lice.minus) {
          klyuch(d, w.r.x0, 1.05, a, -1, 0);
          kontakt(d, w.r.x0, 0.3, a, -1, 0);
        }
        if (w.lice.plus) {
          klyuch(d, w.r.x1, 1.05, a, 1, 0);
          kontakt(d, w.r.x1, 0.3, a, 1, 0);
        }
      }
    }
  }
  return d;
}

// Светлините, които идват от мебелите (лампи, LED, огънят в камината).
export function iztochniciOtMebeli(mebeli: Mebel[]): Iztochnik[] {
  const out: Iztochnik[] = [];
  const napred = (m: Mebel, k: number): [number, number] => {
    const dx = m.lice === "E" ? 1 : m.lice === "W" ? -1 : 0;
    const dy = m.lice === "S" ? 1 : m.lice === "N" ? -1 : 0;
    return [m.x + dx * k, m.y + dy * k];
  };
  for (const m of mebeli) {
    if (m.vid === "lampaVisyashta") out.push({ x: m.x, y: m.z - 0.05, z: m.y, sila: 2.2, obhvat: 5 });
    else if (m.vid === "noshtnoShkafche" && m.sh >= 0.34) out.push({ x: m.x, y: m.v + 0.36, z: m.y + 0.1, sila: 0.7, obhvat: 3 });
    else if (m.vid === "ogledalo") {
      const [x, z] = napred(m, 0.35);
      out.push({ x, y: m.z + m.v + 0.05, z, sila: 1.3, obhvat: 3.4, cvyat: "#ffe2bf" });
    } else if (m.vid === "kamina") out.push({ x: m.x + 0.25, y: 0.45, z: m.y - 0.25, sila: 1.7, obhvat: 4, cvyat: "#ff8a3c" });
    else if (m.vid === "kuhnyaGoren" && m.podvid !== "nishto") {
      const [x, z] = napred(m, 0.12);
      out.push({ x, y: m.z - 0.08, z, sila: 0.6, obhvat: 2.2 });
    }
  }
  return out;
}

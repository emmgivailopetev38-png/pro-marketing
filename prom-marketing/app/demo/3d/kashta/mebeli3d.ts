// Мебелите в 3D: всеки Mebel става няколко слети геометрии (по една на
// материал), вече поставени в света. Реални размери от данните, леки фаски,
// за да не изглеждат като сурови кутии. Кухнята и банята са в kuhnya3d.ts.

import * as THREE from "three";
import { TAVAN } from "./danni";
import type { Mebel } from "./tipove";
import { cilindar, kutiya, slei, svetovniUv, tuba, vartene, zavarti, type Chast } from "./geometria";
import {
  boiler,
  dush,
  frontove,
  kolona,
  kuhnyaDolen,
  kuhnyaGoren,
  lampaVisyashta,
  mivkaBanya,
  ogledalo,
  ostrov,
  peralnya,
  toaletna,
  ugalNaLice,
  type MebelCtx,
} from "./kuhnya3d";
import type { MatId } from "./materiali3d";
import { hesh, rng } from "./teksturi";
import { tapits, vazglavnitsa } from "@/lib/arh3d/myaki";

export type { MebelCtx } from "./kuhnya3d";

// ───────── спалня ─────────

function leglo(m: Mebel): Chast[] {
  const ch: Chast[] = [];
  const { sh, d } = m;
  // mat = завивката, mat2 = рамката и таблата (бяха разменени: завивката излизаше дървена, 22.12.2026)
  const tekstil: MatId = m.mat;
  const ramka: MatId = m.mat2 ?? "dekor";
  const tabla = m.v > 0.6 ? Math.min(1.25, m.v) : 1.0;
  const zb = -d / 2;
  ch.push({ g: kutiya(sh - 0.2, 0.07, d - 0.24, 0, 0, 0.03, 0), mat: "cherno" });
  ch.push({ g: kutiya(sh, 0.24, d - 0.07, 0, 0.07, 0.035, 0.012, 2), mat: ramka });
  ch.push({ g: kutiya(sh + 0.04, tabla - 0.07, 0.07, 0, 0.07, zb + 0.035, 0.014, 2), mat: ramka });
  ch.push({ g: tapits(sh - 0.05, 0.21, d - 0.13, 0, 0.3, 0.035, { r: 0.045, lice: 0.006 }), mat: "matrak" });
  const Ld = d - 0.13 - 0.52;
  const zKrak = d / 2 - 0.03 + 0.02;
  ch.push({ g: tapits(sh + 0.012, 0.2, Ld, 0, 0.342, zKrak - Ld / 2, { r: 0.05, ganki: 0.009, seme: 1, seg: 26 }), mat: tekstil });
  ch.push({ g: tapits(sh + 0.022, 0.1, 0.28, 0, 0.466, zKrak - Ld + 0.13, { r: 0.045, gore: 0.006, ganki: 0.006, seme: 4, seg: 20 }), mat: tekstil });
  const n = sh >= 1.2 ? 2 : 1;
  const pw = n === 2 ? Math.min(0.66, (sh - 0.14) / 2) : Math.min(0.62, sh - 0.2);
  for (let i = 0; i < n; i++) {
    const x = n === 2 ? (i === 0 ? -1 : 1) * (pw / 2 + 0.03) : 0;
    const zv = zb + 0.09;
    ch.push({ g: zavarti(vazglavnitsa(pw, 0.46, 0.19, x, 0.5, zv + 0.12, i + 1), "x", -1.02, [x, 0.5, zv + 0.12]).translate(0, 0.055, 0.1), mat: "matrak" });
    const kw = Math.min(0.46, pw * 0.78);
    const zk = zb + 0.36;
    const k = zavarti(vazglavnitsa(kw, kw, 0.18, 0, 0.545, zk + 0.06, i + 5), "x", -0.42, [0, 0.545, zk]);
    ch.push({ g: zavarti(k, "y", n === 2 ? (i === 0 ? 0.14 : -0.09) : 0).translate(x, 0, 0), mat: "vazglavnici" });
  }
  return ch;
}

function noshtnoShkafche(m: Mebel): Chast[] {
  const ch: Chast[] = [];
  const { sh, d, v } = m;
  ch.push({ g: kutiya(sh - 0.06, 0.05, d - 0.08, 0, 0, -0.01, 0), mat: "cherno" });
  ch.push({ g: kutiya(sh, v - 0.05, d - 0.02, 0, 0.05, -0.01, 0.003), mat: m.mat });
  frontove(ch, m.mat, -sh / 2, sh / 2, 0.05, v - 0.004, d / 2, "chekm", 2, "gore");
  if (sh >= 0.34) {
    const x = -sh * 0.12;
    const z = -d * 0.1;
    ch.push({ g: cilindar(0.055, 0.018, x, v, z, 24), mat: "metalMebeli" });
    ch.push({ g: cilindar(0.007, 0.24, x, v + 0.018, z, 10), mat: "metalMebeli" });
    const ab = new THREE.CylinderGeometry(0.085, 0.11, 0.17, 36, 1, true);
    ab.translate(x, v + 0.3, z);
    ch.push({ g: ab, mat: "abazhur" });
  }
  return ch;
}

function garderob(m: Mebel, shir = 0.5): Chast[] {
  const ch: Chast[] = [];
  const { sh, d, v } = m;
  ch.push({ g: kutiya(sh - 0.02, 0.07, d - 0.08, 0, 0, -0.02, 0), mat: "cherno" });
  ch.push({ g: kutiya(sh, v - 0.07, d - 0.02, 0, 0.07, -0.01, 0.002), mat: m.mat });
  const n = Math.max(1, Math.round(sh / shir));
  const yd = Math.min(v - 0.3, Math.max(0.5, 1.05 - m.z));
  frontove(ch, m.mat, -sh / 2, sh / 2, 0.07, v, d / 2, "vrati", n, "sreda", undefined, yd);
  return ch;
}

// ───────── дневна ─────────

function divan(m: Mebel): Chast[] {
  const ch: Chast[] = [];
  const { sh, d } = m;
  const krak: MatId = m.mat2 === "metalMebeli" || !m.mat2 ? "metalMebeli" : m.mat2;
  const armW = 0.17;
  const backD = 0.24;
  const zb = -d / 2;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) ch.push({ g: cilindar(0.018, 0.08, sx * (sh / 2 - 0.09), 0, sz * (d / 2 - 0.09), 12), mat: krak });
  ch.push({ g: kutiya(sh - 0.02, 0.22, d - 0.02, 0, 0.08, 0, 0.03, 2), mat: m.mat });
  for (const s of [-1, 1]) ch.push({ g: tapits(armW, 0.55, d, s * (sh / 2 - armW / 2), 0.08, 0, { r: 0.055, gore: 0.006, lice: 0.006 }), mat: m.mat });
  const wi = sh - 2 * armW;
  ch.push({ g: kutiya(wi + 0.01, 0.5, backD, 0, 0.3, zb + backD / 2, 0.05, 3), mat: m.mat });
  const n = wi > 1.5 ? 3 : 2;
  const cw = wi / n;
  for (let i = 0; i < n; i++) {
    const x = -wi / 2 + cw * (i + 0.5);
    ch.push({ g: tapits(cw - 0.01, 0.155, d - backD - 0.005, x, 0.3, (backD + 0.015) / 2, { r: 0.045, gore: 0.02, hlat: 0.018, lice: 0.008, ganki: 0.004, seme: i * 2, seg: 16 }), mat: m.mat });
    const zg = zb + backD + 0.02;
    ch.push({ g: zavarti(tapits(cw - 0.012, 0.43, 0.17, x, 0.44, zg + 0.085, { r: 0.06, gore: 0.008, lice: 0.022, seme: i, seg: 14 }), "x", -0.17, [x, 0.44, zg]), mat: m.mat });
  }
  // кант: тънък шев по предния горен ръб на всяка седалка
  for (let i = 0; i < n; i++) {
    const x = -wi / 2 + cw * (i + 0.5);
    const h = cw / 2 - 0.05;
    const zk = d / 2 - 0.004;
    ch.push({ g: tuba([[x - h, 0.44, zk], [x, 0.443, zk + 0.004], [x + h, 0.44, zk]], 0.0045, 10), mat: m.mat });
  }
  const zp = zb + backD + 0.2;
  for (const s of [-1, 1]) {
    const x = s * (wi / 2 - 0.25);
    const g = zavarti(vazglavnitsa(0.45, 0.45, 0.19, x, 0.45, zp + 0.03, s + 3), "x", -0.34, [x, 0.45, zp - 0.03]);
    ch.push({ g: zavarti(g, "y", s * 0.22, [x, 0.44, zp]), mat: "vazglavnici" });
  }
  return ch;
}

function holnaMasa(m: Mebel): Chast[] {
  const ch: Chast[] = [];
  const { sh, d, v } = m;
  const krak: MatId = m.mat2 ?? "metalMebeli";
  ch.push({ g: kutiya(sh, 0.035, d, 0, v - 0.035, 0, 0.012, 2), mat: m.mat });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) ch.push({ g: cilindar(0.016, v - 0.035, sx * (sh / 2 - 0.07), 0, sz * (d / 2 - 0.07), 12), mat: krak });
  ch.push({ g: kutiya(0.24, 0.026, 0.17, -sh * 0.2, v, 0.02, 0.003), mat: "knigi2" });
  ch.push({ g: kutiya(0.21, 0.02, 0.15, -sh * 0.2 + 0.012, v + 0.026, 0.012, 0.003), mat: "knigi3" });
  const vaza = vartene(
    [
      [0.001, 0],
      [0.045, 0],
      [0.065, 0.05],
      [0.05, 0.11],
      [0.035, 0.13],
      [0.038, 0.14],
      [0.001, 0.14],
    ],
    28,
  );
  vaza.translate(sh * 0.22, v, -0.03);
  ch.push({ g: vaza, mat: "saksiya" });
  return ch;
}

function tvShkaf(m: Mebel): Chast[] {
  const ch: Chast[] = [];
  const { sh, d, v } = m;
  const zb = -d / 2;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) ch.push({ g: cilindar(0.014, 0.1, sx * (sh / 2 - 0.06), 0, sz * (d / 2 - 0.06), 10), mat: "metalMebeli" });
  ch.push({ g: kutiya(sh, v - 0.1, d - 0.02, 0, 0.1, -0.01, 0.003), mat: m.mat });
  frontove(ch, m.mat, -sh / 2, sh / 2, 0.1, v - 0.004, d / 2, "vrati", Math.max(2, Math.round(sh / 0.6)), "niama");
  if (sh >= 1.1) {
    const tw = sh >= 1.5 ? 1.23 : 1.1;
    const th = tw * 0.575;
    const zt = zb + 0.14;
    ch.push({ g: kutiya(0.32, 0.012, 0.2, 0, v, zt, 0.004), mat: "cherno" });
    ch.push({ g: kutiya(0.06, 0.07, 0.03, 0, v + 0.012, zt, 0.004), mat: "cherno" });
    ch.push({ g: kutiya(tw, th, 0.028, 0, v + 0.07, zt, 0.004), mat: "cherno" });
    ch.push({ g: kutiya(tw - 0.012, th - 0.012, 0.002, 0, v + 0.076, zt + 0.0145, 0), mat: "ekran" });
  }
  return ch;
}

function trapezMasa(m: Mebel): Chast[] {
  const ch: Chast[] = [];
  const { sh, d, v } = m;
  const krak: MatId = m.mat2 ?? "metalMebeli";
  ch.push({ g: kutiya(sh, 0.04, d, 0, v - 0.04, 0, 0.01, 2), mat: m.mat });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) ch.push({ g: kutiya(0.055, v - 0.04, 0.055, sx * (sh / 2 - 0.1), 0, sz * (d / 2 - 0.1), 0.004), mat: krak });
  for (const sz of [-1, 1]) ch.push({ g: kutiya(sh - 0.26, 0.05, 0.025, 0, v - 0.09, sz * (d / 2 - 0.1), 0.003), mat: krak });
  const kupa = vartene(
    [
      [0.001, 0],
      [0.07, 0],
      [0.13, 0.04],
      [0.15, 0.075],
      [0.142, 0.076],
      [0.12, 0.045],
      [0.065, 0.01],
      [0.001, 0.01],
    ],
    40,
  );
  kupa.translate(0, v, 0);
  ch.push({ g: kupa, mat: "keramika" });
  return ch;
}

function stol(m: Mebel): Chast[] {
  const ch: Chast[] = [];
  const { sh, d } = m;
  const krak: MatId = m.mat2 ?? "metalMebeli";
  const zb = -d / 2;
  ch.push({ g: kutiya(sh - 0.02, 0.035, d - 0.06, 0, 0.43, 0.02, 0.012, 2), mat: m.mat });
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) ch.push({ g: cilindar(0.012, 0.43, sx * (sh / 2 - 0.05), 0, sz * (d / 2 - 0.06), 10), mat: krak });
  for (const sx of [-1, 1]) ch.push({ g: cilindar(0.011, 0.42, sx * (sh / 2 - 0.05), 0.46, zb + 0.06, 10), mat: krak });
  const zg = zb + 0.05;
  ch.push({ g: zavarti(kutiya(sh - 0.04, 0.2, 0.025, 0, 0.64, zg, 0.01, 2), "x", -0.1, [0, 0.64, zg]), mat: m.mat });
  return ch;
}

function biuro(m: Mebel): Chast[] {
  const ch: Chast[] = [];
  const { sh, d, v } = m;
  ch.push({ g: kutiya(sh, 0.025, d, 0, v - 0.025, 0, 0.006), mat: m.mat });
  const krak: MatId = m.mat2 ?? "metalMebeli";
  for (const sx of [-1, 1]) {
    const x = sx * (sh / 2 - 0.06);
    for (const sz of [-1, 1]) ch.push({ g: kutiya(0.03, v - 0.025, 0.03, x, 0, sz * (d / 2 - 0.06), 0.003), mat: krak });
    ch.push({ g: kutiya(0.03, 0.03, d - 0.09, x, 0, 0, 0.003), mat: krak });
    ch.push({ g: kutiya(0.03, 0.03, d - 0.12, x, v - 0.055, 0, 0.003), mat: krak });
  }
  const lx = -sh * 0.08;
  ch.push({ g: kutiya(0.32, 0.014, 0.22, lx, v, 0.05, 0.004), mat: "inox" });
  const zl = 0.05 - 0.11;
  ch.push({ g: zavarti(kutiya(0.32, 0.21, 0.007, lx, v + 0.012, zl, 0.003), "x", -0.24, [lx, v + 0.012, zl]), mat: "inox" });
  ch.push({ g: zavarti(kutiya(0.3, 0.19, 0.002, lx, v + 0.022, zl + 0.0045, 0), "x", -0.24, [lx, v + 0.012, zl]), mat: "ekran" });
  return ch;
}

// ───────── дребните ─────────

function lampaPodova(m: Mebel): Chast[] {
  const v = m.v > 0.8 ? m.v : 1.6;
  const ch: Chast[] = [];
  ch.push({ g: cilindar(0.15, 0.02, 0, 0, 0, 36), mat: "metalMebeli" });
  ch.push({ g: cilindar(0.011, v - 0.3, 0, 0.02, 0, 12), mat: "metalMebeli" });
  const ab = new THREE.CylinderGeometry(0.17, 0.21, 0.32, 40, 1, true);
  ab.translate(0, v - 0.16, 0);
  ch.push({ g: ab, mat: "abazhur" });
  const s = new THREE.SphereGeometry(0.04, 14, 10);
  s.translate(0, v - 0.2, 0);
  ch.push({ g: s, mat: "krushka", svoiUv: true });
  return ch;
}

function rastenie(m: Mebel): Chast[] {
  const ch: Chast[] = [];
  const r = rng(hesh(m.id));
  const v = m.v > 0.3 ? m.v : 1.1;
  const R = Math.max(0.1, (Math.min(m.sh, m.d) / 2) * 0.72);
  const ph = Math.min(0.38, Math.max(0.2, v * 0.28));
  ch.push({
    g: vartene(
      [
        [0.001, 0],
        [R * 0.76, 0],
        [R * 0.8, 0.012],
        [R, ph],
        [R * 0.93, ph],
        [R * 0.9, ph - 0.03],
      ],
      36,
    ),
    mat: "saksiya",
  });
  ch.push({ g: cilindar(R * 0.9, 0.005, 0, ph - 0.04, 0, 30), mat: "pochva" });
  const krona = Math.max(0.2, Math.min(m.sh, m.d) / 2);
  const stabla = 3;
  for (let i = 0; i < stabla; i++) {
    const a = (i / stabla) * Math.PI * 2 + r();
    const x1 = Math.cos(a) * krona * 0.3;
    const z1 = Math.sin(a) * krona * 0.3;
    ch.push({
      g: tuba(
        [
          [0, ph - 0.04, 0],
          [x1 * 0.5, ph + (v - ph) * 0.35, z1 * 0.5],
          [x1, v * 0.88, z1],
        ],
        0.007,
        10,
      ),
      mat: "stablo",
    });
  }
  const zeleni = ["#56734a", "#5f7e4f", "#4b663f", "#6a8757", "#58764a"].map((h) => new THREE.Color(h));
  const listove = 56;
  for (let i = 0; i < listove; i++) {
    const g = new THREE.SphereGeometry(1, 8, 5);
    g.scale(0.07 + r() * 0.06, 0.006, 0.03 + r() * 0.02);
    g.translate(0.06, 0, 0);
    g.rotateZ(-0.2 - r() * 0.7);
    g.rotateY(r() * Math.PI * 2);
    const t = 0.3 + r() * 0.7;
    const a = r() * Math.PI * 2;
    const rad = krona * (0.25 + 0.75 * Math.sin(t * Math.PI * 0.95)) * (0.5 + r() * 0.5);
    g.translate(Math.cos(a) * rad, ph + (v - ph) * t, Math.sin(a) * rad);
    const c = zeleni[Math.floor(r() * zeleni.length)];
    const boi = new Float32Array(g.getAttribute("position").count * 3);
    for (let k = 0; k < boi.length; k += 3) {
      boi[k] = c.r;
      boi[k + 1] = c.g;
      boi[k + 2] = c.b;
    }
    g.setAttribute("color", new THREE.BufferAttribute(boi, 3));
    ch.push({ g, mat: "lista", svoiUv: true });
  }
  return ch;
}

// Ъглова камина (по чертежа): триъгълна в плана, с огнище по скосената страна.
// Поставя се с лице „N“ в югозападния ъгъл: локалното +x е на запад, гърбът е на юг.
function kamina(m: Mebel): Chast[] {
  const { sh, d } = m;
  const tri = (k: number, y0: number, h: number) => {
    const s = new THREE.Shape();
    s.moveTo(sh / 2, d / 2);
    s.lineTo(sh / 2 - sh * k, d / 2);
    s.lineTo(sh / 2, d / 2 - d * k);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false });
    g.rotateX(-Math.PI / 2);
    g.translate(0, y0, 0);
    return g;
  };
  const ch: Chast[] = [];
  ch.push({ g: tri(1, 0.06, m.v - 0.06), mat: "fasada" });
  ch.push({ g: tri(1.04, 0, 0.06), mat: "granit" });
  ch.push({ g: tri(0.6, m.v, TAVAN - m.v - 0.002), mat: "fasada" });
  const n = 1 / Math.SQRT2;
  const ogan = kutiya(Math.min(sh, d) * 0.5, 0.42, 0.02, 0, 0.22, 0, 0.004);
  zavarti(ogan, "y", -Math.PI / 4);
  ogan.translate(-n * 0.012, 0, n * 0.012);
  ch.push({ g: ogan, mat: "cherno" });
  return ch;
}

function kupichki(m: Mebel): Chast[] {
  const ch: Chast[] = [{ g: kutiya(m.sh, 0.005, m.d, 0, 0, 0, 0.002), mat: "gumena" }];
  for (const s of [-1, 1]) {
    const k = vartene(
      [
        [0.001, 0],
        [0.07, 0],
        [0.095, 0.055],
        [0.1, 0.06],
        [0.092, 0.058],
        [0.07, 0.012],
        [0.001, 0.012],
      ],
      36,
    );
    k.translate(s * Math.min(0.12, m.sh / 4), 0.005, 0);
    ch.push({ g: k, mat: "inox", svoiUv: true });
  }
  return ch;
}

function zakachalka(m: Mebel): Chast[] {
  const ch: Chast[] = [];
  const { sh, d, v } = m;
  const bh = Math.min(v, 0.14);
  const zb = -d / 2;
  ch.push({ g: kutiya(sh, bh, 0.022, 0, v - bh, zb + 0.011, 0.004), mat: m.mat });
  const n = Math.max(3, Math.round(sh / 0.16));
  const y = v - bh / 2;
  for (let i = 0; i < n; i++) {
    const x = -sh / 2 + ((i + 0.5) * sh) / n;
    const z0 = zb + 0.022;
    ch.push({
      g: tuba(
        [
          [x, y, z0],
          [x, y - 0.012, z0 + 0.045],
          [x, y + 0.02, z0 + 0.07],
        ],
        0.006,
        10,
      ),
      mat: "metalMebeli",
    });
  }
  return ch;
}

function polica(m: Mebel): Chast[] {
  const ch: Chast[] = [];
  const r = rng(hesh(m.id));
  const { sh, d, v } = m;
  const etazhi = v > 0.6 ? Math.max(2, Math.floor(v / 0.36)) : 1;
  const ys: number[] = etazhi === 1 ? [v - 0.025] : Array.from({ length: etazhi }, (_, i) => 0.02 + (i * (v - 0.045)) / (etazhi - 1));
  if (etazhi > 1) for (const s of [-1, 1]) ch.push({ g: kutiya(0.02, v, d, s * (sh / 2 - 0.01), 0, 0, 0.002), mat: m.mat });
  const knigi: MatId[] = ["knigi1", "knigi2", "knigi3"];
  ys.forEach((y, ei) => {
    ch.push({ g: kutiya(sh, 0.025, d, 0, y, 0, 0.003), mat: m.mat });
    if (etazhi > 1 && ei === ys.length - 1) return;
    let x = -sh / 2 + 0.04;
    const kraj = sh * (0.05 + r() * 0.2);
    while (x < kraj) {
      const w = 0.02 + r() * 0.025;
      const h = 0.17 + r() * 0.07;
      ch.push({ g: kutiya(w, h, Math.min(d - 0.03, 0.15 + r() * 0.04), x + w / 2, y + 0.025, 0, 0.002), mat: knigi[Math.floor(r() * 3)] });
      x += w + 0.002;
    }
    const vaza = vartene(
      [
        [0.001, 0],
        [0.04, 0],
        [0.055, 0.06],
        [0.03, 0.15],
        [0.026, 0.18],
        [0.001, 0.18],
      ],
      20,
    );
    vaza.translate(sh * 0.3, y + 0.025, 0);
    ch.push({ g: vaza, mat: "keramika" });
  });
  return ch;
}

// ───────── входът ─────────

export function chastiNaMebel(m: Mebel, ctx: MebelCtx): Chast[] {
  switch (m.vid) {
    case "leglo":
    case "detskoLeglo":
      return leglo(m);
    case "noshtnoShkafche":
      return noshtnoShkafche(m);
    case "garderob":
      return garderob(m);
    case "shkafKoridor":
      return garderob(m, 0.45);
    case "divan":
      return divan(m);
    case "holnaMasa":
      return holnaMasa(m);
    case "tvShkaf":
      return tvShkaf(m);
    case "trapezMasa":
      return trapezMasa(m);
    case "stol":
      return stol(m);
    case "biuro":
      return biuro(m);
    case "kuhnyaDolen":
      return kuhnyaDolen(m);
    case "kuhnyaGoren":
      return kuhnyaGoren(m);
    case "kolona":
      return kolona(m);
    case "ostrov":
      return ostrov(m);
    case "toaletna":
      return toaletna(m);
    case "mivkaBanya":
      return mivkaBanya(m);
    case "ogledalo":
      return ogledalo(m);
    case "dush":
      return dush(m, ctx);
    case "peralnya":
      return peralnya(m);
    case "boiler":
      return boiler(m);
    case "kilim":
      return [{ g: kutiya(m.sh, 0.008, m.d, 0, 0, 0, 0.004, 1), mat: m.mat }];
    case "lampaVisyashta":
      return lampaVisyashta(m);
    case "lampaPodova":
      return lampaPodova(m);
    case "rastenie":
      return rastenie(m);
    case "kamina":
      return kamina(m);
    case "kupichki":
      return kupichki(m);
    case "zakachalka":
      return zakachalka(m);
    case "polica":
      return polica(m);
    default:
      return [{ g: kutiya(m.sh, m.v, m.d, 0, 0, 0, 0.01), mat: m.mat }];
  }
}

// Геометриите на мебела в света, слети по материал.
export function geometriiNaMebel(m: Mebel, ctx: MebelCtx): Map<MatId, THREE.BufferGeometry> {
  const chasti = chastiNaMebel(m, ctx);
  const M = new THREE.Matrix4().makeRotationY(ugalNaLice(m.lice)).setPosition(m.x, m.z, m.y);
  for (const c of chasti) {
    c.g.applyMatrix4(M);
    if (!c.svoiUv) svetovniUv(c.g);
  }
  return slei(chasti);
}

// Отпечатъкът в плана (за меките сенки под мебелите).
export function otpechatak(m: Mebel): { x0: number; x1: number; y0: number; y1: number } {
  const ns = m.lice === "N" || m.lice === "S";
  const wx = ns ? m.sh : m.d;
  const wy = ns ? m.d : m.sh;
  return { x0: m.x - wx / 2, x1: m.x + wx / 2, y0: m.y - wy / 2, y1: m.y + wy / 2 };
}

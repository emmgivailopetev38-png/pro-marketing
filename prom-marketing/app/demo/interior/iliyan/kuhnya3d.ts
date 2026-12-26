// Кухнята и банята в 3D: модули с цокъл, корпус, фронтове с фуги и дръжки,
// плот 3,8 см, мивка с изрязан плот, котлон, фурна; остров; колони; стенна
// тоалетна с бутон; шкаф с мивка и смесител; огледало; душ с 8 мм стъкло;
// пералня; бойлер. Локални координати: x по ширината (център 0), y нагоре от 0,
// z от гърба (−d/2) към лицето (+d/2).

import * as THREE from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RAZMERI, TAVAN } from "./danni";
import type { Mebel } from "./tipove";
import { Sbor, cilindar, kutiya, tuba, vartene, zavarti, type Chast } from "./geometria";
import type { MatId } from "./materiali3d";
import { stil } from "./stil3d";

export type MebelCtx = {
  // Колко е далеч точка от плана (x, y) от най-близката стена, в метри.
  blizost: (x: number, y: number) => number;
};

const F = 0.018; // дебелина на фронта
const G = 0.0035; // фугата между фронтовете

// Дръжката според стила: скоба на две крачета, дълга тънка релса или топче.
export function drazhka(ch: Chast[], x: number, y: number, z: number, dalzh: number, vert: boolean, mat: MatId = "metalMebeli") {
  const vid = mat === "metalMebeli" ? stil().drazhka : "skoba";
  if (vid === "topche") {
    const st = cilindar(0.006, 0.02, 0, 0, 0, 10);
    zavarti(st, "x", Math.PI / 2);
    st.translate(x, y, z);
    const gl = cilindar(0.016, 0.014, 0, 0, 0, 20, 0.013);
    zavarti(gl, "x", Math.PI / 2);
    gl.translate(x, y, z + 0.02);
    ch.push({ g: st, mat }, { g: gl, mat });
    return;
  }
  const L = vid === "relsa" ? dalzh * 1.25 : dalzh;
  const deb = vid === "relsa" ? 0.008 : 0.012;
  const prat = cilindar(deb / 2, L, 0, -L / 2, 0, 12);
  if (!vert) zavarti(prat, "z", Math.PI / 2);
  prat.translate(x, y, z + 0.028);
  ch.push({ g: prat, mat });
  const k = L / 2 - (vid === "relsa" ? 0.035 : 0.022);
  for (const s of [-1, 1]) {
    const kr = cilindar(deb / 2 - 0.0005, 0.028, 0, 0, 0, 10);
    zavarti(kr, "x", Math.PI / 2);
    kr.translate(vert ? x : x + s * k, vert ? y + s * k : y, z);
    ch.push({ g: kr, mat });
    const roz = cilindar(deb / 2 + 0.003, 0.003, 0, 0, 0, 12);
    zavarti(roz, "x", Math.PI / 2);
    roz.translate(vert ? x : x + s * k, vert ? y + s * k : y, z);
    ch.push({ g: roz, mat });
  }
}

// Едно крило или чело: рамка от фризове с вдлъбната плоча (рамков фронт) или гладко с фаска.
function chelo(ch: Chast[], mat: MatId, a: number, b: number, y0: number, h: number, zLice: number) {
  const w = b - a;
  const cx = (a + b) / 2;
  const R = 0.062;
  if (stil().front !== "ramka" || w < 0.2 || h < 0.2) {
    ch.push({ g: kutiya(w, h, F, cx, y0, zLice - F / 2, 0.0025), mat });
    return;
  }
  ch.push({ g: kutiya(R, h, F, a + R / 2, y0, zLice - F / 2, 0.002), mat });
  ch.push({ g: kutiya(R, h, F, b - R / 2, y0, zLice - F / 2, 0.002), mat });
  ch.push({ g: kutiya(w - 2 * R + 0.002, R, F, cx, y0, zLice - F / 2, 0.002), mat });
  ch.push({ g: kutiya(w - 2 * R + 0.002, R, F, cx, y0 + h - R, zLice - F / 2, 0.002), mat });
  // плочата е 11 мм навътре; по вътрешния ръб на рамката върви тънка фаска (профилът на фрезенката)
  ch.push({ g: kutiya(w - 2 * R + 0.004, h - 2 * R + 0.004, F - 0.011, cx, y0 + R - 0.002, zLice - F / 2 - 0.0055, 0), mat });
  const fs = 0.007;
  ch.push({ g: kutiya(fs, h - 2 * R, F - 0.005, a + R + fs / 2, y0 + R, zLice - F / 2 - 0.0025, 0.003), mat });
  ch.push({ g: kutiya(fs, h - 2 * R, F - 0.005, b - R - fs / 2, y0 + R, zLice - F / 2 - 0.0025, 0.003), mat });
  ch.push({ g: kutiya(w - 2 * R, fs, F - 0.005, cx, y0 + R, zLice - F / 2 - 0.0025, 0.003), mat });
  ch.push({ g: kutiya(w - 2 * R, fs, F - 0.005, cx, y0 + h - R - fs, zLice - F / 2 - 0.0025, 0.003), mat });
}

export type Drazhki = "gore" | "dolu" | "sreda" | "niama";

// Фронтове с фуги: вратички в n колони или чекмеджета по редове (дялове отдолу нагоре).
export function frontove(
  ch: Chast[],
  mat: MatId,
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  zLice: number,
  vid: "vrati" | "chekm",
  n: number,
  drazhki: Drazhki,
  dyalove?: number[],
  yDrazhka?: number,
) {
  const w = x1 - x0;
  const h = y1 - y0;
  ch.push({ g: kutiya(w, h, 0.002, (x0 + x1) / 2, y0, zLice - F - 0.0015, 0), mat: "fuga" });
  if (vid === "vrati") {
    const dw = w / n;
    for (let i = 0; i < n; i++) {
      const a = x0 + i * dw + G / 2;
      const b = x0 + (i + 1) * dw - G / 2;
      chelo(ch, mat, a, b, y0 + G / 2, h - G, zLice);
      if (drazhki === "niama") continue;
      const dalzh = Math.min(0.16, h * 0.3);
      const ot = stil().front === "ramka" ? 0.031 : 0.04;
      const hx = n === 1 ? b - ot : i % 2 === 0 ? b - ot : a + ot;
      const hy = yDrazhka ?? (drazhki === "gore" ? y1 - 0.05 - dalzh / 2 : drazhki === "dolu" ? y0 + 0.05 + dalzh / 2 : (y0 + y1) / 2);
      drazhka(ch, hx, hy + dalzh / 2, zLice, dalzh, true);
    }
  } else {
    const d = dyalove ?? Array.from({ length: n }, () => 1 / n);
    const sum = d.reduce((a, b) => a + b, 0);
    let y = y0;
    for (const dl of d) {
      const dh = (dl / sum) * h;
      chelo(ch, mat, x0 + G / 2, x1 - G / 2, y + G / 2, dh - G, zLice);
      if (drazhki !== "niama") drazhka(ch, (x0 + x1) / 2, stil().front === "ramka" && dh >= 0.2 ? y + dh - 0.031 : y + dh - Math.min(0.045, dh / 2), zLice, Math.min(0.32, w * 0.5), false);
      y += dh;
    }
  }
}

function furnaLice(ch: Chast[], x0: number, x1: number, y0: number, y1: number, zLice: number) {
  const w = x1 - x0;
  const cx = (x0 + x1) / 2;
  ch.push({ g: kutiya(w - G, y1 - y0 - G, 0.02, cx, y0 + G / 2, zLice - 0.01, 0.002), mat: "inox" });
  ch.push({ g: kutiya(w - 0.05, (y1 - y0) * 0.72, 0.004, cx, y0 + 0.03, zLice + 0.001, 0.002), mat: "uredi" });
  ch.push({ g: kutiya(w * 0.5, 0.03, 0.003, cx, y1 - 0.07, zLice + 0.001, 0.001), mat: "ekran" });
  drazhka(ch, cx, y0 + (y1 - y0) * 0.72 + 0.018, zLice + 0.002, w - 0.12, false, "inox");
}

function smesitelKuhnya(ch: Chast[], x: number, y: number, z: number) {
  ch.push({ g: cilindar(0.026, 0.03, x, y, z, 24), mat: "metalSmesitel" });
  ch.push({ g: cilindar(0.018, 0.24, x, y + 0.03, z, 20), mat: "metalSmesitel" });
  ch.push({
    g: tuba(
      [
        [x, y + 0.25, z],
        [x, y + 0.33, z + 0.04],
        [x, y + 0.31, z + 0.16],
        [x, y + 0.22, z + 0.2],
      ],
      0.011,
    ),
    mat: "metalSmesitel",
  });
  ch.push({ g: kutiya(0.012, 0.012, 0.075, x + 0.03, y + 0.2, z - 0.01, 0.004), mat: "metalSmesitel" });
}

// ───────── кухня ─────────

export function kuhnyaDolen(m: Mebel): Chast[] {
  const ch: Chast[] = [];
  const { sh, d, v } = m;
  const pv = m.podvid ?? "shkaf";
  if (pv === "hladilnik" || pv === "kolonaFurna") return kolona(m);
  const plotMat: MatId = m.mat2 ?? "plot";
  const cok = Math.min(RAZMERI.cokal, v * 0.2);
  const pt = RAZMERI.plot;
  const gore = v - pt;
  const zL = d / 2;
  ch.push({ g: kutiya(sh, cok, d - 0.06, 0, 0, -0.03, 0), mat: m.mat });
  ch.push({ g: kutiya(sh - 0.002, gore - cok, d - F - 0.002, 0, cok, -F / 2, 0.001), mat: "korpus" });
  const y0 = cok + 0.002;
  const y1 = gore - 0.002;
  const x0 = -sh / 2;
  const x1 = sh / 2;
  if (pv === "chekmedzheta") frontove(ch, m.mat, x0, x1, y0, y1, zL, "chekm", 3, "gore", [0.36, 0.36, 0.28]);
  else if (pv === "kotlon") frontove(ch, m.mat, x0, x1, y0, y1, zL, "chekm", 2, "gore", [0.66, 0.34]);
  else if (pv === "furna") {
    const fy = Math.max(y0 + 0.1, y1 - 0.6);
    frontove(ch, m.mat, x0, x1, y0, fy, zL, "chekm", 1, "gore");
    furnaLice(ch, x0, x1, fy, y1, zL);
  } else frontove(ch, m.mat, x0, x1, y0, y1, zL, "vrati", (pv === "mivka" || pv === "shkaf") && sh > 0.6 ? 2 : 1, "gore");

  const zp0 = -d / 2;
  const zp1 = d / 2 + 0.02;
  if (pv === "mivka") {
    const sw = Math.min(sh - 0.16, 0.56);
    const sd = 0.42;
    const zc = 0.03;
    const a = zc - sd / 2;
    const b = zc + sd / 2;
    ch.push({ g: kutiya((sh - sw) / 2, pt, zp1 - zp0, -(sh + sw) / 4, gore, (zp0 + zp1) / 2, 0), mat: plotMat });
    ch.push({ g: kutiya((sh - sw) / 2, pt, zp1 - zp0, (sh + sw) / 4, gore, (zp0 + zp1) / 2, 0), mat: plotMat });
    ch.push({ g: kutiya(sw, pt, a - zp0, 0, gore, (zp0 + a) / 2, 0), mat: plotMat });
    ch.push({ g: kutiya(sw, pt, zp1 - b, 0, gore, (b + zp1) / 2, 0), mat: plotMat });
    // коритото: лицата гледат навътре
    const s = new Sbor();
    const dn = v - 0.19;
    const X0 = -sw / 2;
    const X1 = sw / 2;
    s.quad([X0, dn, a], [X1, dn, a], [X1, dn, b], [X0, dn, b], [0, 1, 0]);
    s.quad([X0, dn, a], [X1, dn, a], [X1, v, a], [X0, v, a], [0, 0, 1]);
    s.quad([X0, dn, b], [X1, dn, b], [X1, v, b], [X0, v, b], [0, 0, -1]);
    s.quad([X0, dn, a], [X0, dn, b], [X0, v, b], [X0, v, a], [1, 0, 0]);
    s.quad([X1, dn, a], [X1, dn, b], [X1, v, b], [X1, v, a], [-1, 0, 0]);
    ch.push({ g: s.geometria(), mat: "granit" });
    ch.push({ g: cilindar(0.035, 0.003, 0, dn, zc, 24), mat: "inox" });
    smesitelKuhnya(ch, 0, v, a - 0.05);
  } else {
    ch.push({ g: kutiya(sh, pt, zp1 - zp0, 0, gore, (zp0 + zp1) / 2, 0), mat: plotMat });
  }
  if (pv === "kotlon") {
    const g = new THREE.BoxGeometry(Math.min(0.58, sh - 0.04), 0.006, 0.51);
    g.translate(0, v + 0.003, 0.0);
    ch.push({ g, mat: "kotlon", svoiUv: true });
  }
  // гръб между плота и горните шкафове, от материала на плота
  ch.push({ g: kutiya(sh, RAZMERI.gorniNadPlota, 0.012, 0, v, -d / 2 + 0.006, 0), mat: plotMat });
  return ch;
}

export function kuhnyaGoren(m: Mebel): Chast[] {
  const ch: Chast[] = [];
  const { sh, d, v } = m;
  const pv = m.podvid ?? "shkaf";
  if (pv === "nishto") return ch;
  const zL = d / 2;
  ch.push({ g: kutiya(sh - 0.002, v, d - F - 0.002, 0, 0, -F / 2, 0.001), mat: "korpus" });
  const x0 = -sh / 2;
  const x1 = sh / 2;
  if (pv === "absorbator") {
    frontove(ch, m.mat, x0, x1, 0.075, v, zL, "vrati", 1, "niama");
    // абсорбаторът: изтеглящ се инокс панел с решетка и бутони
    ch.push({ g: kutiya(sh - 0.006, 0.062, 0.06, 0, 0.006, zL - 0.02, 0.003), mat: "inox" });
    ch.push({ g: kutiya(sh - 0.02, 0.018, d + 0.1, 0, -0.012, 0.05, 0.004), mat: "inox" });
    ch.push({ g: kutiya(sh - 0.12, 0.003, d - 0.08, 0, -0.014, 0.04, 0), mat: "cherno" });
    for (const bx of [-0.06, 0, 0.06]) ch.push({ g: kutiya(0.018, 0.008, 0.004, bx, 0.028, zL + 0.012, 0.002), mat: "ekran" });
  } else if (pv === "mikrovalnova") {
    const mh = Math.min(0.39, v * 0.55);
    ch.push({ g: kutiya(sh - G, mh - G, 0.02, 0, G / 2, zL - 0.01, 0.002), mat: "inox" });
    ch.push({ g: kutiya(sh * 0.62, mh * 0.66, 0.004, -sh * 0.1, mh * 0.17, zL + 0.001, 0.002), mat: "ekran" });
    ch.push({ g: kutiya(sh * 0.16, mh * 0.5, 0.003, sh * 0.34, mh * 0.25, zL + 0.001, 0.001), mat: "ekran" });
    frontove(ch, m.mat, x0, x1, mh, v, zL, "vrati", 1, "dolu");
  } else frontove(ch, m.mat, x0, x1, 0, v, zL, "vrati", sh > 0.6 ? 2 : 1, "dolu");
  // LED лента под шкафа: свети надолу към плота
  if (pv !== "absorbator") ch.push({ g: kutiya(sh - 0.06, 0.006, 0.014, 0, -0.006, zL - 0.07, 0), mat: "led" });
  return ch;
}

export function kolona(m: Mebel): Chast[] {
  const ch: Chast[] = [];
  const { sh, d, v } = m;
  const pv = m.podvid ?? "hladilnik";
  const cok = RAZMERI.cokal;
  const zL = d / 2;
  ch.push({ g: kutiya(sh, cok, d - 0.06, 0, 0, -0.03, 0), mat: m.mat });
  ch.push({ g: kutiya(sh - 0.002, v - cok, d - F - 0.002, 0, cok, -F / 2, 0.001), mat: "korpus" });
  const x0 = -sh / 2;
  const x1 = sh / 2;
  if (pv === "kolonaFurna") {
    const f0 = 0.82;
    const f1 = f0 + 0.6;
    frontove(ch, m.mat, x0, x1, cok + 0.002, f0, zL, "chekm", 2, "gore");
    furnaLice(ch, x0, x1, f0, f1, zL);
    frontove(ch, m.mat, x0, x1, f1, v, zL, "vrati", 1, "dolu");
  } else {
    const r = cok + (v - cok) * 0.64;
    frontove(ch, m.mat, x0, x1, cok + 0.002, r, zL, "vrati", 1, "gore");
    frontove(ch, m.mat, x0, x1, r, v, zL, "vrati", 1, "dolu");
  }
  return ch;
}

export function ostrov(m: Mebel): Chast[] {
  const ch: Chast[] = [];
  const { sh, d, v } = m;
  const plotMat: MatId = m.mat2 ?? "plot";
  const pt = RAZMERI.plot;
  const cok = RAZMERI.cokal;
  const gore = v - pt;
  const nadvis = d >= 0.85 ? 0.28 : 0;
  const kd = d - nadvis; // дълбочина на корпуса
  const kz = d / 2 - kd / 2; // центърът му (откъм лицето)
  ch.push({ g: kutiya(sh - 0.08, cok, kd - 0.1, 0, 0, kz, 0), mat: m.mat });
  ch.push({ g: kutiya(sh - 0.04, gore - cok, kd - F - 0.02, 0, cok, kz - F / 2, 0.001), mat: "korpus" });
  // страници и гръб от фронтовия материал
  for (const s of [-1, 1]) ch.push({ g: kutiya(0.02, gore, kd, s * (sh / 2 - 0.01), 0, kz, 0.002), mat: m.mat });
  ch.push({ g: kutiya(sh - 0.04, gore - cok, 0.018, 0, cok, d / 2 - kd + 0.009, 0.002), mat: m.mat });
  const n = Math.max(1, Math.round((sh - 0.04) / 0.6));
  const w = (sh - 0.04) / n;
  for (let i = 0; i < n; i++) {
    const a = -sh / 2 + 0.02 + i * w;
    if (i % 2 === 0) frontove(ch, m.mat, a, a + w, cok + 0.002, gore - 0.002, d / 2, "chekm", 3, "gore", [0.36, 0.36, 0.28]);
    else frontove(ch, m.mat, a, a + w, cok + 0.002, gore - 0.002, d / 2, "vrati", 1, "gore");
  }
  ch.push({ g: kutiya(sh, pt, d, 0, gore, 0, 0), mat: plotMat });
  return ch;
}

// ───────── баня ─────────

function lokalnoKamPlan(m: Mebel, lx: number, lz: number): [number, number] {
  const t = ugalNaLice(m.lice);
  return [m.x + lx * Math.cos(t) + lz * Math.sin(t), m.y - lx * Math.sin(t) + lz * Math.cos(t)];
}

export function ugalNaLice(l: Mebel["lice"]): number {
  return l === "S" ? 0 : l === "N" ? Math.PI : l === "E" ? Math.PI / 2 : -Math.PI / 2;
}

export function toaletna(m: Mebel): Chast[] {
  const ch: Chast[] = [];
  const { sh, d } = m;
  const sedalka = m.z + m.v >= 0.35 && m.z + m.v <= 0.52 ? m.v : Math.max(0.3, 0.42 - m.z);
  const D = Math.min(d, 0.56);
  const zb = -d / 2;
  const tyalo = kutiya(sh - 0.01, 0.3, D - 0.04, 0, sedalka - 0.335, zb + (D - 0.04) / 2, 0.11, 4);
  // стеснява се надолу като истинска стенна тоалетна
  const p = tyalo.getAttribute("position");
  const yc = sedalka - 0.185;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    if (y < yc) {
      const k = 1 - 0.26 * Math.min(1, (yc - y) / 0.15);
      p.setX(i, p.getX(i) * k);
      p.setZ(i, zb + (p.getZ(i) - zb) * (0.85 + 0.15 * k));
    }
  }
  tyalo.deleteAttribute("normal");
  tyalo.deleteAttribute("uv");
  const gladko = mergeVertices(tyalo, 1e-4);
  tyalo.dispose();
  gladko.computeVertexNormals();
  ch.push({ g: gladko, mat: "keramika" });
  ch.push({ g: kutiya(sh - 0.004, 0.032, D - 0.05, 0, sedalka - 0.035, zb + (D - 0.05) / 2 + 0.01, 0.015, 3), mat: "keramika" });
  // бутонът на структурата за вграждане, на стената над тоалетната
  const yb = 1.0 - m.z;
  ch.push({ g: kutiya(0.25, 0.165, 0.008, 0, yb, zb + 0.004, 0.003), mat: "metalSmesitel" });
  for (const s of [-1, 1]) ch.push({ g: kutiya(0.105, 0.125, 0.006, s * 0.059, yb + 0.02, zb + 0.011, 0.004), mat: "metalSmesitel" });
  return ch;
}

export function mivkaBanya(m: Mebel): Chast[] {
  const ch: Chast[] = [];
  const { sh, d, v } = m;
  const naStena = m.z < 0.1 && v > 0.6;
  const yd = naStena ? v - 0.5 : 0;
  const yg = v - 0.03;
  ch.push({ g: kutiya(sh, yg - yd, d - F - 0.002, 0, yd, -F / 2, 0.002), mat: "korpus" });
  frontove(ch, m.mat, -sh / 2, sh / 2, yd, yg, d / 2, "chekm", 2, "gore", [0.55, 0.45]);
  ch.push({ g: kutiya(sh + 0.004, 0.03, d + 0.004, 0, yg, 0, 0.004), mat: m.mat2 ?? m.mat });
  const rx = Math.min(sh * 0.33, 0.24);
  const rz = Math.min(d * 0.38, 0.18);
  const zc = 0.02;
  const kupa = vartene(
    [
      [0.001, 0],
      [0.62, 0],
      [0.9, 0.045],
      [0.99, 0.11],
      [1.0, 0.125],
      [0.95, 0.128],
      [0.9, 0.085],
      [0.62, 0.032],
      [0.001, 0.022],
    ],
    48,
  );
  kupa.scale(rx, 1, rz);
  kupa.translate(0, v, zc);
  ch.push({ g: kupa, mat: "keramika", svoiUv: true });
  ch.push({ g: cilindar(0.022, 0.003, 0, v + 0.022, zc, 20), mat: "metalSmesitel" });
  const zm = Math.max(-d / 2 + 0.05, zc - rz - 0.04);
  ch.push({ g: cilindar(0.024, 0.012, 0, v, zm, 24), mat: "metalSmesitel" });
  ch.push({ g: cilindar(0.018, 0.29, 0, v + 0.012, zm, 20), mat: "metalSmesitel" });
  ch.push({
    g: tuba(
      [
        [0, v + 0.28, zm],
        [0, v + 0.3, zm + 0.05],
        [0, v + 0.285, zm + 0.13],
      ],
      0.01,
      12,
    ),
    mat: "metalSmesitel",
  });
  ch.push({ g: kutiya(0.012, 0.012, 0.075, 0, v + 0.29, zm - 0.04, 0.005), mat: "metalSmesitel" });
  return ch;
}

// Огледало с LED подсветка зад ръба: светла рамка + сияние по стената.
export function ogledalo(m: Mebel): Chast[] {
  const { sh, d, v } = m;
  const zb = -d / 2;
  const ch: Chast[] = [
    { g: kutiya(sh - 0.04, v - 0.04, 0.02, 0, 0.02, zb + 0.01, 0), mat: "cherno" },
    { g: kutiya(sh + 0.036, v + 0.036, 0.012, 0, -0.018, zb + 0.012, 0.006), mat: "led" },
    { g: kutiya(sh, v, 0.006, 0, 0, zb + 0.023, 0.003), mat: "ogledalo" },
  ];
  const sb = new Sbor();
  const o = 0.34;
  sb.quad([-sh / 2 - o, -o, zb + 0.003], [sh / 2 + o, -o, zb + 0.003], [sh / 2 + o, v + o, zb + 0.003], [-sh / 2 - o, v + o, zb + 0.003], [0, 0, 1], [0, 0, 0], [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
  ]);
  const sg = sb.geometria();
  ch.push({ g: sg, mat: "petno", svoiUv: true }, { g: sg.clone(), mat: "petno", svoiUv: true });
  return ch;
}

export function dush(m: Mebel, ctx: MebelCtx): Chast[] {
  const ch: Chast[] = [];
  const { sh, d } = m;
  const zb = -d / 2;
  ch.push({ g: kutiya(sh, 0.035, d, 0, 0, 0, 0.012, 2), mat: "keramika" });
  // линеен сифон: инокс рамка с тъмни процепи
  const sw = Math.min(0.6, sh - 0.3);
  ch.push({ g: kutiya(sw, 0.003, 0.07, 0, 0.035, zb + 0.12, 0), mat: "inox" });
  for (let i = 0; i < 9; i++) ch.push({ g: kutiya(sw / 12, 0.0005, 0.05, -sw / 2 + (sw * (i + 0.5)) / 9, 0.038, zb + 0.12, 0), mat: "cherno" });
  // стъкленият панел стои откъм по-близката до стена страна
  const [lx, ly] = lokalnoKamPlan(m, -sh / 2, d / 2);
  const [dx, dy] = lokalnoKamPlan(m, sh / 2, d / 2);
  const otLyavo = ctx.blizost(lx, ly) <= ctx.blizost(dx, dy);
  const Lg = sh >= 1.15 ? 0.9 : Math.min(0.7, sh - 0.15);
  const zs = d / 2 - 0.03;
  const xs = otLyavo ? -sh / 2 + Lg / 2 : sh / 2 - Lg / 2;
  const xStena = otLyavo ? -sh / 2 + 0.01 : sh / 2 - 0.01;
  const xSvoboden = otLyavo ? -sh / 2 + Lg : sh / 2 - Lg;
  ch.push({ g: kutiya(Lg, 2.0, 0.008, xs, 0.035, zs, 0), mat: "staklo" });
  ch.push({ g: kutiya(0.02, 2.0, 0.03, xStena, 0.035, zs, 0.002), mat: "metalSmesitel" });
  // обковът: две стъклодържачи долу и кърпа на релса отвън
  for (const fx of [0.25, 0.75]) ch.push({ g: kutiya(0.045, 0.03, 0.03, xs - Lg / 2 + Lg * fx, 0.035, zs, 0.003), mat: "metalSmesitel" });
  ch.push({ g: cilindar(0.007, Lg * 0.6, 0, 0, 0, 10), mat: "metalSmesitel" });
  zavarti(ch[ch.length - 1].g, "z", Math.PI / 2).translate(xs + Lg * 0.3, 1.0, zs + 0.045);
  for (const kz of [0, 0.02]) ch.push({ g: kutiya(Lg * 0.42, 0.42 - kz * 4, 0.012, xs, 0.59 + kz * 4, zs + 0.039 + kz, 0.005, 2), mat: "vazglavnici" });
  ch.push({ g: kutiya(0.014, 0.014, d - 0.04, xSvoboden + (otLyavo ? -0.12 : 0.12), 1.99, 0.0, 0.004), mat: "metalSmesitel" });
  // душ системата на задната стена
  const xd = otLyavo ? sh * 0.12 : -sh * 0.12;
  ch.push({ g: kutiya(0.3, 0.07, 0.055, xd, 1.05, zb + 0.028, 0.012), mat: "metalSmesitel" });
  ch.push({ g: cilindar(0.012, 0.95, xd, 1.12, zb + 0.05, 16), mat: "metalSmesitel" });
  ch.push({ g: kutiya(0.022, 0.022, 0.33, xd, 2.06, zb + 0.05 + 0.165, 0.006), mat: "metalSmesitel" });
  ch.push({ g: cilindar(0.13, 0.012, xd, 2.04, zb + 0.35, 40), mat: "metalSmesitel" });
  ch.push({ g: cilindar(0.022, 0.24, xd + 0.2, 1.15, zb + 0.06, 16), mat: "metalSmesitel" });
  // ниша за шампоаните с топла LED лента отгоре (както на неговите рендери)
  const nW = Math.min(0.5, sh * 0.4);
  const nx = -xd;
  const nD = 0.07;
  const ny = 1.22;
  const nH = 0.3;
  const nz = zb + nD / 2;
  ch.push({ g: kutiya(nW, 0.02, nD, nx, ny - 0.02, nz, 0.002), mat: "plochkiStena" });
  ch.push({ g: kutiya(nW, 0.02, nD, nx, ny + nH, nz, 0.002), mat: "plochkiStena" });
  ch.push({ g: kutiya(0.02, nH + 0.04, nD, nx - nW / 2 - 0.01, ny - 0.02, nz, 0.002), mat: "plochkiStena" });
  ch.push({ g: kutiya(0.02, nH + 0.04, nD, nx + nW / 2 + 0.01, ny - 0.02, nz, 0.002), mat: "plochkiStena" });
  ch.push({ g: kutiya(nW - 0.02, 0.008, 0.012, nx, ny + nH - 0.008, zb + nD - 0.015, 0), mat: "krushka" });
  return ch;
}

export function peralnya(m: Mebel): Chast[] {
  const ch: Chast[] = [];
  const { sh, d, v } = m;
  const zL = d / 2;
  ch.push({ g: kutiya(sh - 0.004, v, d - 0.004, 0, 0, 0, 0.012, 2), mat: "bialaTehnika" });
  ch.push({ g: kutiya(0.13, 0.035, 0.004, 0.1, v - 0.085, zL, 0.002), mat: "ekran" });
  ch.push({ g: zavarti(cilindar(0.028, 0.02, -0.17, 0, 0, 24), "x", Math.PI / 2).translate(0, v - 0.068, zL), mat: "inox" });
  ch.push({ g: kutiya(0.16, 0.05, 0.004, -sh / 2 + 0.11, v - 0.09, zL, 0.002), mat: "fuga" });
  const yv = v * 0.47;
  ch.push({ g: zavarti(cilindar(0.205, 0.03, 0, 0, 0, 48), "x", Math.PI / 2).translate(0, yv, zL), mat: "bialaTehnika" });
  ch.push({ g: zavarti(cilindar(0.15, 0.045, 0, 0, 0, 48), "x", Math.PI / 2).translate(0, yv, zL + 0.005), mat: "tamnoStaklo" });
  const tor = new THREE.TorusGeometry(0.182, 0.011, 10, 48);
  tor.translate(0, yv, zL + 0.032);
  ch.push({ g: tor, mat: "inox" });
  return ch;
}

export function boiler(m: Mebel): Chast[] {
  const ch: Chast[] = [];
  const { d, v } = m;
  const r = Math.min(RAZMERI.boiler.r, m.sh / 2, d / 2);
  const zc = -d / 2 + r;
  const tyalo = vartene(
    [
      [0.001, 0],
      [r * 0.75, 0.004],
      [r - 0.012, 0.03],
      [r, 0.08],
      [r, v - 0.08],
      [r - 0.012, v - 0.03],
      [r * 0.75, v - 0.004],
      [0.001, v],
    ],
    48,
  );
  tyalo.translate(0, 0, zc);
  ch.push({ g: tyalo, mat: "bialaTehnika", svoiUv: true });
  ch.push({ g: zavarti(cilindar(0.032, 0.012, 0, 0, 0, 24), "x", Math.PI / 2).translate(0, v * 0.32, zc + r + 0.004), mat: "inox" });
  for (const s of [-1, 1]) ch.push({ g: cilindar(0.011, 0.26, s * 0.06, -0.26, zc, 12), mat: "inox" });
  return ch;
}

export function lampaVisyashta(m: Mebel): Chast[] {
  const ch: Chast[] = [];
  const R = Math.max(0.1, Math.min(m.sh, m.d) / 2);
  const H = m.v > 0.05 && m.v < 0.6 ? m.v : 0.26;
  const profil: [number, number][] = [
    [R, 0],
    [R * 0.97, H * 0.22],
    [R * 0.84, H * 0.58],
    [R * 0.52, H * 0.88],
    [0.03, H],
  ];
  ch.push({ g: vartene(profil, 48), mat: m.mat, svoiUv: true });
  ch.push({ g: vartene(profil.map(([r, y]) => [r * 0.985, y - 0.003] as [number, number]).reverse(), 48), mat: "pervaz", svoiUv: true });
  const s = new THREE.SphereGeometry(0.045, 16, 12);
  s.translate(0, H * 0.42, 0);
  ch.push({ g: s, mat: "krushka", svoiUv: true });
  const kabel = Math.max(0.05, TAVAN - m.z - H);
  ch.push({ g: cilindar(0.003, kabel, 0, H, 0, 6), mat: "cherno" });
  ch.push({ g: cilindar(0.055, 0.025, 0, H + kabel - 0.025, 0, 24), mat: m.mat });
  return ch;
}

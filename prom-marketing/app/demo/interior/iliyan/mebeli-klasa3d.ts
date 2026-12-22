// Мебелите като предмети (над основните в mebeli3d.ts): диван с кантове,
// крачета и одеяло; легло с капитонирана табла и гънки по завивката; камина
// по чертежа с каменна облицовка, огнище, огън и ТВ ниша с LED; стол с
// тапицирана седалка. Локални координати като в mebeli3d.ts.

import * as THREE from "three";
import { TAVAN } from "./danni";
import type { Mebel } from "./tipove";
import { cilindar, kutiya, zavarti, type Chast } from "./geometria";
import type { MatId } from "./materiali3d";
import { stil } from "./stil3d";
import { plamaci } from "./ogan3d";

// ───────── диван ─────────

export function divanDetaili(ch: Chast[], m: Mebel) {
  const { sh, d } = m;
  const armW = 0.17;
    const wi = sh - 2 * armW;
  const n = wi > 1.5 ? 3 : 2;
  const cw = wi / n;
  // кантът: тънка ивица по средата на всяка седалка и по подлакътниците
  for (let i = 0; i < n; i++) {
    const x = -wi / 2 + cw * (i + 0.5);
    // кантът по предния ръб на седалката
    ch.push({ g: zavarti(cilindar(0.006, cw - 0.03, 0, -(cw - 0.03) / 2, 0, 8), "z", Math.PI / 2, [0, 0, 0]).translate(x, 0.374, d / 2 - 0.012), mat: m.mat });
  }
  for (const s of [-1, 1]) ch.push({ g: kutiya(armW + 0.006, 0.007, d + 0.006, s * (sh / 2 - armW / 2), 0.5, 0, 0.0035, 1), mat: m.mat });
  // цокълна рамка под седалката + конусни дървени крачета
  ch.push({ g: kutiya(sh - 0.05, 0.03, d - 0.05, 0, 0.065, 0, 0.004, 1), mat: "vrata" });
  // сгънато одеяло на края на седалката: следа от живот
  const xo = wi / 2 - 0.24;
  ch.push({ g: kutiya(0.36, 0.045, 0.3, xo, 0.452, d / 2 - 0.2, 0.02, 3), mat: "zavivka" });
  ch.push({ g: kutiya(0.36, 0.02, 0.3, xo + 0.004, 0.494, d / 2 - 0.204, 0.01, 2), mat: "zavivka" });
}

export function divanKraka(ch: Chast[], m: Mebel, krak: MatId) {
  const { sh, d } = m;
  const kozha = stil().divan === "kozha";
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      const x = sx * (sh / 2 - 0.09);
      const z = sz * (d / 2 - 0.09);
      if (kozha) ch.push({ g: cilindar(0.016, 0.07, x, 0, z, 12, 0.026), mat: "vrata" });
      else ch.push({ g: cilindar(0.018, 0.08, x, 0, z, 12), mat: krak });
    }
}

// ───────── легло ─────────

// Капитонирана табла на вертикални канали (както на рендерите на клиента).
export function tablaKanali(ch: Chast[], sh: number, tabla: number, zb: number) {
  const W = sh + 0.1;
  const n = Math.max(6, Math.round(W / 0.145));
  const w = W / n;
  ch.push({ g: kutiya(W + 0.02, tabla - 0.04, 0.05, 0, 0.04, zb + 0.025, 0.006, 1), mat: "tapiceria" });
  for (let i = 0; i < n; i++) ch.push({ g: kutiya(w - 0.004, tabla - 0.1, 0.075, -W / 2 + w * (i + 0.5), 0.09, zb + 0.07, 0.034, 3), mat: "tapiceria" });
}

export function legloDetaili(ch: Chast[], m: Mebel, tekstil: MatId) {
  const { sh, d } = m;
  const zKrak = d / 2 - 0.01;
  // меки гънки по завивката
  for (const [z, ug, dl] of [
    [0.1, 0.07, 0.82],
    [0.42, -0.05, 0.9],
    [0.68, 0.09, 0.7],
  ] as const) {
    const g = kutiya(sh * dl, 0.032, 0.09, 0, 0.515, zKrak - 1.3 + z, 0.016, 2);
    ch.push({ g: zavarti(g, "y", ug, [0, 0, zKrak - 1.3 + z]), mat: tekstil });
  }
  // покривало в долния край, спуснато от двете страни
  const zp = zKrak - 0.36;
  ch.push({ g: kutiya(sh + 0.03, 0.028, 0.52, 0, 0.538, zp, 0.014, 2), mat: "zavesi" });
  for (const s of [-1, 1]) ch.push({ g: kutiya(0.022, 0.3, 0.52, s * (sh / 2 + 0.014), 0.262, zp, 0.011, 2), mat: "zavesi" });
}

// ───────── стол ─────────

// Тапициран трапезен стол: мека седалка, висока облегалка с кант, тъмни конусни крака.
export function stolTapiciran(m: Mebel): Chast[] {
  const ch: Chast[] = [];
  const { sh, d } = m;
  const zb = -d / 2;
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      const g = cilindar(0.014, 0.4, sx * (sh / 2 - 0.045), 0, sz * (d / 2 - 0.06), 10, 0.022);
      ch.push({ g: sz < 0 ? zavarti(g, "x", 0.05, [0, 0.4, sz * (d / 2 - 0.06)]) : g, mat: "vrata" });
    }
  ch.push({ g: kutiya(sh - 0.03, 0.05, d - 0.07, 0, 0.385, 0.02, 0.006, 1), mat: "vrata" });
  ch.push({ g: kutiya(sh - 0.01, 0.075, d - 0.05, 0, 0.425, 0.025, 0.035, 4), mat: "tapiceria" });
  const zg = zb + 0.07;
  const obl = kutiya(sh - 0.02, 0.5, 0.085, 0, 0.44, zg, 0.04, 4);
  ch.push({ g: zavarti(obl, "x", -0.11, [0, 0.44, zg]), mat: "tapiceria" });
  const kant = kutiya(sh - 0.012, 0.5, 0.008, 0, 0.44, zg - 0.002, 0.004, 1);
  ch.push({ g: zavarti(kant, "x", -0.11, [0, 0.44, zg]), mat: "tapiceria" });
  return ch;
}

// Три стъклени пендела в редица над масата (вместо един купол).
export function pendeliStaklo(m: Mebel): Chast[] {
  const ch: Chast[] = [];
  const gore = TAVAN - m.z;
  ch.push({ g: kutiya(Math.min(0.9, m.sh), 0.02, 0.07, 0, gore - 0.02, 0, 0.004), mat: "metalMebeli", svoiUv: true });
  for (const [x, dy] of [
    [-0.3, 0.0],
    [0, -0.12],
    [0.3, 0.06],
  ] as const) {
    const y = 0.02 + dy + 0.12;
    ch.push({ g: cilindar(0.003, gore - 0.02 - (y + 0.26), x, y + 0.26, 0, 6), mat: "cherno", svoiUv: true });
    ch.push({ g: cilindar(0.02, 0.06, x, y + 0.2, 0, 14), mat: "metalMebeli", svoiUv: true });
    const g = new THREE.CylinderGeometry(0.06, 0.075, 0.22, 28, 1, true);
    g.translate(x, y + 0.11, 0);
    ch.push({ g, mat: "staklo", svoiUv: true });
    ch.push({ g: cilindar(0.062, 0.008, x, y + 0.215, 0, 28), mat: "metalMebeli", svoiUv: true });
    ch.push({ g: cilindar(0.011, 0.05, x, y + 0.1, 0, 10), mat: "krushka", svoiUv: true });
  }
  return ch;
}

// ───────── камина ─────────

export function kamina(m: Mebel): Chast[] {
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
  // Частите по диагоналното лице: x по лицето, z навън от него.
  const D = (g: THREE.BufferGeometry, mat: MatId, cx = 0, cz = 0) => {
    zavarti(g, "y", -Math.PI / 4);
    g.translate(cx, 0, cz);
    ch.push({ g, mat });
  };
  const KU = 0.72; // коминното тяло нагоре е по-тясно
  ch.push({ g: tri(1, 0, m.v), mat: "oblicovka" });
  ch.push({ g: tri(KU, m.v, TAVAN - m.v - 0.002), mat: "boyaStena" });
  // огнището: каменна рамка, която излиза пред лицето, тъмна вътрешност, цепеници, жар и огън
  const ow = 0.68;
  const oh = 0.46;
  const oy = 0.2;
  D(kutiya(1.5, 0.05, 0.4, 0, 0, 0.17, 0.006), "granit");
  D(kutiya(ow, oh, 0.012, 0, oy, 0.004, 0), "cherno");
  for (const s of [-1, 1]) D(kutiya(0.15, oh + oy - 0.05, 0.11, s * (ow / 2 + 0.075), 0.05, 0.055, 0.008), "oblicovka");
  D(kutiya(ow + 0.3, 0.16, 0.11, 0, oy + oh, 0.055, 0.008), "oblicovka");
  D(kutiya(ow, oy - 0.05, 0.1, 0, 0.05, 0.05, 0.004), "oblicovka");
  D(kutiya(ow * 0.62, 0.035, 0.07, 0, oy, 0.05, 0.015, 2), "zhar");
  const tsepenitsa = (len: number, x: number, y: number, z: number, ug: number) => {
    const g = cilindar(0.034, len, 0, -len / 2, 0, 9);
    zavarti(g, "z", Math.PI / 2);
    zavarti(g, "y", ug);
    g.translate(x, y, z);
    D(g, "vrata");
  };
  tsepenitsa(0.44, 0, oy + 0.06, 0.045, 0.12);
  tsepenitsa(0.4, -0.02, oy + 0.065, 0.085, -0.2);
  tsepenitsa(0.36, 0.01, oy + 0.125, 0.06, 0.05);
  // пламъците: няколко тънки езика един в друг (отвън оранжево, вътре по-светло)
  for (const [x, h, z, r] of [
    [-0.15, 0.17, 0.05, 0.05],
    [-0.07, 0.27, 0.065, 0.06],
    [-0.065, 0.16, 0.07, 0.032],
    [0.03, 0.31, 0.055, 0.065],
    [0.035, 0.19, 0.06, 0.034],
    [0.12, 0.22, 0.07, 0.055],
    [0.125, 0.12, 0.074, 0.03],
    [0.19, 0.13, 0.055, 0.04],
  ] as const) {
    // жарта под пламъка: малки светещи буци между цепениците
    D(kutiya(r * 1.3, r * 0.7, r, x, oy + 0.035, z + 0.02, r * 0.3, 2), "zhar");
    void h;
  }
  for (const g of plamaci(ow * 0.7, oy + 0.05, 0.06)) {
    zavarti(g, "y", -Math.PI / 4);
    ch.push({ g, mat: "plamak", svoiUv: true });
  }
  // гредата (полицата) над огнището
  D(kutiya(1.62, 0.07, 0.22, 0, m.v, 0.1, 0.008), "vrata");
  D(kutiya(0.09, 0.16, 0.09, -0.5, m.v + 0.07, 0.11, 0.03, 3), "keramika");
  D(kutiya(0.2, 0.03, 0.14, 0.45, m.v + 0.07, 0.11, 0.004), "zavesi");
  D(kutiya(0.18, 0.026, 0.13, 0.46, m.v + 0.1, 0.11, 0.004), "vazglavnici");
  // ТВ ниша над камината: тъмен панел, екран и скрита LED лента отгоре и отдолу
  const cx = sh / 2 - (KU / 2) * sh;
  const cz = -(d / 2 - (KU / 2) * d);
  const ty = m.v + 0.3;
  D(kutiya(1.14, 0.7, 0.025, 0, ty, 0.0125, 0.004), "vrata", cx, cz);
  D(kutiya(1.1, 0.008, 0.012, 0, ty - 0.012, 0.012, 0), "led", cx, cz);
  D(kutiya(1.1, 0.008, 0.012, 0, ty + 0.704, 0.012, 0), "led", cx, cz);
  D(kutiya(0.98, 0.565, 0.03, 0, ty + 0.07, 0.04, 0.005), "cherno", cx, cz);
  D(kutiya(0.966, 0.551, 0.002, 0, ty + 0.077, 0.056, 0), "ekran", cx, cz);
  return ch;
}

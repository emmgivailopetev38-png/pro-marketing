// Навън: поляната, панорамата зад прозорците (небе и дървета), верандата с
// дъсчен под, колони и парапет, и плочата пред входа. Вижда се през
// прозорците по време на разходката и в началото, когато влизаш в къщата.

import * as THREE from "three";
import { KASHTA, VERANDA } from "./danni";
import { svetovniUv, type Chast } from "./geometria";
import { kb } from "./detaili3d";
import { darvetaPrasten, kupol } from "./fon3d";

export function postroiOkolnost(): Chast[] {
  const ch: Chast[] = [];
  const cx = (KASHTA.x0 + KASHTA.x1) / 2;
  const cz = (KASHTA.y0 + KASHTA.y1) / 2;
  const tr = new THREE.PlaneGeometry(120, 120, 80, 80);
  tr.rotateX(-Math.PI / 2);
  tr.translate(cx, -0.06, cz);
  svetovniUv(tr);
  // тонът на тревата се мени на петна (по-сочно и по-сухо)
  const tp = tr.getAttribute("position");
  const tc = new Float32Array(tp.count * 3);
  for (let i = 0; i < tp.count; i++) {
    const x = tp.getX(i);
    const z = tp.getZ(i);
    const sh = Math.sin(x * 0.9 + 1.3) * Math.sin(z * 0.7 + 0.4) + 0.6 * Math.sin(x * 0.31 - z * 0.43) + 0.4 * Math.sin(x * 2.3 + z * 1.9);
    const k = 0.88 + 0.13 * sh;
    tc.set([k * (1 + 0.06 * sh), k, k * (1 - 0.1 * sh)], i * 3);
  }
  tr.setAttribute("color", new THREE.BufferAttribute(tc, 3));
  ch.push({ g: tr, mat: "treva", svoiUv: true });
  const nb = new THREE.CylinderGeometry(55, 55, 26, 64, 1, true);
  nb.translate(cx, 13 - 8.2, cz);
  ch.push({ g: nb, mat: "nebe", svoiUv: true });
  ch.push(kupol(cx, 17.7, cz, 55));
  ch.push(darvetaPrasten(cx, cz));
  return ch;
}

export function postroiVeranda(): Chast[] {
  const ch: Chast[] = [];

  // верандата: дъсчен под, колони, парапет с пролука за стъпалата
  const v = VERANDA.r;
  kb(ch, v.x0, -0.05, v.y0, v.x1, -0.004, v.y1, "deking", 0.004);
  kb(ch, v.x0 + 0.02, -0.3, v.y0, v.x1 - 0.02, -0.05, v.y1 - 0.02, "kapak", 0);
  const kol = [v.x0 + 0.07, (v.x0 + v.x1) / 2 - 1.1, (v.x0 + v.x1) / 2 + 1.1, v.x1 - 0.07];
  for (const x of kol) kb(ch, x - 0.06, -0.004, v.y1 - 0.13, x + 0.06, 2.55, v.y1 - 0.01, "vrata", 0.008);
  kb(ch, v.x0, 2.55, v.y1 - 0.15, v.x1, 2.7, v.y1, "vrata", 0.006);
  const parapet = (x0: number, z0: number, x1: number, z1: number) => {
    const hor = Math.abs(x1 - x0) > Math.abs(z1 - z0);
    const t = 0.025;
    kb(ch, x0 - (hor ? 0 : t), 0.9, z0 - (hor ? t : 0), x1 + (hor ? 0 : t), 0.96, z1 + (hor ? t : 0), "vrata", 0.006);
    kb(ch, x0 - (hor ? 0 : t * 0.7), 0.1, z0 - (hor ? t * 0.7 : 0), x1 + (hor ? 0 : t * 0.7), 0.14, z1 + (hor ? t * 0.7 : 0), "vrata", 0.004);
    const L = hor ? x1 - x0 : z1 - z0;
    const n = Math.max(2, Math.round(L / 0.12));
    for (let i = 1; i < n; i++) {
      const a = (L * i) / n;
      const x = hor ? x0 + a : x0;
      const z = hor ? z0 : z0 + a;
      kb(ch, x - 0.014, 0.14, z - 0.014, x + 0.014, 0.9, z + 0.014, "vrata", 0.002);
    }
  };
  const zp = v.y1 - 0.07;
  parapet(kol[0], zp, kol[1], zp);
  parapet(kol[2], zp, kol[3], zp);
  parapet(v.x0 + 0.07, KASHTA.y1 + 0.02, v.x0 + 0.07, zp);
  parapet(v.x1 - 0.07, KASHTA.y1 + 0.02, v.x1 - 0.07, zp);
  for (let i = 0; i < 2; i++) kb(ch, kol[1] + 0.06, -0.3 + i * 0.125 - 0.01, v.y1 + i * 0.0 + (1 - i) * 0.3 - 0.02, kol[2] - 0.06, -0.175 + i * 0.125, v.y1 + (2 - i) * 0.3, "kapak", 0.004);
  // плочата пред входната врата (откъм навеса)
  kb(ch, 0.1, -0.06, 3.6, 1.83, -0.012, 5.3, "kapak", 0.004);
  return ch;
}

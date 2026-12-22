// Входът отвън: първият кадър на разходката. Стреха с челна дъска и колона
// над входа, каменен цокъл, фенер до вратата, праг, изтривалка, саксии с
// храсти и пътека от плочи. Координатите са по плана на къщата (ъгълът
// между коридора и дневната, входната врата е на западната стена x = 1,81).

import * as THREE from "three";
import { KASHTA, TAVAN } from "./danni";
import { cilindar, svetovniUv, type Chast } from "./geometria";
import { kb } from "./detaili3d";
import { rng } from "./platna";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";

const XV = 1.81; // лицето на стената с входната врата
const ZD = 5.34; // северното лице на дневната
const Z0 = 4.14; // входната врата: от–до по z
const Z1 = 5.14;

function hrast(ch: Chast[], x: number, z: number, y: number, R: number, seme: number) {
  const g0 = new THREE.IcosahedronGeometry(R, 4);
  g0.deleteAttribute("normal");
  g0.deleteAttribute("uv");
  const g = mergeVertices(g0, 1e-4);
  const p = g.getAttribute("position");
  const r = rng(seme);
  const cv = new Float32Array(p.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const k = 1 + (Math.sin(p.getX(i) * 31 + seme) + Math.sin(p.getY(i) * 37) + Math.sin(p.getZ(i) * 29)) * 0.03 + (r() - 0.5) * 0.09;
    p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.92, p.getZ(i) * k);
    const s = 0.5 + 0.5 * (p.getY(i) / R);
    c.setHSL(0.26 + r() * 0.04, 0.45, 0.07 + 0.1 * s + r() * 0.07);
    cv.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute("color", new THREE.BufferAttribute(cv, 3));
  g.computeVertexNormals();
  g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(p.count * 2), 2));
  g.translate(x, y + R * 0.8, z);
  ch.push({ g, mat: "lista", svoiUv: true });
}

function saksiya(ch: Chast[], x: number, z: number, r: number, h: number, seme: number) {
  const g = cilindar(r * 0.8, h, x, 0, z, 28, r);
  svetovniUv(g);
  ch.push({ g, mat: "saksiya", svoiUv: true });
  const pr = cilindar(r * 0.92, 0.012, x, h - 0.03, z, 24);
  svetovniUv(pr);
  ch.push({ g: pr, mat: "cherno", svoiUv: true });
  hrast(ch, x, z, h - 0.06, r * 1.35, seme);
}

// Вижда се само по време на разходката (заедно с поляната и небето).
export function postroiVhodOtvan(): Chast[] {
  const ch: Chast[] = [];
  const P = TAVAN + 0.12; // долният ръб на стрехата
  const D = 0.17;
  const N = 0.38; // надвес
  // покривът със стрехата: двете тела на къщата + навесът над входа
  kb(ch, XV - 0.02, P, KASHTA.y0 - N, KASHTA.x1 + N, P + D, ZD + 0.02, "vrata", 0.006);
  kb(ch, KASHTA.x0 - N, P, ZD - 0.02, KASHTA.x1 + N, P + D, KASHTA.y1 + 0.3, "vrata", 0.006);
  kb(ch, KASHTA.x0 - N, P, 3.42, XV, P + D, ZD, "vrata", 0.006);
  // дъсчена обшивка отдолу на навеса и носеща греда с колона
  kb(ch, KASHTA.x0 - N + 0.04, P - 0.022, 3.46, XV - 0.01, P, ZD - 0.01, "deking", 0.002);
  kb(ch, KASHTA.x0 - 0.28, P - 0.17, 3.5, KASHTA.x0 - 0.14, P - 0.022, ZD - 0.02, "vrata", 0.006);
  kb(ch, KASHTA.x0 - 0.28, -0.05, 3.5, KASHTA.x0 - 0.14, P - 0.17, 3.64, "vrata", 0.008);
  kb(ch, KASHTA.x0 - 0.31, -0.05, 3.47, KASHTA.x0 - 0.11, 0.1, 3.67, "kapak", 0.006);
  // каменен цокъл
  const c = 0.028;
  const hc = 0.34;
  kb(ch, XV - c, -0.06, KASHTA.y0, XV, hc, Z0 - 0.07, "oblicovka", 0.004);
  kb(ch, XV - c, -0.06, Z1 + 0.07, XV, hc, ZD, "oblicovka", 0.004);
  kb(ch, KASHTA.x0, -0.06, ZD - c, XV - c, hc, ZD, "oblicovka", 0.004);
  kb(ch, KASHTA.x0 - c, -0.06, ZD - c, KASHTA.x0, hc, KASHTA.y1, "oblicovka", 0.004);
  // праг и изтривалка
  kb(ch, XV - 0.1, -0.012, Z0 - 0.06, XV + 0.02, 0.022, Z1 + 0.06, "kapak", 0.004);
  kb(ch, 1.02, -0.012, 4.24, 1.64, 0.008, 5.04, "iztrivalka", 0.004);
  // фенер до вратата (откъм бравата) + меко топло петно по стената
  const zf = 3.88;
  const yf = 1.72;
  kb(ch, XV - 0.014, yf - 0.13, zf - 0.05, XV, yf + 0.15, zf + 0.05, "cherno", 0.004);
  kb(ch, XV - 0.1, yf + 0.1, zf - 0.012, XV - 0.01, yf + 0.124, zf + 0.012, "cherno", 0.003);
  kb(ch, XV - 0.15, yf + 0.085, zf - 0.06, XV - 0.03, yf + 0.1, zf + 0.06, "cherno", 0.003);
  kb(ch, XV - 0.135, yf - 0.1, zf - 0.045, XV - 0.045, yf + 0.085, zf + 0.045, "abazhur", 0.004);
  kb(ch, XV - 0.15, yf - 0.115, zf - 0.06, XV - 0.03, yf - 0.1, zf + 0.06, "cherno", 0.003);
  const kr = cilindar(0.014, 0.09, XV - 0.09, yf - 0.06, zf, 10);
  svetovniUv(kr);
  ch.push({ g: kr, mat: "krushka", svoiUv: true });
  const petno = new THREE.PlaneGeometry(1.5, 1.7);
  petno.rotateY(-Math.PI / 2);
  petno.translate(XV - 0.004, yf - 0.5, zf);
  ch.push({ g: petno, mat: "petno", svoiUv: true });
  // саксии с храсти
  saksiya(ch, 1.5, 3.78, 0.2, 0.44, 3);
  saksiya(ch, 0.3, 5.02, 0.24, 0.5, 8);
  saksiya(ch, 1.56, 3.3, 0.15, 0.32, 5);
  // пътека от плочи към входа
  for (let i = 0; i < 6; i++) {
    const x1 = 0.02 - i * 0.82;
    kb(ch, x1 - 0.74, -0.058, Z0 - 0.02, x1, -0.03, Z1 + 0.02, "pateka", 0.008);
  }
  return ch;
}

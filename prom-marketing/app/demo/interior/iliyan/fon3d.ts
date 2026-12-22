// Далечният фон и зеленината около входа: редица дървета като силует на
// ~40 м (къщата да не виси в празно) и храст от листни картички.

import * as THREE from "three";
import { kanava, rng } from "./platna";
import type { Chast } from "./geometria";

// Редица дървета и жив плет: изрязан контур (алфа), по-тъмно долу.
export function darvetaTekstura(): THREE.CanvasTexture {
  const W = 2048;
  const H = 256;
  const [c, m] = kanava(W, H);
  m.clearRect(0, 0, W, H);
  const r = rng(41);
  const korona = (x: number, y: number, rx: number, ry: number, cv: string) => {
    m.fillStyle = cv;
    for (const xx of [x, x - W, x + W]) {
      for (let k = 0; k < 7; k++) {
        m.beginPath();
        m.ellipse(xx + (r() - 0.5) * rx * 1.1, y + (r() - 0.5) * ry * 0.9, rx * (0.45 + r() * 0.35), ry * (0.45 + r() * 0.35), 0, 0, Math.PI * 2);
        m.fill();
      }
    }
  };
  // задна редица (по-светла, по-висока), после предна (по-тъмна) и жив плет
  // бледи и размити (далечни са): да не се четат като картон зад прозорците
  m.filter = "blur(4px)";
  for (let i = 0; i < 34; i++) korona((i / 34) * W + r() * 30, H * (0.42 + r() * 0.16), 34 + r() * 26, 50 + r() * 34, ["#93a890", "#8ca28a", "#9aae96"][i % 3]);
  m.filter = "blur(3px)";
  for (let i = 0; i < 46; i++) korona((i / 46) * W + r() * 26, H * (0.62 + r() * 0.12), 26 + r() * 20, 36 + r() * 22, ["#748e6c", "#6d8867", "#7b9472"][i % 3]);
  m.fillStyle = "#6a8562";
  m.fillRect(0, H * 0.8, W, H * 0.2);
  for (let i = 0; i < 160; i++) korona((i / 160) * W + r() * 8, H * 0.8, 10 + r() * 6, 8 + r() * 6, "#6a8562");
  // светли и тъмни петна вътре в короните (обем), без да пипат контура
  m.globalCompositeOperation = "source-atop";
  m.filter = "blur(6px)";
  for (let i = 0; i < 260; i++) {
    m.fillStyle = i % 2 ? "rgba(214,226,200,0.2)" : "rgba(52,74,52,0.18)";
    m.beginPath();
    m.ellipse(r() * W, H * (0.3 + r() * 0.6), 14 + r() * 22, 10 + r() * 16, 0, 0, Math.PI * 2);
    m.fill();
  }
  m.globalCompositeOperation = "source-over";
  m.filter = "none";
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.repeat.set(3, 1);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Пръстенът с дърветата около къщата.
export function darvetaPrasten(cx: number, cz: number): Chast {
  const g = new THREE.CylinderGeometry(48, 48, 10, 72, 1, true);
  g.translate(cx, 5 - 0.4, cz);
  return { g, mat: "darveta", svoiUv: true };
}

// Храст: плътно тъмно ядро + много малки листа (ромбчета) по неравна сфера,
// всяко леко завъртяно и с различен тон на зеленото.
export function hrastListen(x: number, y: number, z: number, R: number, seme: number): Chast[] {
  const r = rng(seme);
  const N = 2600;
  const poz = new Float32Array(N * 4 * 3);
  const nor = new Float32Array(N * 4 * 3);
  const cvt = new Float32Array(N * 4 * 3);
  const idx: number[] = [];
  const c = new THREE.Color();
  const n = new THREE.Vector3();
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const p = new THREE.Vector3();
  const gore = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < N; i++) {
    // равномерно по сферата, с бучки
    const u = r() * 2 - 1;
    const f = r() * Math.PI * 2;
    const s = Math.sqrt(1 - u * u);
    n.set(s * Math.cos(f), u, s * Math.sin(f));
    const buca = 1 + 0.13 * Math.sin(n.x * 5 + seme) * Math.sin(n.y * 6 + 1) + 0.09 * Math.sin(n.z * 7 + seme * 2);
    const rad = R * buca * (0.9 + r() * 0.14);
    p.copy(n).multiplyScalar(rad);
    p.y *= 0.92;
    // листото лежи почти по повърхността, леко щръкнало и завъртяно
    a.crossVectors(n, gore);
    if (a.lengthSq() < 1e-4) a.set(1, 0, 0);
    a.normalize();
    b.crossVectors(n, a).normalize();
    const zav = r() * Math.PI * 2;
    const ax = a.clone().multiplyScalar(Math.cos(zav)).addScaledVector(b, Math.sin(zav));
    const bx = n.clone().cross(ax).normalize().addScaledVector(n, 0.35 + r() * 0.5).normalize();
    const dl = R * (0.13 + r() * 0.08);
    const sh = dl * 0.5;
    const vrh = [p.clone().addScaledVector(bx, -dl * 0.5), p.clone().addScaledVector(ax, sh * 0.5), p.clone().addScaledVector(bx, dl * 0.5), p.clone().addScaledVector(ax, -sh * 0.5)];
    const svetlo = 0.5 + 0.5 * n.y;
    c.setHSL(0.24 + r() * 0.07, 0.4 + r() * 0.2, 0.06 + 0.13 * svetlo + r() * 0.07);
    const nn = n.clone().addScaledVector(bx, 0.3).normalize();
    for (let k = 0; k < 4; k++) {
      const o = (i * 4 + k) * 3;
      poz.set([vrh[k].x + x, vrh[k].y + y, vrh[k].z + z], o);
      nor.set([nn.x, nn.y, nn.z], o);
      cvt.set([c.r, c.g, c.b], o);
    }
    idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(poz, 3));
  g.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  g.setAttribute("color", new THREE.BufferAttribute(cvt, 3));
  g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(N * 4 * 2), 2));
  g.setIndex(idx);
  // ядрото: тъмна топка, за да не се вижда през храста
  const yad = new THREE.IcosahedronGeometry(R * 0.86, 2);
  yad.scale(1, 0.92, 1);
  yad.translate(x, y, z);
  const cy = new Float32Array(yad.getAttribute("position").count * 3);
  for (let i = 0; i < cy.length; i += 3) cy.set([0.02, 0.05, 0.015], i);
  yad.setAttribute("color", new THREE.BufferAttribute(cy, 3));
  return [
    { g, mat: "lista", svoiUv: true },
    { g: yad, mat: "lista", svoiUv: true },
  ];
}

// Куполът над хоризонта: по-синьо към зенита и няколко размити облака.
export function kupolTekstura(): THREE.CanvasTexture {
  const W = 2048;
  const H = 512;
  const [c, m] = kanava(W, H);
  const g = m.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#4a82c4");
  g.addColorStop(1, "#6f9fd4");
  m.fillStyle = g;
  m.fillRect(0, 0, W, H);
  const r = rng(77);
  m.filter = "blur(16px)";
  for (let i = 0; i < 9; i++) {
    const x = r() * W;
    const y = H * (0.5 + r() * 0.32);
    const sh = 110 + r() * 170;
    for (let k = 0; k < 9; k++) {
      m.fillStyle = `rgba(255,255,255,${0.22 + r() * 0.2})`;
      for (const xx of [x, x - W, x + W]) {
        m.beginPath();
        m.ellipse(xx + (r() - 0.5) * sh, y + (r() - 0.5) * 18, sh * (0.25 + r() * 0.3), 9 + r() * 13, 0, 0, Math.PI * 2);
        m.fill();
      }
    }
  }
  m.filter = "none";
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function kupol(cx: number, y: number, cz: number, R: number): Chast {
  const g = new THREE.SphereGeometry(R, 48, 12, 0, Math.PI * 2, 0, Math.PI / 2);
  g.translate(cx, y, cz);
  return { g, mat: "kupol", svoiUv: true };
}

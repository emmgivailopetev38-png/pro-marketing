// Огънят в камината: няколко насложени прозрачни плоскости с нарисуван
// пламък (добавя се към картината), вместо видими конуси.

import * as THREE from "three";
import { kanava, rng } from "./platna";

// Пламъци върху черно (черното = прозрачно при добавяне): жълто ядро долу,
// оранжево нагоре, краищата се стопяват.
export function plamakTekstura(): THREE.CanvasTexture {
  const W = 256;
  const [c, m] = kanava(W, W);
  m.fillStyle = "#000000";
  m.fillRect(0, 0, W, W);
  m.globalCompositeOperation = "lighter";
  const r = rng(77);
  const ezik = (cx: number, sh: number, vis: number, alfa: number, yadro: boolean) => {
    const dolu = W - 4;
    const gore = dolu - vis;
    const krivo = (r() - 0.5) * sh * 1.3;
    const g = m.createLinearGradient(0, dolu, 0, gore);
    if (yadro) {
      g.addColorStop(0, `rgba(255,236,170,${alfa})`);
      g.addColorStop(0.45, `rgba(255,190,80,${alfa * 0.8})`);
      g.addColorStop(1, "rgba(255,120,20,0)");
    } else {
      g.addColorStop(0, `rgba(255,150,40,${alfa})`);
      g.addColorStop(0.5, `rgba(240,90,15,${alfa * 0.7})`);
      g.addColorStop(1, "rgba(150,25,0,0)");
    }
    m.fillStyle = g;
    // един и същ език, рисуван шест пъти все по-тесен: ръбът се стопява плавно
    for (let k = 0; k < 6; k++) {
      const s = sh * (1.25 - k * 0.17);
      const v = vis * (1.08 - k * 0.07);
      m.beginPath();
      m.moveTo(cx - s / 2, dolu);
      m.bezierCurveTo(cx - s * 0.75, dolu - v * 0.35, cx - s * 0.1 + krivo, dolu - v * 0.6, cx + krivo, dolu - v);
      m.bezierCurveTo(cx + s * 0.2 + krivo * 0.4, dolu - v * 0.55, cx + s * 0.75, dolu - v * 0.3, cx + s / 2, dolu);
      m.closePath();
      m.fill();
    }
  };
  // много полупрозрачни слоеве един върху друг → меки ръбове без филтър
  for (let i = 0; i < 14; i++) ezik(30 + r() * (W - 60), 40 + r() * 40, 110 + r() * 110, 0.04, false);
  for (let i = 0; i < 8; i++) ezik(50 + r() * (W - 100), 20 + r() * 22, 60 + r() * 70, 0.035, true);
  // яркото ядро в основата
  for (let i = 0; i < 5; i++) {
    const cx = 60 + r() * (W - 120);
    const gz = m.createRadialGradient(cx, W - 14, 2, cx, W - 14, 46 + r() * 20);
    gz.addColorStop(0, "rgba(255,244,200,0.5)");
    gz.addColorStop(0.5, "rgba(255,190,90,0.22)");
    gz.addColorStop(1, "rgba(255,120,20,0)");
    m.fillStyle = gz;
    m.fillRect(0, W - 90, W, 90);
  }
  // меко затихване към страните и долу
  m.globalCompositeOperation = "destination-in";
  const s = m.createLinearGradient(0, 0, W, 0);
  s.addColorStop(0, "rgba(0,0,0,0)");
  s.addColorStop(0.14, "rgba(0,0,0,1)");
  s.addColorStop(0.86, "rgba(0,0,0,1)");
  s.addColorStop(1, "rgba(0,0,0,0)");
  m.fillStyle = s;
  m.fillRect(0, 0, W, W);
  m.globalCompositeOperation = "destination-over";
  m.fillStyle = "#000000";
  m.fillRect(0, 0, W, W);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Плоскостите на огъня в местните координати на огнището (x настрани, z напред).
export function plamaci(shirina: number, y0: number, z0: number): THREE.BufferGeometry[] {
  const izhod: THREE.BufferGeometry[] = [];
  const sloeve: [number, number, number, number, number, number][] = [
    // ширина, височина, x, z, завъртане, отместване на картинката (u)
    [shirina, 0.47, 0, z0, 0, 0],
    [shirina * 0.8, 0.39, 0.02, z0 + 0.035, 0.16, 0.31],
    [shirina * 0.72, 0.41, -0.03, z0 - 0.03, -0.2, 0.57],
    [shirina * 0.5, 0.28, 0.05, z0 + 0.06, 0.5, 0.13],
    [shirina * 0.5, 0.3, -0.06, z0 + 0.05, -0.55, 0.74],
  ];
  for (const [w, h, x, z, ug, du] of sloeve) {
    const g = new THREE.PlaneGeometry(w, h);
    const uv = g.getAttribute("uv");
    const obhvat = Math.min(1, w / shirina) * 0.62;
    for (let i = 0; i < uv.count; i++) uv.setX(i, du + uv.getX(i) * obhvat);
    g.rotateY(ug);
    g.translate(x, y0 + h / 2, z);
    izhod.push(g);
  }
  return izhod;
}

// Кръгло меко петно светлина (за фенера на входа): бяло в средата, черно по края.
export function petnoTekstura(): THREE.CanvasTexture {
  const [c, m] = kanava(128, 128);
  const g = m.createRadialGradient(64, 46, 2, 64, 64, 64);
  g.addColorStop(0, "#ffffff");
  g.addColorStop(0.25, "#8a8a8a");
  g.addColorStop(0.6, "#262626");
  g.addColorStop(1, "#000000");
  m.fillStyle = g;
  m.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

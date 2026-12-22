// Меки форми: пухкава възглавница и седалка на диван с изпъкнала среда и
// прибрани ръбове. Гладки нормали (слети върхове), UV в метри.

import * as THREE from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";

function zagladi(g: THREE.BufferGeometry, uv: (x: number, y: number, z: number) => [number, number]): THREE.BufferGeometry {
  g.deleteAttribute("normal");
  g.deleteAttribute("uv");
  const m = mergeVertices(g, 1e-4);
  g.dispose();
  m.computeVertexNormals();
  const p = m.getAttribute("position");
  const t = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const [u, v] = uv(p.getX(i), p.getY(i), p.getZ(i));
    t[i * 2] = u;
    t[i * 2 + 1] = v;
  }
  m.setAttribute("uv", new THREE.BufferAttribute(t, 2));
  return m;
}

// Декоративна възглавница w × h, дебела t по z, със център в нулата:
// издута в средата, тънка по шева, с леко прибрани страни между ъглите.
export function vazglavnicaMeka(w: number, h: number, t: number): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(w, h, t, 14, 14, 2);
  const p = g.getAttribute("position");
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) / (w / 2);
    const v = p.getY(i) / (h / 2);
    const f = Math.pow(Math.max(0, (1 - u * u) * (1 - v * v)), 0.36);
    p.setXYZ(i, p.getX(i) * (1 - 0.055 * (1 - v * v)), p.getY(i) * (1 - 0.055 * (1 - u * u)), p.getZ(i) * (0.07 + 0.93 * f));
  }
  return zagladi(g, (x, y) => [x, y]);
}

// Седалка: w × h × d с долен ръб в y0; горе изпъкнала, ръбовете меко падат.
export function sedalkaMeka(w: number, h: number, d: number, x: number, y0: number, z: number): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(w, h, d, 12, 4, 12);
  const p = g.getAttribute("position");
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) / (w / 2);
    const yy = p.getY(i) / (h / 2);
    const v = p.getZ(i) / (d / 2);
    const rab = Math.pow(Math.max(Math.abs(u), Math.abs(v)), 7);
    const kupol = (1 - u * u) * (1 - v * v);
    let y = p.getY(i) * (1 - 0.42 * rab);
    if (yy > 0) y += 0.022 * kupol * yy;
    const prib = 1 - 0.035 * Math.pow(Math.abs(yy), 3);
    p.setXYZ(i, p.getX(i) * prib, y, p.getZ(i) * prib);
  }
  const m = zagladi(g, (px, _py, pz) => [px, pz]);
  m.translate(x, y0 + h / 2, z);
  return m;
}

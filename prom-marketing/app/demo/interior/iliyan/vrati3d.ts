// Крилото на вратата като предмет: рамка от фризове с вдлъбнати плочи или
// стъклени карета (според стила), дръжка с розетка от двете страни и панти.
// Локални координати: x от пантата (0) до бравата (L), y нагоре, z = дебелината.

import * as THREE from "three";
import { cilindar, kutiya, type Chast } from "./geometria";
import type { MatId } from "./materiali3d";

export type VidKrilo = "staklo" | "paneli" | "gladka" | "vhodna";

const po = (g: THREE.BufferGeometry, x: number, y: number, z: number) => g.rotateX(Math.PI / 2).translate(x, y, z);

export function kriloChasti(L: number, Hh: number, th: number, vid: VidKrilo, mat: MatId, metal: MatId): Chast[] {
  const ch: Chast[] = [];
  const b = (x0: number, x1: number, y0: number, y1: number, d: number, m: MatId = mat, r = 0.003) => ch.push({ g: kutiya(x1 - x0, y1 - y0, d, (x0 + x1) / 2, y0, 0, r), mat: m });
  if (vid === "gladka") b(0, L, 0, Hh, th, mat, 0.004);
  else {
    const sw = vid === "vhodna" ? 0.13 : 0.105;
    const dolu = 0.2;
    b(0, sw, 0, Hh, th);
    b(L - sw, L, 0, Hh, th);
    b(sw, L - sw, 0, dolu, th);
    b(sw, L - sw, Hh - sw, Hh, th);
    const redove = vid === "vhodna" ? [0.62, 1.04, 1.46] : [0.9];
    let y = dolu;
    const poleta: [number, number][] = [];
    for (const ry of redove) {
      b(sw, L - sw, ry, ry + 0.095, th);
      poleta.push([y, ry]);
      y = ry + 0.095;
    }
    poleta.push([y, Hh - sw]);
    poleta.forEach(([y0, y1], i) => {
      const gore = i === poleta.length - 1;
      if (vid === "staklo" && gore) {
        b(sw - 0.004, L - sw + 0.004, y0 - 0.004, y1 + 0.004, 0.006, "staklo", 0);
        const mx = L / 2;
        b(mx - 0.014, mx + 0.014, y0, y1, th - 0.012);
        for (const k of [1, 2]) {
          const my = y0 + ((y1 - y0) * k) / 3;
          b(sw, L - sw, my - 0.014, my + 0.014, th - 0.012);
        }
      } else {
        b(sw - 0.004, L - sw + 0.004, y0 - 0.004, y1 + 0.004, th - 0.02, mat, 0.002);
        b(sw + 0.04, L - sw - 0.04, y0 + 0.04, y1 - 0.04, th - 0.008, mat, 0.006);
      }
    });
  }
  // дръжки: розетка + шийка + ръкохватка от двете страни
  const hx = L - 0.065;
  const hy = 1.02;
  for (const s of [-1, 1]) {
    const z = s * (th / 2);
    ch.push({ g: po(cilindar(0.026, 0.008, 0, -0.004, 0, 24), hx, hy, z + s * 0.004), mat: metal });
    ch.push({ g: po(cilindar(0.009, 0.045, 0, -0.0225, 0, 12), hx, hy, z + s * 0.026), mat: metal });
    ch.push({ g: kutiya(0.125, 0.018, 0.014, hx - 0.05, hy - 0.009, z + s * 0.05, 0.006), mat: metal });
    ch.push({ g: po(cilindar(0.019, 0.006, 0, -0.003, 0, 20), hx, hy - 0.12, z + s * 0.003), mat: metal });
  }
  for (const y of [0.22, Hh / 2, Hh - 0.22]) ch.push({ g: cilindar(0.008, 0.095, -0.004, y - 0.047, 0, 10), mat: metal });
  return ch;
}

// Поставя частите в света: (hx, hz) е пантата, (ux, uz) е посоката към бравата.
export function postaviKrilo(ch: Chast[], hx: number, hz: number, ux: number, uz: number, y0: number): Chast[] {
  const M = new THREE.Matrix4().makeBasis(new THREE.Vector3(ux, 0, uz), new THREE.Vector3(0, 1, 0), new THREE.Vector3(-uz, 0, ux));
  M.setPosition(hx, y0, hz);
  for (const c of ch) c.g.applyMatrix4(M);
  return ch;
}

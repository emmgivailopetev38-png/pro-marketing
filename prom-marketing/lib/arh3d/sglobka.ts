// От проекта към входа на светлинния обем: кои мрежи влизат, с какъв цвят, какво
// е подът във всяка точка. И обратно: средната осветеност на всяка стая.

import * as THREE from "three";
import type { ArhProekt } from "./arhitekt";
import type { Mrezha, ObemRezultat, ObemVhod } from "./obem";
import { granici } from "./teren";
import { chastiNa, vRect, type AProekt } from "./tipove";

const cvyatKesh = new WeakMap<THREE.Texture, [number, number, number]>();

// Средният цвят на материала (линеен): картата, умножена по цвета.
function sredenCvyat(m: THREE.Material): [number, number, number] {
  if (!(m instanceof THREE.MeshStandardMaterial)) return [0.5, 0.5, 0.5];
  let k: [number, number, number] = [1, 1, 1];
  const img = m.map?.image as HTMLCanvasElement | undefined;
  if (m.map && img && img.width) {
    const e = cvyatKesh.get(m.map);
    if (e) k = e;
    else {
      const c = document.createElement("canvas");
      c.width = c.height = 8;
      const x = c.getContext("2d", { willReadFrequently: true });
      if (x) {
        x.drawImage(img, 0, 0, 8, 8);
        const d = x.getImageData(0, 0, 8, 8).data;
        const s = [0, 0, 0];
        for (let i = 0; i < d.length; i += 4) for (let q = 0; q < 3; q++) s[q] += d[i + q] / 255 / 64;
        const l = m.map.colorSpace === THREE.SRGBColorSpace ? new THREE.Color().setRGB(s[0], s[1], s[2], THREE.SRGBColorSpace) : new THREE.Color(s[0], s[1], s[2]);
        k = [l.r, l.g, l.b];
      }
      cvyatKesh.set(m.map, k);
    }
  }
  const met = 1 - m.metalness * 0.4;
  return [m.color.r * k[0] * met, m.color.g * k[1] * met, m.color.b * k[2] * met];
}

export function vhodNaObema(a: ArhProekt, detaili: THREE.Object3D): Pick<ObemVhod, "zona" | "H" | "mrezhi" | "podNa" | "tavan" | "teren"> {
  const mrezhi: Mrezha[] = [];
  const sabiray = (g: THREE.Object3D) => {
    g.updateMatrixWorld();
    g.traverse((q) => {
      if (!(q instanceof THREE.Mesh)) return;
      const m = q.material as THREE.Material;
      if (!(m instanceof THREE.MeshStandardMaterial) || (m.transparent && m.opacity < 0.95)) return;
      const id = q.userData.mat as string | undefined;
      if (id === "kilim" || id === "difuzer" || id === "led") return;
      const plat = m.metalness > 0.25 ? 0.3 : m.vertexColors ? 0.25 : id === "zavesi" ? 0.55 : id === "abazhur" ? 0.25 : 1.6;
      mrezhi.push({ geo: q.geometry as THREE.BufferGeometry, cvyat: sredenCvyat(m), plat });
    });
  };
  for (const g of a.grupi) sabiray(g);
  sabiray(detaili);
  const cv = (id: string): [number, number, number] => {
    for (const g of a.grupi) {
      for (const q of g.children) if (q instanceof THREE.Mesh && q.userData.mat === id) return sredenCvyat(q.material as THREE.Material);
    }
    return [0.45, 0.42, 0.38];
  };
  const darvo = cv("pod");
  const plochki = cv("podBanya");
  const treva: [number, number, number] = a.kashta ? [0.38, 0.42, 0.29] : [0.45, 0.44, 0.42];
  const deska: [number, number, number] = [0.38, 0.27, 0.17];
  const g = granici(a.p);
  const podNa = (x: number, y: number) => {
    for (const s of a.p.stai) if (chastiNa(s).some((c) => vRect(c, x, y, 0.09))) return { cvyat: s.pod === "darvo" ? darvo : plochki, vatre: true };
    if (a.p.steni.some((w) => vRect(w.r, x, y))) return { cvyat: darvo, vatre: true, stena: true };
    if (a.veranda && vRect(a.veranda, x, y)) return { cvyat: deska, vatre: false };
    return { cvyat: treva, vatre: false };
  };
  return { zona: { x0: g.x0 - 0.9, y0: g.y0 - 0.9, x1: g.x1 + 0.9, y1: g.y1 + 0.9 }, H: a.H, mrezhi, podNa, tavan: [0.8, 0.79, 0.76], teren: treva };
}

// Средната осветеност на всяка стая: от нея идва експозицията.
export function srednoNaStaite(r: ObemRezultat, p: AProekt): Map<string, number> {
  const out = new Map<string, number>();
  const { width: nx, height: ny, depth: nz, data } = r.cvyat.image as unknown as { width: number; height: number; depth: number; data: Uint16Array };
  const f = THREE.DataUtils.fromHalfFloat;
  for (const s of p.stai) {
    let sum = 0;
    let n = 0;
    for (const c of chastiNa(s)) {
      for (let x = c.x0 + 0.25; x < c.x1 - 0.2; x += 0.25)
        for (let z = c.y0 + 0.25; z < c.y1 - 0.2; z += 0.25)
          for (const y of [0.9, 1.5, 2.1]) {
            const i = Math.floor(((x - r.mn.x) / r.razmer.x) * nx) + Math.floor((y / r.razmer.y) * ny) * nx + Math.floor(((z - r.mn.z) / r.razmer.z) * nz) * nx * ny;
            const l = f(data[i * 4]) * 0.3 + f(data[i * 4 + 1]) * 0.6 + f(data[i * 4 + 2]) * 0.1;
            sum += Math.log(Math.max(1e-3, l));
            n++;
          }
    }
    out.set(s.id, n ? Math.exp(sum / n) : 1);
  }
  return out;
}

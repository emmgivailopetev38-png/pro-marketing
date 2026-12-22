/* Охрана: сграда с камери и лъчи на наблюдение, портал с бариера и пулт. */
import * as THREE from "three";
import type { Scena } from "../osnova/dvigatel";
import type { Stroitel } from "../osnova/stroitel";
import { kameri, tabela } from "../osnova/ekrani";
import { postament, stena } from "../detayli/arhitektura";
import { buro, stolOfis } from "../detayli/mebeli";
import { ekranStena, klaviatura } from "../detayli/tehnika";
import { lekaKola } from "../detayli/koli";
import { chovek } from "../detayli/hora";
import { hrast, darvo } from "../detayli/priroda";

/** Камера с лек лъч, който мести погледа си. */
export function lach(s: Stroitel, x: number, y: number, z: number, ry: number, cv = "#3fc6e8", d = 3.4, faza = 0) {
  const g = s.grupa(x, y, z, (q) => {
    q.kutiya("boya", "#f4f5f5", 0.14, 0.14, 0.36, 0, -0.07, 0.08, { b: 0.03 }); q.cil("lak", "#101214", 0.05, 0.05, 0.02, 0, -0.01, 0.265, { rx: Math.PI / 2 });
    q.cil("svetlo", "#ff4a3d", 0.014, 0.014, 0.01, 0.045, 0.035, 0.262, { rx: Math.PI / 2, seg: 8 });
  }, ry);
  const geo = new THREE.ConeGeometry(d * 0.36, d, 4, 1, true);
  geo.rotateY(Math.PI / 4); geo.rotateX(-Math.PI / 2); geo.translate(0, 0, d / 2 + 0.2);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: cv, transparent: true, opacity: 0.14, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
  m.name = "svetlo"; m.rotation.x = 0.5; m.renderOrder = 3;
  g.add(m);
  s.dvizhi((t) => { g.rotation.y = Math.sin(t * 0.6 + faza) * 0.4; });
}

export function bariera(s: Stroitel, L = 3.4, faza = 0) {
  s.kutiya("boya", "#e9ebeb", 0.34, 1.02, 0.34, 0, 0, 0, { b: 0.03 }); s.kutiya("svetlo", "#3ecf86", 0.16, 0.03, 0.01, 0, 0.86, 0.172); s.kutiya("boya", "#c9302a", 0.35, 0.09, 0.35, 0, 0.62, 0);
  const g = s.grupa(0, 0.92, 0.22, (q) => { q.kutiya("boya", "#f5f4f0", L, 0.09, 0.05, L / 2, -0.045, 0); for (let i = 0; i < 5; i++) q.kutiya("boya", "#c9302a", L / 11, 0.094, 0.054, L * (0.12 + i * 0.19), -0.047, 0); });
  s.dvizhi((t) => { const q = ((t + faza) % 9) / 9, v = q < 0.2 ? 0 : q < 0.35 ? (q - 0.2) / 0.15 : q < 0.75 ? 1 : 1 - (q - 0.75) / 0.25; g.rotation.z = v * v * (3 - 2 * v) * 1.25; });
}

export default function ohrana(s: Stroitel): Scena {
  const W = 11.5, D = 8;
  s.v(0, 0, 0.8, 0, () => postament(s, W, D + 1.6, "asfalt", "#93989b"));
  s.kutiya("treva", "#86a866", W, 0.08, 0.8, 0, 0, -D / 2 + 0.4);
  s.v(-2.6, 0, -1.4, 0, () => { // приземието е пултът, в разрез
    const w = 6.0, d = 3.6;
    s.kutiya("beton", "#d9d6cf", w, 0.12, d); s.kutiya("parket", "#b08a63", w - 0.1, 0.02, d - 0.1, 0, 0.115, 0);
    s.v(-w / 2, 0.12, -d / 2, 0, () => { stena(s, w, 2.7, { cv: "#4a5760", perv: "#20272c" }); s.v(2.0, 1.7, 0, 0, () => ekranStena(s, kameri(["Вход", "Паркинг", "Склад", "Двор"], "#3fc6e8"), 2.5)); s.v(4.5, 1.7, 0, 0, () => ekranStena(s, kameri(["Рампа", "Коридор", "Каса", "Ограда"], "#3fc6e8"), 2.0)); });
    s.v(-w / 2, 0.12, d / 2, Math.PI / 2, () => stena(s, d, 2.7, { cv: "#dfe3e4", otvori: [{ x: 0.9, w: 1.6, y: 0.9, h: 1.3, ram: "#2a2e31" }] }));
    s.v(-0.55, 0.13, -0.5, 0, () => { buro(s, 2.9, 0.75, { plot: "#8a6a4a", ram: "#23282c", kont: 0 }); for (const x of [-0.6, 0.8]) s.v(x, 0.742, 0.1, 0, () => klaviatura(s)); });
    s.v(-1.15, 0.13, 0.4, Math.PI, () => stolOfis(s, "#2f3a42")); s.v(-1.15, 0.13, 0.33, Math.PI, () => chovek(s, { poza: "sednal", cv: "#2f5670", pan: "#1f262b", kosa: "#2a1d15" }));
    s.v(0.45, 0.13, 0.55, Math.PI - 0.5, () => chovek(s, { poza: "telefon", cv: "#2f5670", pan: "#1f262b", kosa: "#6b4a30" }));
    s.kutiya("gips", "#f1eee7", w + 0.3, 2.3, 1.5, 0, 2.86, -1.06, { b: 0.01 }); // горният етаж
    for (let i = 0; i < 5; i++) { const x = -2.35 + i * 1.18; s.kutiya("lak", "#27343d", 0.86, 1.25, 0.03, x, 3.3, -0.305); s.kutiya("boya", "#fdfdfb", 0.05, 1.25, 0.045, x, 3.3, -0.3); s.kutiya("boya", "#fdfdfb", 0.96, 0.05, 0.12, x, 3.25, -0.28); }
    s.kutiya("mat", "#2a2d31", w + 0.36, 0.1, 1.56, 0, 5.16, -1.06);
    s.kutiya("metal", "#b4b9bd", 0.8, 0.5, 0.7, 1.7, 5.26, -1.1); s.cil("mat", "#2a2d31", 0.26, 0.26, 0.02, 1.7, 5.76, -1.1);
    s.risunka(tabela("SECURITY", "#f1eee7", "#26323a", 1024, 160), 2.2, 0.34, 0, 4.86, -0.305, {}, false);
  });
  lach(s, 0.75, 2.95, -1.75, 0.75, "#3fc6e8", 4.6); lach(s, -5.2, 2.95, -1.75, 0.1, "#3fc6e8", 3.2, 2);
  s.v(1.5, 0, 0.75, 0, () => bariera(s, 3.6));
  s.kutiya("boya", "#e9ebeb", 0.12, 0.95, 0.12, 5.35, 0, 0.97);
  s.v(3.35, 0, 3.35, Math.PI / 2, () => lekaKola(s, "#a63a30"));
  for (const x of [1.4, 3.5, 5.6]) s.kutiya("boya", "#f4f1e6", 0.1, 0.006, 2.6, x, 0, -1.7);
  s.v(4.55, 0, -1.7, Math.PI / 2, () => lekaKola(s, "#dfe2e3"));
  for (const x of [1.7, 3.6, 5.3]) s.v(x, 0.08, -3.6, 0, () => darvo(s, 2.6, undefined, Math.round(x + 9)));
  for (const x of [-4.8, -3.6, -2.4, -1.2]) s.v(x, 0, 1.15, 0, () => hrast(s, 0.34, "#5f8757", Math.round(x * 3 + 20)));
  s.v(-0.2, 0, 2.6, 0.5, () => chovek(s, { cv: "#2f5670", pan: "#1f262b", kosa: "#241912" }));
  return { etiketi: [{ t: "Пулт", p: [-3.6, 2.7, -2.6] }, { t: "Камера", p: [0.75, 3.15, -1.7] }, { t: "Контрол на входа", p: [3.35, 1.8, 1.0] }], fokus: [-2.6, 1.3, -1.6], ygal: [34, 25] };
}

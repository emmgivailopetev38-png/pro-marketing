/* Градина: езеро с водопад, зелена стена, настилка и оферта на екрана. */
import type { Scena } from "../osnova/dvigatel";
import type { Stroitel } from "../osnova/stroitel";
import { sluchai } from "../osnova/teksturi";
import { telefon } from "../osnova/ekrani";
import { postament } from "../detayli/arhitektura";
import { totem } from "../detayli/tehnika";
import { darvo, hrast, kamak, bor } from "../detayli/priroda";
import { chovek } from "../detayli/hora";
import { peyka } from "./obyavi";

export default function gradina(s: Stroitel): Scena {
  const W = 9, D = 7, Z = "#4f8a4a", r = sluchai(21);
  postament(s, W, D, "treva", "#8db169");
  // зелената стена с рамка
  s.v(-0.6, 0, -D / 2 + 0.35, 0, () => {
    s.kutiya("beton", "#c9c5bb", 5.6, 0.3, 0.5); s.kutiya("boya", "#3a4138", 5.4, 2.7, 0.14, 0, 0.3, 0); for (const x of [-2.72, 2.72]) s.kutiya("darvo", "#8a5f3d", 0.12, 2.85, 0.24, x, 0.3, 0.03); s.kutiya("darvo", "#8a5f3d", 5.56, 0.12, 0.24, 0, 3.08, 0.03);
    const cv = ["#4f7d43", "#6c9a55", "#88b566", "#3f6a3c", "#a5c46f", "#5f8f63"];
    for (let i = 0; i < 25; i++) for (let k = 0; k < 12; k++) { const p = Math.floor((Math.sin(i * 0.55 + k * 0.9) + 1) * 2.4 + r() * 1.2) % 6; for (let l = 0; l < 4; l++) s.v(-2.52 + i * 0.21 + (r() - 0.5) * 0.14, 0.46 + k * 0.215 + (r() - 0.5) * 0.14, 0.11 + r() * 0.07, { rz: l * 1.6 + r(), rx: -0.7 + r() * 0.5, ry: (r() - 0.5) * 1.2 }, () => s.kutiya("mat", cv[(p + (l === 3 ? 1 : 0)) % 6], 0.075 + p * 0.008, 0.17 + r() * 0.05, 0.008, 0, 0, 0, { b: 0 })); }
    for (let i = 0; i < 16; i++) s.sfera("mat", ["#e6b8c8", "#f3eee2", "#d98a4a"][i % 3], 0.05, -2.4 + r() * 4.8, 0.5 + r() * 2.3, 0.26, 1, 8);
  });
  // езерото
  const br: [number, number][] = Array.from({ length: 22 }, (_, i) => { const a = (i / 22) * Math.PI * 2, q = 1 + 0.16 * Math.sin(a * 2 + 0.6) + 0.07 * Math.sin(a * 3); return [Math.cos(a) * 1.75 * q, Math.sin(a) * 1.15 * q]; });
  const ez = { x: -1.6, z: 0.35 };
  s.profil("beton", "#8f8a78", br.map(([x, z]) => [x * 1.06, -z * 1.06] as [number, number]), 0.05, ez.x, 0.02, ez.z, { rx: -Math.PI / 2, b: 0 }); s.profil("voda", "#4f98a0", br.map(([x, z]) => [x, -z] as [number, number]), 0.02, ez.x, 0.055, ez.z, { rx: -Math.PI / 2, b: 0 });
  br.forEach(([x, z], i) => { if (i !== 1 && i !== 2) kamak(s, 0.17 + r() * 0.12, ez.x + x * 1.12, ez.z + z * 1.14, 0.0, i + 3, ["#a7a39a", "#8f8c84", "#bdb8ab"][i % 3]); });
  for (let i = 0; i < 4; i++) kamak(s, 0.42 - i * 0.05, ez.x - 0.9 + i * 0.36, ez.z - 1.35 + (i % 2) * 0.1, i % 2 ? 0.28 : 0.02, i + 40, "#9a968c"); s.kutiya("voda", "#bfe3e6", 0.4, 0.55, 0.05, ez.x - 0.42, 0.07, ez.z - 0.96, { rx: 0.14 });
  for (const [x, z] of [[-0.7, 0.3], [0.4, -0.35], [0.85, 0.35], [-0.2, 0.6]]) { s.cil("mat", "#5f9450", 0.15, 0.15, 0.01, ez.x + x, 0.078, ez.z + z, { seg: 16 }); s.sfera("mat", "#f0c6d3", 0.045, ez.x + x + 0.04, 0.105, ez.z + z); }
  for (let i = 0; i < 3; i++) { const f = s.grupa(0, 0, 0, (q) => { q.sfera("mat", i ? "#e8743a" : "#f3eee6", 0.06, 0, 0.082, 0, 0.3, 10); q.kutiya("mat", "#e8743a", 0.08, 0.006, 0.03, -0.09, 0.083, 0); }); s.dvizhi((t) => { const a = -t * 0.35 + i * 2.1; f.position.set(ez.x + Math.cos(a) * (0.7 + i * 0.12), 0, ez.z + Math.sin(a) * 0.5); f.rotation.y = -a - Math.PI / 2; }); }
  // пътеката и терасата
  for (let i = 0; i < 6; i++) s.kutiya("beton", "#d9d4c8", 0.95, 0.05, 0.5, 1.1 + Math.sin(i * 0.8) * 0.16, 0, 3.0 - i * 0.62, { ry: Math.sin(i * 1.3) * 0.12 });
  s.v(2.9, 0, -1.3, 0, () => { for (let i = 0; i < 14; i++) s.kutiya("darvo", i % 3 ? "#b28555" : "#a67a4c", 2.7, 0.045, 0.165, 0, 0.09, -1.15 + i * 0.175); s.kutiya("darvo", "#7d5a39", 2.6, 0.09, 2.3, 0, 0, 0); s.v(0, 0.135, -0.55, 0, () => peyka(s)); });
  for (const [x, z, h] of [[-4.0, -2.4, 3.2], [3.9, -3.0, 3.4]]) s.v(x, 0, z, 0, () => darvo(s, h, undefined, Math.round(h * 9)));
  for (const [x, z, q] of [[-3.95, 1.7, 0.36], [-4.0, 2.6, 0.28], [-0.1, 2.75, 0.24], [2.0, 0.7, 0.26], [4.0, 0.7, 0.34], [-3.3, -1.9, 0.3]]) s.v(x, 0, z, 0, () => hrast(s, q, ["#5f8757", "#7da35c", "#49743f"][Math.round(q * 100) % 3], Math.round(q * 100)));
  s.v(-2.9, 0, 2.6, 0, () => bor(s, 1.2));
  // цветна леха
  for (let i = 0; i < 40; i++) { const x = 0.15 + r() * 0.5, z = 0.2 + r() * 2.4; s.cil("mat", "#5d8a4c", 0.008, 0.01, 0.16, x, 0, z, { seg: 5 }); s.sfera("mat", ["#d9637c", "#f0c24b", "#f6f1e8", "#9a78c2"][i % 4], 0.045, x, 0.18, z, 0.7, 7); }
  s.v(-0.15, 0, 1.75, -1.9, () => chovek(s, { poza: "raboti", cv: Z, pan: "#5b4a3a", kosa: "#d8b45a" })); s.v(2.3, 0, 1.7, -1.0, () => chovek(s, { cv: "#d8cdb8", pan: "#47525a", dalga: true }));
  s.v(3.3, 0, 2.1, 0.5, () => totem(s, telefon({ akc: Z, naslov: "Офертата", izvestie: ["Готова", "По снимките от огледа"], redove: ["Езеро с водопад", "Зелена стена", "Растения и поливане"], buton: "Виж офертата" })));
  return { etiketi: [{ t: "Зелена стена", p: [-0.6, 3.3, -3.0] }, { t: "Езеро", p: [-1.6, 0.6, 0.6] }, { t: "Офертата", p: [3.3, 1.82, 2.1] }], fokus: [-0.9, 0.6, 0.2], ygal: [28, 28] };
}

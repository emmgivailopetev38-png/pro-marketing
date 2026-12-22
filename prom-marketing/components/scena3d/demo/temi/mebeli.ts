/* Мебелно производство: форматен циркуляр, плоскости, сглобяване и готов шкаф. */
import type { Scena } from "../osnova/dvigatel";
import type { Stroitel } from "../osnova/stroitel";
import { tablo } from "../osnova/ekrani";
import { postament, stena } from "../detayli/arhitektura";
import { masa } from "../detayli/mebeli";
import { ekranStena } from "../detayli/tehnika";
import { chovek } from "../detayli/hora";
import { pale } from "../detayli/stoka";
import { sluchai } from "../osnova/teksturi";

export default function mebeli(s: Stroitel): Scena {
  const W = 9.0, D = 6.4, A = "#9a5b2f", P = ["#d8b487", "#c08f5c", "#efe8da", "#8a6040", "#b9c0b4"], r = sluchai(23);
  postament(s, W, D, "beton", "#cfccc4");
  s.v(-W / 2, 0, -D / 2, 0, () => { stena(s, W, 3.3, { t: 0.2, cv: "#ebe6db", perv: "#4a4f53", otvori: [{ x: 0.6, w: 1.9, y: 1.7, h: 1.15, ram: "#4a4f53" }, { x: 2.9, w: 1.9, y: 1.7, h: 1.15, ram: "#4a4f53" }] }); s.v(7.2, 2.05, 0, 0, () => ekranStena(s, tablo({ akc: A, naslov: "Поръчки за мебели", koloni: [{ ime: "Запитване", karti: ["Кухня", "Гардероб"] }, { ime: "Рязане", karti: ["Шкаф"] }, { ime: "Готово", karti: ["Бюро"] }] }), 2.7)); s.kutiya("darvo", "#b98a55", 1.5, 0.75, 0.03, 5.05, 1.35, 0.03); for (let i = 0; i < 7; i++) { const x = 4.45 + i * 0.2; s.cil("darvo", ["#8a5a35", "#c5452f"][i % 2], 0.014, 0.018, 0.13, x, 1.42, 0.07); s.cil("metal", "#c3c8ca", 0.007, 0.007, 0.26, x, 1.55, 0.07); if (i % 3 === 0) s.kutiya("metal", "#8d959a", 0.14, 0.05, 0.05, x, 1.8, 0.07); } });
  s.v(-W / 2, 0, D / 2, Math.PI / 2, () => { stena(s, D, 3.3, { t: 0.2, cv: "#ded8cb", perv: "#4a4f53" }); for (let i = 0; i < 11; i++) s.v(3.2 + i * 0.09, 0, 0.18 + i * 0.05, { rx: -0.09 }, () => s.kutiya("darvo", P[i % 5], 2.1, 2.55, 0.022, 0, 0, 0)); });
  // форматният циркуляр
  s.v(-1.0, 0, -0.75, 0, () => { s.kutiya("boya", "#4f6a58", 1.2, 0.78, 0.8, 0, 0.03, 0, { b: 0.03 }); s.kutiya("metal", "#c9ced1", 1.3, 0.04, 0.95, 0, 0.81, 0); s.kutiya("metal", "#dfe3e4", 0.36, 0.05, 2.8, -0.9, 0.8, 0); s.kutiya("metal", "#aeb5b9", 0.05, 0.03, 2.8, -0.72, 0.85, 0); for (const z of [-0.8, 0.8]) s.kutiya("boya", "#3a4147", 0.12, 0.8, 0.12, -0.9, 0, z); s.kutiya("metal", "#c9ced1", 1.0, 0.04, 0.95, 1.12, 0.81, 0); s.kutiya("boya", "#3a4147", 0.08, 0.8, 0.08, 1.5, 0, 0.35); s.kutiya("boya", "#3a4147", 0.08, 0.8, 0.08, 1.5, 0, -0.35); s.kutiya("metal", "#dfe3e4", 0.05, 0.09, 0.9, 0.75, 0.85, 0); s.kutiya("boya", "#e08a2b", 0.09, 0.14, 0.45, -0.6, 0.98, -0.05, { b: 0.03 }); s.traba("metal", "#8d959a", [[-0.6, 1.1, -0.2], [-0.6, 1.6, -0.6], [0.6, 1.75, -0.7], [0.6, 0.85, -0.6]], 0.035); s.kutiya("darvo", "#d8b487", 1.35, 0.022, 0.85, 0.15, 0.852, 0.05); s.kutiya("mat", "#e9cf9f", 0.5, 0.012, 0.4, -0.5, 0, 0.75, { ry: 0.4 }); });
  const d = s.grupa(-1.6, 0.86, -0.7, (q) => q.v(0, 0, 0, { rz: Math.PI / 2 }, () => { q.cil("hrom", "#e3e7e9", 0.15, 0.15, 0.006, 0, 0, 0, { seg: 36 }); for (let i = 0; i < 12; i++) q.v(0, 0.003, 0, (i * Math.PI) / 6, () => q.kutiya("metal", "#8d959a", 0.02, 0.006, 0.02, 0, -0.003, 0.155)); })); s.dvizhi((t) => { d.rotation.x = t * 9; });
  for (let i = 0; i < 26; i++) { const g = r(); s.kutiya("mat", ["#e3c48f", "#d6b27a"][i % 2], 0.03 + g * 0.05, 0.006, 0.02, -1.9 + r() * 1.6, 0.012, -0.2 + r() * 1.2, { ry: g * 6 }); }
  s.v(-1.85, 0, 0.75, Math.PI - 0.25, () => chovek(s, { poza: "raboti", cv: A, pan: "#3f4e58", kosa: "#2a1d15" }));
  // сглобяване
  s.v(1.7, 0, 0.9, 0, () => { masa(s, 1.9, 0.9, 0.82, "#c9a06d", "#4a4f53"); s.v(-0.1, 0.82, 0, 0.1, () => { for (const x of [-0.45, 0.45]) s.kutiya("darvo", "#c08f5c", 0.02, 0.62, 0.4, x, 0, 0); for (const y of [0, 0.3, 0.6]) s.kutiya("darvo", "#c08f5c", 0.9, 0.02, 0.4, 0, y, 0); s.kutiya("darvo", "#e6d6bb", 0.9, 0.6, 0.008, 0, 0.01, -0.2); }); s.v(0.75, 0.82, 0.25, 0.5, () => { s.kutiya("boya", "#e08a2b", 0.055, 0.12, 0.17, 0, 0.1, 0, { b: 0.015 }); s.kutiya("boya", "#24282b", 0.045, 0.12, 0.055, 0, 0, -0.05); s.cil("metal", "#aeb5b9", 0.012, 0.016, 0.09, 0, 0.12, 0.12, { rx: Math.PI / 2 }); }); });
  s.v(2.9, 0, 0.95, -Math.PI / 2, () => chovek(s, { poza: "raboti", cv: "#5b7a6b", pan: "#39434b", kosa: "#6b4126" }));
  // готовият гардероб
  s.v(1.6, 0, -2.3, 0, () => { s.kutiya("darvo", "#a87848", 1.7, 2.2, 0.6, 0, 0.08, 0); s.kutiya("mat", "#2b2f33", 1.6, 0.08, 0.52, 0, 0, -0.02); for (let i = 0; i < 3; i++) { const x = -0.565 + i * 0.565; s.kutiya("boya", "#f0ebe0", 0.555, 2.18, 0.022, x, 0.09, 0.311, { b: 0.004 }); s.kutiya("boya", "#e6e0d3", 0.4, 1.4, 0.008, x, 0.68, 0.323, { b: 0.004 }); s.kutiya("boya", "#e6e0d3", 0.4, 0.4, 0.008, x, 0.18, 0.323, { b: 0.004 }); s.kutiya("metal", "#c6a25c", 0.014, 0.24, 0.022, x + (i === 1 ? -0.22 : 0.22), 1.05, 0.34); } });
  s.v(3.55, 0, 2.3, 0, () => { pale(s); for (let i = 0; i < 12; i++) s.kutiya("darvo", P[i % 5], 1.2, 0.022, 0.78, (r() - 0.5) * 0.03, 0.122 + i * 0.0235, 0); }); s.v(-3.4, 0, 2.2, 0.1, () => { pale(s); for (let i = 0; i < 6; i++) s.kutiya("mat", "#c79a66", 1.1, 0.09, 0.7, 0, 0.122 + i * 0.094, 0, { b: 0.006 }); for (const x of [-0.3, 0.3]) s.kutiya("mat", "#2f5d8f", 0.02, 0.58, 0.72, x, 0.122, 0); });
  return { etiketi: [{ t: "Рязане", p: [-1.0, 1.95, -0.8] }, { t: "Готов шкаф", p: [1.6, 2.4, -2.2] }, { t: "Сглобяване", p: [1.7, 1.65, 0.9] }], fokus: [0.2, 1.0, -0.4], ygal: [33, 28] };
}

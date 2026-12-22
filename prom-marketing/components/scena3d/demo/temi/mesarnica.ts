/* Месарница: хладилна витрина с месо, куки с колбаси и поръчка по телефона. */
import type { Scena } from "../osnova/dvigatel";
import type { Stroitel } from "../osnova/stroitel";
import { telefon, tabela } from "../osnova/ekrani";
import { sluchai } from "../osnova/teksturi";
import { staya, oblicovka } from "../detayli/arhitektura";
import { totem, kasa } from "../detayli/tehnika";
import { hladVitrina } from "../detayli/targovia";
import { lampaViseshta } from "../detayli/mebeli";
import { chovek } from "../detayli/hora";

export function parzhola(s: Stroitel, x: number, y: number, z: number, ry = 0) { s.v(x, y, z, ry, () => { s.v(0, 0, 0, { rx: -Math.PI / 2 }, () => { s.profil("mat", "#f1dccf", [[-0.1, -0.05], [-0.05, 0.065], [0.05, 0.07], [0.11, 0.02], [0.08, -0.06]], 0.028, 0, 0, 0.014, { b: 0.008 }); s.profil("mat", "#a6322c", [[-0.085, -0.04], [-0.045, 0.045], [0.045, 0.05], [0.09, 0.015], [0.065, -0.045]], 0.034, 0, 0, 0.016, { b: 0.006 }); }); s.cil("mat", "#f0e4d3", 0.014, 0.014, 0.012, 0.055, 0.026, 0.0, { seg: 10 }); }); }
export function kolbas(s: Stroitel, x: number, y: number, z: number, L: number, cv: string, r = 0.03) { s.kapsula("mat", cv, r, L, x, y - L / 2, z); s.cil("mat", "#e9e0cf", 0.004, 0.004, 0.1, x, y + L / 2 - 0.01, z, { seg: 6 }); s.sfera("mat", "#e9e0cf", 0.01, x, y + L / 2 + 0.005, z, 1, 8); }

export default function mesarnica(s: Stroitel): Scena {
  const C = "#8f2f28", r = sluchai(31);
  staya(s, { W: 6.0, D: 4.2, H: 2.85, pod: "plochki", podCv: "#cfcac0",
    zad: { cv: "#efe9dd", perv: "#5b2a25", fn: () => { oblicovka(s, "metro", "#fbfaf6", 0, 6.0, 0.09, 1.95, 0.02); s.kutiya("darvo", "#6f4a32", 3.4, 0.5, 0.04, 2.3, 2.2, 0.03); s.risunka(tabela("СВЕЖО МЕСО", "#6f4a32", "#f4e6cf", 1024, 150), 2.8, 0.41, 2.3, 2.45, 0.052, {}, false);
      s.cil("metal", "#b9bec1", 0.018, 0.018, 3.6, 2.3, 0.15, 0.3, { rz: Math.PI / 2 }); for (const x of [0.6, 4.0]) s.kutiya("metal", "#b9bec1", 0.03, 0.03, 0.3, x, 1.94, 0.15);
      for (let i = 0; i < 17; i++) { const x = 0.7 + i * 0.2; if (i === 5 || i === 11) { s.v(x + 0.05, 1.45, 0.3, 0, () => { s.strug("mat", "#a9593f", [[0.001, -0.28], [0.12, -0.2], [0.15, -0.02], [0.09, 0.2], [0.03, 0.4], [0.001, 0.42]]); s.cil("mat", "#efe3d0", 0.02, 0.02, 0.1, 0, 0.36, 0); }); i++; continue; } kolbas(s, x, 1.66, 0.3, 0.32 + r() * 0.18, ["#8a2f28", "#a4483a", "#6b2a25", "#b86a4a"][i % 4], 0.028 + r() * 0.012); }
      s.kutiya("lak", "#23282b", 1.35, 0.95, 0.03, 5.15, 1.3, 0.03); s.kutiya("darvo", "#8a5f3d", 1.42, 0.05, 0.05, 5.15, 2.25, 0.03); s.kutiya("darvo", "#8a5f3d", 1.42, 0.05, 0.05, 5.15, 1.25, 0.03); for (let i = 0; i < 5; i++) { s.kutiya("mat", "#f4efe4", 0.55 + r() * 0.2, 0.028, 0.004, 4.95, 2.05 - i * 0.16, 0.048); s.kutiya("mat", "#e8b86a", 0.18, 0.028, 0.004, 5.62, 2.05 - i * 0.16, 0.048); } } },
    lyava: { cv: "#e6ddcc", perv: "#5b2a25", otvori: [{ x: 0.5, w: 2.1, y: 0.6, h: 1.8, ram: "#5b2a25" }] } });
  s.v(-0.25, 0, -0.35, 0, () => { hladVitrina(s, 3.4, { cv: C, fn: () => { for (let i = 0; i < 6; i++) { const x = -1.4 + i * 0.56; s.kutiya("metal", "#d5dadc", 0.52, 0.025, 0.64, x, 0.82, 0.02); s.kutiya("mat", "#6f9a55", 0.5, 0.01, 0.05, x, 0.845, 0.31); if (i === 0 || i === 3) for (let k = 0; k < 6; k++) parzhola(s, x - 0.12 + (k % 2) * 0.24, 0.845 + (k % 2) * 0.01, -0.18 + Math.floor(k / 2) * 0.19, 0.3); else if (i === 1) for (let k = 0; k < 10; k++) s.kapsula("mat", "#b8533c", 0.022, 0.2, x - 0.2 + k * 0.045, 0.78, 0.02 + (k % 2) * 0.02, { rx: Math.PI / 2 }); else if (i === 2) for (let k = 0; k < 40; k++) s.sfera("mat", ["#b5483d", "#c4594b", "#a53d34"][k % 3], 0.05, x - 0.18 + r() * 0.36, 0.87 + r() * 0.1, -0.2 + r() * 0.42, 0.8, 7); else if (i === 4) for (let k = 0; k < 4; k++) { s.v(x - 0.12 + (k % 2) * 0.24, 0.9, -0.12 + Math.floor(k / 2) * 0.26, 0.2, () => { s.sfera("mat", "#ecc49a", 0.085, 0, 0, 0, 0.8, 14); for (const q of [-0.07, 0.07]) s.kapsula("mat", "#e6b88a", 0.026, 0.09, q, -0.03, 0.06, { rx: 1.2 }); }); } else for (let k = 0; k < 3; k++) { s.kutiya("mat", "#a8372f", 0.4, 0.09, 0.15, x, 0.845, -0.18 + k * 0.19, { b: 0.03 }); s.kutiya("mat", "#f2e0d3", 0.39, 0.02, 0.14, x, 0.925, -0.18 + k * 0.19, { b: 0.009 }); } s.kutiya("mat", "#fdfcf8", 0.13, 0.08, 0.004, x, 0.85, 0.375, { rx: -0.2 }); } } }); });
  s.v(2.05, 0, -0.35, 0, () => { s.kutiya("darvo", "#a87848", 1.0, 1.02, 0.9); s.kutiya("mramor", "#f2efe9", 1.04, 0.035, 0.94, 0, 1.02, 0); s.v(0.1, 1.055, -0.05, Math.PI, () => kasa(s, telefon({ akc: C, naslov: "Каса", izvestie: ["Готово", "Поръчка"], redove: ["Кайма", "Пържоли"] }))); });
  s.v(-0.9, 0, -1.25, 0, () => { chovek(s, { poza: "raboti", cv: "#f6f4ee", pan: "#3a4248", kosa: "#f6f4ee" }); s.kutiya("plat", C, 0.36, 0.62, 0.02, 0, 0.55, 0.135); }); s.v(0.85, 0, -1.25, 0.1, () => { chovek(s, { poza: "raboti", cv: "#f6f4ee", pan: "#3a4248", kosa: "#5b3420", dalga: true }); s.kutiya("plat", C, 0.36, 0.62, 0.02, 0, 0.55, 0.135); });
  s.v(-0.5, 0, 0.75, Math.PI + 0.1, () => chovek(s, { cv: "#5b7a8c", pan: "#30373d", kosa: "#8a8378" })); for (const x of [-1.4, -0.25, 0.9]) s.v(x, 0, -0.3, 0, () => lampaViseshta(s, 2.05, 2.85, "#5b2a25", 0.19));
  s.v(1.95, 0, 1.25, 0.45, () => totem(s, telefon({ akc: C, naslov: "Поръчка", izvestie: ["Приета", "Готова за взимане"], redove: ["Кайма", "Пържоли", "Час за взимане"], buton: "Потвърди" })));
  return { etiketi: [{ t: "Витрина", p: [-0.3, 1.5, -0.2] }, { t: "Прясно", p: [-0.7, 2.75, -1.9] }, { t: "Поръчка", p: [1.95, 1.82, 1.25] }], fokus: [-0.3, 1.0, -0.2], ygal: [30, 24] };
}

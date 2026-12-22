/* Рекламни табели: светещи букви на фасада, плотер и работна маса. */
import type { Scena } from "../osnova/dvigatel";
import type { Stroitel } from "../osnova/stroitel";
import { tablo, tabela } from "../osnova/ekrani";
import { postament, stena } from "../detayli/arhitektura";
import { ekranStena } from "../detayli/tehnika";
import { masa } from "../detayli/mebeli";
import { chovek } from "../detayli/hora";
import { hrast } from "../detayli/priroda";
import { stalba } from "../detayli/stoka";

/** Обемна буква от правоъгълници: лице, което свети, и цветен борд. */
const BUKVI: Record<string, [number, number, number, number][]> = {
  О: [[0, 0, 0.16, 1], [0.54, 0, 0.16, 1], [0.08, 0, 0.54, 0.17], [0.08, 0.83, 0.54, 0.17]], Т: [[0.27, 0, 0.17, 1], [0, 0.83, 0.71, 0.17]], П: [[0, 0, 0.17, 1], [0.53, 0, 0.17, 1], [0.08, 0.83, 0.54, 0.17]], Е: [[0, 0, 0.17, 1], [0.08, 0, 0.5, 0.17], [0.08, 0.42, 0.42, 0.16], [0.08, 0.83, 0.5, 0.17]], Н: [[0, 0, 0.17, 1], [0.53, 0, 0.17, 1], [0.08, 0.42, 0.54, 0.17]], Р: [[0, 0, 0.17, 1], [0.08, 0.83, 0.5, 0.17], [0.08, 0.38, 0.5, 0.17], [0.46, 0.42, 0.17, 0.54]], В: [[0, 0, 0.17, 1], [0.08, 0.83, 0.46, 0.17], [0.08, 0.42, 0.5, 0.16], [0.08, 0, 0.5, 0.17], [0.47, 0.06, 0.17, 0.4], [0.43, 0.54, 0.17, 0.36]],
};
export function bukvi(s: Stroitel, t: string, h: number, cv: string, svet: string) { const w = 0.86 * h; [...t].forEach((b, i) => { for (const [x, y, a, c] of BUKVI[b] ?? []) { const X = (-t.length * w) / 2 + i * w + 0.07 * h + (x + a / 2) * h; s.kutiya("boya", cv, a * h, c * h, 0.16, X, y * h, 0.12, { b: 0.012 }); s.kutiya("svetlo", svet, a * h - 0.03, c * h - 0.03, 0.02, X, y * h + 0.015, 0.2, { b: 0.004 }); } }); }

export default function tabeli(s: Stroitel): Scena {
  const W = 9.6, D = 6.6, A = "#c23b5a";
  postament(s, W, D, "beton", "#d3d0c8");
  // фасадата
  s.v(-W / 2, 0, -D / 2 + 0.2, 0, () => { stena(s, 5.6, 4.3, { t: 0.3, cv: "#3b4148", perv: "#24282c", otvori: [{ x: 0.5, w: 2.6, y: 0.5, h: 1.95, ram: "#17191b" }, { x: 3.75, w: 1.2, h: 2.4, vid: "vrata", cv: "#22262a" }] }); s.v(2.8, 3.0, 0, 0, () => bukvi(s, "ОТВОРЕНО", 0.62, A, "#ffe9ee")); s.v(1.8, 2.52, 0.0, { rx: 0.5 }, () => s.kutiya("plat", A, 2.9, 0.04, 0.9, 0, 0, 0.45)); s.kutiya("boya", "#24282c", 0.06, 0.5, 0.06, 5.35, 2.75, 0.03); s.v(5.35, 2.6, 0.5, Math.PI / 2, () => { s.kutiya("boya", "#24282c", 0.95, 0.05, 0.05, 0.02, 0.62, 0); s.kutiya("boya", A, 0.72, 0.6, 0.14, -0.05, 0, 0, { b: 0.05 }); s.risunka(tabela("24", A, "#fff", 256, 192), 0.6, 0.45, -0.05, 0.3, 0.073); }); });
  s.v(-2.6, 0, -1.6, 0.15, () => stalba(s, 2.1, "#c5cacd", "metal")); s.v(-1.75, 0, -1.5, Math.PI + 0.2, () => chovek(s, { poza: "raboti", cv: A, pan: "#33424e", kosa: "#2a1d15" }));
  // ателието вдясно
  s.v(W / 2 - 3.9, 0, -D / 2 + 0.2, 0, () => { stena(s, 3.9, 3.0, { t: 0.2, cv: "#eee9e1", perv: "#4a4f53" }); s.v(2.05, 1.85, 0, 0, () => ekranStena(s, tablo({ akc: A, naslov: "Табелите", koloni: [{ ime: "Снимка", karti: ["Фасада"] }, { ime: "Проект", karti: ["Визуализация"] }, { ime: "Монтаж", karti: ["Насрочен"] }] }), 2.4)); });
  // плотерът
  s.v(2.6, 0, -1.55, 0, () => { for (const x of [-0.95, 0.95]) { s.kutiya("boya", "#50575c", 0.1, 0.8, 0.1, x, 0, 0); s.kutiya("boya", "#50575c", 0.1, 0.06, 0.62, x, 0, 0); } s.kutiya("boya", "#e6e8e8", 2.2, 0.32, 0.36, 0, 0.8, 0, { b: 0.05 }); s.kutiya("boya", "#24282c", 1.75, 0.1, 0.06, 0, 0.9, 0.17); s.kutiya("boya", A, 0.3, 0.34, 0.38, 0.98, 0.79, 0, { b: 0.05 }); s.v(-0.02, 0.86, 0.2, { rx: 0.18 }, () => { s.kutiya("mat", "#fbfaf6", 1.5, 0.75, 0.006, 0, -0.75, 0); s.risunka(tabela("НОВО", "#f2c14b", "#c23b5a", 512, 256), 1.4, 0.68, 0, -0.38, 0.0045, {}, false); }); s.cil("mat", "#fbfaf6", 0.09, 0.09, 1.6, 0, 0.42, -0.2, { rz: Math.PI / 2 }); });
  const g = s.grupa(2.6, 0.99, -1.34, (q) => q.kutiya("boya", "#e08a2b", 0.12, 0.13, 0.1, 0, -0.05, 0, { b: 0.015 })); s.dvizhi((t) => { g.position.x = Math.sin(t * 1.7) * 0.68; });
  s.v(1.9, 0, 0.85, 0, () => { masa(s, 2.3, 1.0, 0.85, "#c9a06d", "#4a4f53"); s.v(-0.25, 0.87, 0.05, { rx: -Math.PI / 2 }, () => bukvi(s, "НОВО", 0.42, "#2f6f8f", "#e9f6ff")); s.kutiya("metal", "#c3c8ca", 0.9, 0.006, 0.05, 0.4, 0.855, 0.42, { ry: 0.05 }); for (let i = 0; i < 4; i++) s.cil("mat", ["#c23b5a", "#f2c14b", "#2f6f8f", "#fbfaf6"][i], 0.045, 0.045, 0.9, 0.0, -0.28 + Math.floor(i / 3) * 0.09, -0.15 + (i % 3) * 0.1, { rz: Math.PI / 2 }); });
  s.v(1.9, 0, 1.85, Math.PI + 0.1, () => chovek(s, { poza: "raboti", cv: "#3f6b7a", pan: "#2c3338", kosa: "#6b4126", dalga: true })); s.v(-3.5, 0, 1.6, Math.PI - 0.5, () => chovek(s, { poza: "telefon", cv: "#c9b48f", pan: "#39434b" }));
  for (const x of [-4.45, -1.3]) s.v(x, 0, -2.6, 0, () => { s.kutiya("boya", "#24282c", 0.5, 0.42, 0.5); s.v(0, 0.35, 0, 0, () => hrast(s, 0.28, "#5f8757", Math.round(x + 9))); });
  return { etiketi: [{ t: "Светеща табела", p: [-2.0, 4.05, -2.9] }, { t: "Печат", p: [2.6, 1.4, -1.4] }, { t: "Изработка", p: [1.9, 1.35, 0.9] }], fokus: [-1.0, 1.9, -1.4], ygal: [30, 23] };
}

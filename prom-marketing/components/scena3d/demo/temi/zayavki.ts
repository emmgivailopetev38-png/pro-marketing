/* Заявки по телефона: хладилен склад, бус и телефон, който записва поръчката. */
import type { Scena } from "../osnova/dvigatel";
import type { Stroitel } from "../osnova/stroitel";
import { tablo, tabela, telefon } from "../osnova/ekrani";
import { sluchai } from "../osnova/teksturi";
import { postament, stena } from "../detayli/arhitektura";
import { ekranStena, totem } from "../detayli/tehnika";
import { van } from "../detayli/koli";
import { chovek } from "../detayli/hora";
import { pale, kashon } from "../detayli/stoka";

/** Щайга с плодове или зеленчуци. */
export function shtayga(s: Stroitel, x: number, y: number, z: number, cv: string[], seme = 1) { const r = sluchai(seme * 19); s.v(x, y, z, 0, () => { for (const q of [-0.18, 0.18]) for (let i = 0; i < 2; i++) s.kutiya("darvo", "#d0a871", 0.56, 0.075, 0.012, 0, 0.02 + i * 0.09, q); for (const q of [-0.275, 0.275]) s.kutiya("darvo", "#c59b62", 0.014, 0.18, 0.36, q, 0.01, 0); s.kutiya("darvo", "#b98d57", 0.54, 0.012, 0.35, 0, 0.0, 0); for (let i = 0; i < 28; i++) s.sfera("mat", cv[i % cv.length], 0.042 + r() * 0.012, -0.23 + (i % 7) * 0.077, 0.14 + r() * 0.04, -0.13 + Math.floor(i / 7) * 0.087, 0.95, 9); }); }

export default function zayavki(s: Stroitel): Scena {
  const W = 10.6, D = 6.8, H = 3.1, A = "#2f7d4f";
  postament(s, W, D, "asfalt", "#9a9ea0"); s.kutiya("beton", "#d3d3cd", 6.2, 0.06, 3.7, -2.0, 0, -1.4);
  s.v(-5.1, 0.06, -3.25, 0, () => { stena(s, 6.2, H, { cv: "#eef1f0", perv: "#8d979b" }); s.v(4.55, 2.0, 0, 0, () => ekranStena(s, tablo({ akc: A, naslov: "Заявки за утре", koloni: [{ ime: "Записани", karti: ["Магазин 1", "Магазин 2", "Ресторант"] }, { ime: "Събрани", karti: ["Магазин 3"] }, { ime: "На път", karti: ["Кухня"] }] }), 2.6)); });
  s.v(-5.1, 0.06, 0.45, Math.PI / 2, () => stena(s, 3.7, H, { cv: "#dfe5e3", perv: "#8d979b" }));
  // хладилната камера
  s.v(-3.55, 0.06, -2.3, 0, () => { const c = "#dfe4e6"; s.kutiya("metal", c, 0.12, 2.5, 1.7, -1.2, 0, 0); s.kutiya("metal", c, 0.12, 2.5, 1.7, 1.2, 0, 0); s.kutiya("metal", c, 2.5, 0.12, 1.7, 0, 2.5, 0); s.kutiya("metal", c, 2.3, 2.5, 0.1, 0, 0, -0.8); for (let i = 0; i < 9; i++) s.kutiya("staklo", "#d8eef4", 0.1, 2.35, 0.012, -0.4 + i * 0.13, 0.1, 0.84); s.kutiya("svetlo", "#cfefff", 1.8, 0.03, 0.1, 0, 2.44, 0.3); s.kutiya("boya", "#eef1f2", 1.1, 0.32, 0.4, 0, 2.1, -0.5); for (const x of [-0.28, 0.28]) s.cil("mat", "#30363a", 0.12, 0.12, 0.02, x, 2.25, -0.29, { rx: Math.PI / 2 }); s.v(1.2, 0, 0.88, 1.25, () => { s.kutiya("metal", "#e6eaeb", 0.09, 2.4, 1.2, 0, 0.03, 0.6); s.kutiya("metal", "#7f888d", 0.05, 0.35, 0.05, -0.08, 1.0, 1.05); }); s.v(0, 0, -0.1, 0, () => { pale(s); [["#c8372c", "#b52f26"], ["#e08a2b", "#d47a1e"], ["#5b8f3f", "#6fa34c"]].forEach((c2, i) => { for (const q of [-0.3, 0.3]) for (const z of [-0.2, 0.2]) shtayga(s, q, 0.125 + i * 0.2, z, c2, i * 4 + (q > 0 ? 2 : 1)); }); }); });
  s.v(-0.6, 0.06, -1.3, 0.1, () => { pale(s); for (let i = 0; i < 2; i++) for (const q of [-0.3, 0.3]) for (const z of [-0.2, 0.2]) shtayga(s, q, 0.125 + i * 0.2, z, i ? ["#e9c23c", "#ddb12c"] : ["#5b8f3f", "#79a94f"], i * 5 + 3); });
  s.v(-2.1, 0.06, -0.15, 0.7, () => { chovek(s, { poza: "nosi", cv: A, pan: "#2f3a40", kosa: "#2a1d15" }); shtayga(s, 0, 0.98, 0.38, ["#c8372c", "#d9483a"], 9); });
  s.v(3.75, 0, 0.1, -Math.PI / 2, () => { van(s, "#f5f5f1", { ivica: A, tabela: tabela("СВЕЖИ ПРОДУКТИ", "#f5f5f1", A) }); s.kutiya("boya", "#e6e9e9", 1.0, 0.24, 0.9, 0.2, 2.35, 0, { b: 0.05 }); for (let i = 0; i < 6; i++) s.kutiya("mat", "#50585d", 0.02, 0.13, 0.7, 0.71, 2.41, 0); });
  // телефонът, който звъни
  s.v(-1.5, 0, 2.0, 0.35, () => { s.v(0, 0, 0, { s: 1.2 }, () => totem(s, telefon({ akc: A, naslov: "Обаждане", izvestie: ["Записана заявка", "Без да вдигате телефона"], redove: ["Домати", "Картофи", "Доставка утре"], buton: "Към склада" }))); });
  const v = [0, 1, 2].map(() => s.grupa(-1.5, 2.5, 2.0, (q) => q.v(0, 0, 0, { rx: Math.PI / 2 }, () => q.strug("svetlo", A, [[0.3, -0.012], [0.33, -0.012], [0.33, 0.012], [0.3, 0.012], [0.3, -0.012]], 0, 0, 0, { seg: 40 })), 0.4)); s.dvizhi((t) => v.forEach((g, i) => { const q = (t * 0.7 + i / 3) % 1; g.scale.setScalar(0.35 + q * 1.25); g.visible = q < 0.88; }));
  s.v(-0.3, 0, 2.5, -2.3, () => chovek(s, { poza: "telefon", cv: "#c47a3a", pan: "#39434b", kosa: "#6b4126", dalga: true })); kashon(s, 0.42, 0.3, 0.34, 1.7, 0, 1.9, 0.3); kashon(s, 0.36, 0.26, 0.3, 1.72, 0.3, 1.9, 0.1);
  return { etiketi: [{ t: "Обаждане", p: [-1.5, 2.95, 2.0] }, { t: "Хладилна камера", p: [-3.5, 2.8, -1.9] }, { t: "Доставка", p: [3.75, 2.75, 0.0] }], fokus: [-1.6, 1.3, 0.4], ygal: [31, 26] };
}

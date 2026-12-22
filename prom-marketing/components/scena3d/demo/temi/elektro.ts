/* Енергия за фирми: подстанция, стълбове, соларни панели и табло с договорите. */
import type { Scena } from "../osnova/dvigatel";
import type { Stroitel } from "../osnova/stroitel";
import { grafika } from "../osnova/ekrani";
import { postament } from "../detayli/arhitektura";
import { ekranStena } from "../detayli/tehnika";
import { chovek } from "../detayli/hora";
import { van } from "../detayli/koli";
import { hrast, darvo } from "../detayli/priroda";
import { vrazka } from "./platforma";

function stalb(s: Stroitel, h: number) { const c = "#a4acb0", L = Math.hypot(h, 0.7); for (const x of [-1, 1]) for (const z of [-1, 1]) s.v(x * 0.75, 0, z * 0.75, { rz: x * 0.085, rx: -z * 0.085 }, () => s.kutiya("metal", c, 0.09, L, 0.09)); for (let i = 0; i < 6; i++) { const y = (i * h) / 6.4 + 0.35, q = 0.75 - (y / h) * 0.7, y2 = y + h / 6.6; for (let k = 0; k < 4; k++) s.v(0, 0, 0, (k * Math.PI) / 2, () => { s.traba("metal", c, [[-q, y, q], [q - 0.1, y2, q - 0.1]], 0.024, { ostar: true }); s.traba("metal", c, [[-q, y, q], [q, y, q]], 0.024); }); } for (const [y, w] of [[h * 0.72, 2.0], [h * 0.9, 1.5]]) { s.kutiya("metal", c, w * 2, 0.1, 0.14, 0, y, 0); for (const x of [-w, w]) { s.traba("metal", c, [[x, y + 0.06, 0], [0, y + 0.75, 0]], 0.025); for (let i = 0; i < 5; i++) s.cil("lak", "#7a4a3a", 0.075, 0.09, 0.05, x, y - 0.12 - i * 0.09, 0); } } }

export default function elektro(s: Stroitel): Scena {
  const W = 14, D = 10, A = "#d07a1f";
  postament(s, W, D, "treva", "#8fb06b"); s.kutiya("beton", "#cfcbc1", 6.2, 0.06, 4.8, -3.4, 0, -1.6); s.kutiya("asfalt", "#8d9296", W, 0.04, 1.9, 0, 0, D / 2 - 0.95);
  s.v(-5.2, 0.06, -3.2, 0.0, () => stalb(s, 7.2)); s.v(5.4, 0, -3.6, 0, () => stalb(s, 7.2));
  for (const [y, w] of [[5.18, 2.0], [6.48, 1.5]]) for (const q of [-1, 1]) s.traba("mat", "#363c40", Array.from({ length: 9 }, (_, i) => [-5.2 + q * w + (i * 10.6) / 8, y - 0.55 - Math.sin((Math.PI * i) / 8) * 0.75, -3.2 - (i * 0.4) / 8] as [number, number, number]), 0.02);
  // трансформаторът
  s.v(-3.2, 0.06, -1.5, 0, () => { s.kutiya("beton", "#b9b6ad", 2.5, 0.22, 1.7); s.kutiya("boya", "#7f8d86", 1.7, 1.35, 0.9, 0, 0.22, 0, { b: 0.04 }); for (const z of [-1, 1]) for (let i = 0; i < 13; i++) s.kutiya("boya", "#75837c", 0.05, 1.1, 0.24, -0.72 + i * 0.12, 0.34, z * 0.58, { b: 0.01 }); for (let i = 0; i < 3; i++) { const x = -0.5 + i * 0.5; s.cil("lak", "#7a4a3a", 0.05, 0.08, 0.55, x, 1.57, 0); for (let k = 0; k < 5; k++) s.cil("lak", "#7a4a3a", 0.12, 0.13, 0.03, x, 1.62 + k * 0.09, 0); s.cil("metal", "#c3c8ca", 0.03, 0.03, 0.12, x, 2.1, 0); s.traba("mat", "#363c40", [[x, 2.2, 0], [x - 0.6, 3.2, -0.8], [-2.0 + i * 0.1, 4.6, -1.7]], 0.018); } s.cil("boya", "#7f8d86", 0.2, 0.2, 1.2, 0, 1.45, -0.65, { rz: Math.PI / 2 }); s.kutiya("mat", "#e9b92c", 0.3, 0.27, 0.01, 0.6, 0.9, 0.71); s.v(0.6, 0.92, 0.717, 0, () => s.profil("mat", "#1d2022", [[-0.02, 0], [0.06, 0.12], [0.01, 0.12], [0.04, 0.22], [-0.05, 0.09], [0.0, 0.09]], 0.004, 0, 0, 0, { b: 0 })); });
  s.v(-5.3, 0.06, -0.2, 0, () => { for (let i = 0; i < 3; i++) { s.kutiya("boya", "#dfe3e2", 0.72, 1.75, 0.6, i * 0.76, 0, 0, { b: 0.015 }); s.kutiya("boya", "#c7cdcc", 0.6, 1.5, 0.012, i * 0.76, 0.12, 0.305); s.kutiya("svetlo", ["#46d183", "#46d183", "#ffb43d"][i], 0.08, 0.05, 0.01, i * 0.76, 1.5, 0.315); s.kutiya("metal", "#6d7478", 0.03, 0.14, 0.03, i * 0.76 + 0.22, 0.85, 0.32); } });
  for (let i = 0; i < 22; i++) { const x = -6.5 + i * 0.285; if (i > 15 && i < 20) continue; s.kutiya("metal", "#9da5a9", 0.03, 1.15, 0.03, x, 0.06, 0.8); } for (const y of [0.25, 0.7, 1.15]) s.kutiya("metal", "#9da5a9", 4.5, 0.03, 0.03, -4.25, y, 0.8);
  // соларното поле
  for (let r = 0; r < 3; r++) for (let i = 0; i < 2; i++) s.v(2.6 + i * 2.35, 0, -2.0 + r * 1.75, 0, () => { for (const x of [-0.85, 0.85]) { s.kutiya("metal", "#b9bfc2", 0.06, 0.4, 0.06, x, 0, 0.42); s.kutiya("metal", "#b9bfc2", 0.06, 0.95, 0.06, x, 0, -0.42); } s.v(0, 0.67, 0, { rx: 0.52 }, () => { s.kutiya("metal", "#cdd2d5", 2.24, 0.045, 1.24, 0, 0, 0); s.kutiya("lak", "#223a5e", 2.18, 0.012, 1.18, 0, 0.042, 0); for (let k = 1; k < 8; k++) s.kutiya("metal", "#8ea0b8", 0.012, 0.014, 1.18, -1.09 + k * 0.2725, 0.042, 0, { b: 0 }); for (let k = 1; k < 4; k++) s.kutiya("metal", "#8ea0b8", 2.18, 0.014, 0.012, 0, 0.042, -0.59 + k * 0.295, { b: 0 }); }); });
  s.v(-5.1, 0, 2.5, 0.35, () => { s.v(0, 3.1, 0, 0, () => ekranStena(s, grafika({ akc: A, naslov: "Потребление на фирмата", redove: ["Фактурите", "Договорът", "Офертата"] }), 3.6)); for (const x of [-1.35, 1.35]) { s.kutiya("boya", "#2a2e32", 0.12, 3.1, 0.09, x, 0, -0.05); s.kutiya("boya", "#2a2e32", 0.14, 0.06, 1.1, x, 0, 0); } });
  s.v(-0.9, 0.04, 4.1, Math.PI, () => van(s, "#f4f2ec", { ivica: A })); s.v(-3.0, 0.06, 0.3, 0.4, () => chovek(s, { poza: "raboti", cv: A, pan: "#33424e", kosa: "#f0c23a" })); s.v(-2.9, 0, 2.7, -1.2, () => chovek(s, { cv: "#3c5a72", pan: "#2a3036" }));
  vrazka(s, [-2.6, 2.4, -1.2], [-4.7, 3.2, 2.45], 1.0, A); vrazka(s, [3.8, 1.2, -0.2], [-3.9, 3.2, 2.2], 2.2, A);
  s.v(6.1, 0, 1.9, 0, () => darvo(s, 2.6, undefined, 5)); for (const x of [-6.4, -5.6, -4.8]) s.v(x, 0, 1.5, 0, () => hrast(s, 0.3, "#5f8757", Math.round(x * 5 + 40)));
  return { etiketi: [{ t: "Подстанция", p: [-3.2, 2.9, -1.4] }, { t: "Соларно поле", p: [3.8, 1.75, -1.0] }, { t: "Офертата", p: [-5.1, 3.35, 2.5] }], fokus: [-3.4, 1.8, 0.4], ygal: [28, 24] };
}

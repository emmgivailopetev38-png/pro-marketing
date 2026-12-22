/* LED шоурум: ниши със светлинни ленти, лампи, ролки и съвет по телефона. */
import type { Scena } from "../osnova/dvigatel";
import type { Stroitel } from "../osnova/stroitel";
import { telefon, tablo } from "../osnova/ekrani";
import { staya } from "../detayli/arhitektura";
import { tezgyah, lampaViseshta } from "../detayli/mebeli";
import { ekranStena, totem } from "../detayli/tehnika";
import { chovek } from "../detayli/hora";
import { kashon } from "../detayli/stoka";

export default function led(s: Stroitel): Scena {
  const A = "#d08a1e", T = ["#ffb45a", "#ffd9a0", "#fff4df", "#cfe4ff"];
  staya(s, { W: 6.0, D: 4.3, H: 2.85, pod: "beton", podCv: "#77797b",
    zad: { cv: "#2a2d32", perv: "#1b1d20", fn: () => { for (let i = 0; i < 4; i++) { const x = 0.62 + i * 0.86; s.kutiya("boya", "#1b1e21", 0.78, 1.95, 0.14, x, 0.45, 0.07); s.kutiya("mat", T[i], 0.68, 1.85, 0.01, x, 0.5, 0.142); for (const q of [-0.32, 0.32]) s.kutiya("svetlo", T[i], 0.025, 1.82, 0.02, x + q, 0.515, 0.155); for (const y of [0.515, 2.31]) s.kutiya("svetlo", T[i], 0.66, 0.025, 0.02, x, y, 0.155); s.kutiya("darvo", "#6f4a32", 0.6, 0.03, 0.16, x, 1.05, 0.2); s.strug("lak", ["#e9e4d8", "#3f6a5e", "#b0543a", "#3d4f6b"][i], [[0.04, 0], [0.075, 0.08], [0.03, 0.2], [0.04, 0.23]], x, 1.08, 0.2); } s.v(4.95, 1.75, 0, 0, () => ekranStena(s, tablo({ akc: A, tamno: true, naslov: "Поръчки", koloni: [{ ime: "Въпрос", karti: ["Лента 5 м", "Захранване"] }, { ime: "Избрано", karti: ["Комплект"] }, { ime: "Пратено", karti: ["Днес"] }] }), 1.85)); } },
    lyava: { cv: "#34383d", perv: "#1b1d20", fn: () => { for (let i = 0; i < 3; i++) { const x = 0.75 + i * 1.3; s.strug("svetlo", T[(i + 1) % 4], [[0.36, 0], [0.4, 0], [0.4, 0.035], [0.36, 0.035], [0.36, 0]], x, 1.65, 0.02, { rx: Math.PI / 2, seg: 44 }); s.strug("boya", "#15171a", [[0.34, 0], [0.42, 0], [0.42, 0.02], [0.34, 0.02], [0.34, 0]], x, 1.65, 0.0, { rx: Math.PI / 2, seg: 44 }); } s.kutiya("svetlo", "#fff1d6", 4.1, 0.03, 0.03, 2.1, 0.12, 0.03); } } });
  s.v(0.35, 0, -0.35, 0, () => { tezgyah(s, 2.5, 0.75, 0.98, { cv: "#8a6040", plot: "#2f3337", led: T[1] });
    for (let i = 0; i < 4; i++) s.v(-0.95 + i * 0.4, 0.98, 0.08, { rx: -0.0 }, () => { s.strug("boya", "#e6e8e8", [[0.03, 0], [0.13, 0], [0.13, 0.008], [0.03, 0.008]], 0, 0, 0); s.strug("svetlo", T[i], [[0.05, 0.01], [0.115, 0.01], [0.115, 0.03], [0.05, 0.03]], 0, 0, 0, { seg: 40 }); s.strug("boya", "#e6e8e8", [[0.03, 0.03], [0.13, 0.03], [0.13, 0.038], [0.03, 0.038]], 0, 0, 0); });
    for (let i = 0; i < 4; i++) s.v(0.72 + i * 0.13, 0.98, -0.12, 0, () => { s.cil("metal", "#b9bfc2", 0.018, 0.018, 0.04); s.strug("svetlo", T[i], [[0.02, 0.04], [0.045, 0.1], [0.045, 0.13], [0.025, 0.16], [0.001, 0.165]]); }); s.kutiya("metal", "#c3c8ca", 0.24, 0.05, 0.1, 0.85, 0.98, 0.15); for (let i = 0; i < 7; i++) s.kutiya("mat", "#5a6166", 0.014, 0.006, 0.07, 0.77 + i * 0.027, 1.029, 0.15); s.traba("mat", "#c5373a", [[0.97, 1.0, 0.15], [1.05, 1.0, 0.24], [0.5, 0.99, 0.27], [0.32, 1.0, 0.15]], 0.006); });
  s.v(0.35, 0, -1.15, 0, () => chovek(s, { poza: "raboti", cv: "#3f4a52", pan: "#23272a", kosa: "#6b4126", dalga: true })); s.v(-0.3, 0, 0.65, Math.PI + 0.15, () => chovek(s, { poza: "raboti", cv: "#c9b48f", pan: "#39434b", kosa: "#2a1d15" }));
  ([["#c6a25c", 0.24, 1.9], ["#e9e4d8", 0.18, 2.1], ["#1f2225", 0.2, 1.8], ["#b0543a", 0.17, 2.05], ["#3f6a5e", 0.2, 1.95]] as const).forEach(([c, q, y], i) => s.v(-1.05 + i * 0.7, 0, -0.35 + (i % 2) * 0.2, 0, () => lampaViseshta(s, y, 2.8, c, q))); s.kutiya("boya", "#15171a", 3.6, 0.05, 0.09, 0.35, 2.8, -0.25); for (const x of [-1.4, 2.1]) s.cil("boya", "#15171a", 0.02, 0.02, 2.8, x, 0, -0.95);
  for (let i = 0; i < 3; i++) kashon(s, 0.5, 0.2, 0.34, 2.45, i * 0.2, -1.55, i * 0.06, ["#e9e4d8", "#c79a66", "#e9e4d8"][i]);
  s.v(-1.9, 0, 0.9, 0.5, () => { s.kutiya("darvo", "#6f4a32", 0.9, 0.45, 0.9, 0, 0, 0); s.v(0, 0.45, 0, 0, () => { for (let i = 0; i < 4; i++) s.v(0, i * 0.13, 0, i * 0.4, () => s.strug("svetlo", T[i], [[0.3 - i * 0.05, 0], [0.33 - i * 0.05, 0], [0.33 - i * 0.05, 0.03], [0.3 - i * 0.05, 0.03], [0.3 - i * 0.05, 0]], 0, 0.06, 0, { seg: 40 })); s.cil("metal", "#c6a25c", 0.012, 0.03, 0.62); }); });
  s.v(2.15, 0, 1.15, 0.5, () => totem(s, telefon({ akc: A, naslov: "Съвет", izvestie: ["Отговорено", "Точното захранване"], redove: ["Дължина на лентата", "Подходящ модел", "Добавено в поръчката"], buton: "Поръчай" })));
  return { etiketi: [{ t: "Топло и студено", p: [-1.1, 2.6, -1.9] }, { t: "Точен съвет", p: [2.15, 1.82, 1.15] }, { t: "Ленти", p: [0.0, 1.3, -0.2] }], fokus: [0.2, 1.1, -0.4] };
}

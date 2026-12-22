/* Фирми към фирми: маса за срещи, ръкостискане и табло със сделките. */
import type { Scena } from "../osnova/dvigatel";
import type { Stroitel } from "../osnova/stroitel";
import { tablo, grafika } from "../osnova/ekrani";
import { staya, letvi } from "../detayli/arhitektura";
import { masa, stolOfis, kilim, lampaViseshta, raft } from "../detayli/mebeli";
import { ekranStena, laptop } from "../detayli/tehnika";
import { chovek } from "../detayli/hora";
import { chasha, hartii, papki, knigi } from "../detayli/stoka";
import { rastenie } from "../detayli/priroda";

export default function b2b(s: Stroitel): Scena {
  const A = "#23558c";
  staya(s, { W: 6.2, D: 4.4, H: 2.85, pod: "parket", podCv: "#a97f57",
    zad: { cv: "#e8e9e6", perv: "#2a2f34", fn: () => { letvi(s, 0.0, 1.9, 0.09, 2.7, "#8a6040"); s.v(3.55, 1.95, 0, 0, () => ekranStena(s, tablo({ akc: A, naslov: "Сделки с фирми", koloni: [{ ime: "Запитване", karti: ["Фирма А", "Фирма Б", "Фирма В"] }, { ime: "Оферта", karti: ["Фирма Г", "Фирма Д"] }, { ime: "Договор", karti: ["Фирма Е"] }] }), 2.9)); s.v(5.75, 0, 0.18, 0, () => raft(s, 0.8, 2.0, 0.32, 5, { cv: "#8a6040" }, (y, i) => { if (i % 2) papki(s, 6, [A, "#30363b", "#c9c3b5"], -0.36, y, 0); else knigi(s, 0.6, -0.36, y, 0); })); } },
    lyava: { cv: "#d4dae0", perv: "#2a2f34", otvori: [{ x: 0.5, w: 3.3, y: 0.2, h: 2.3, ram: "#2a2f34" }] } });
  s.v(0.2, 0, -0.1, 0, () => { kilim(s, 3.9, 2.6, "#c9ccd0", A); masa(s, 2.7, 1.1, 0.75, "#c79a6a", "#2a2f34"); for (const x of [-0.8, 0.05, 0.9]) { s.v(x, 0, -0.88, 0, () => stolOfis(s, "#39434c")); s.v(x + 0.05, 0, 0.92, Math.PI, () => stolOfis(s, "#39434c")); }
    s.v(-0.8, 0, -0.82, 0, () => chovek(s, { poza: "sednal", cv: "#2c3f55", pan: "#262b30", kosa: "#2a1d15" })); s.v(0.05, 0, -0.82, 0, () => chovek(s, { poza: "sednal", cv: "#e7e0d3", pan: "#39424a", kosa: "#6b4126", dalga: true })); s.v(0.95, 0, 0.86, Math.PI, () => chovek(s, { poza: "sednal", cv: "#7a8790", pan: "#2c3136", kosa: "#c9c4ba" }));
    s.v(-0.8, 0.752, -0.22, Math.PI, () => laptop(s, grafika({ akc: A, naslov: "Клиенти", redove: ["Активни", "Нови", "Чакат"] }), 0.38)); s.v(0.95, 0.752, 0.22, 0, () => laptop(s, tablo({ akc: A, naslov: "Оферта", koloni: [{ ime: "Модули", karti: ["Склад", "Фактури"] }, { ime: "Цена", karti: ["Готова"] }] }), 0.38)); hartii(s, 6, 0.1, 0.752, -0.2); hartii(s, 3, 0.4, 0.752, 0.2); chasha(s, 0.38, 0.752, -0.3); chasha(s, -0.35, 0.752, 0.25, A); chasha(s, 1.25, 0.752, -0.1);
    for (const x of [-0.8, 0, 0.8]) s.v(x, 0, 0, 0, () => lampaViseshta(s, 1.95, 2.85, "#2b2f33", 0.15)); });
  s.v(2.45, 0, 1.25, -0.9, () => chovek(s, { poza: "raboti", cv: A, pan: "#22282c", kosa: "#4b3020" })); s.v(1.85, 0, 1.65, 2.25, () => chovek(s, { poza: "raboti", cv: "#d9d2c5", pan: "#4a525a", kosa: "#2a1d15" }));
  s.v(-2.6, 0, 1.75, 0, () => rastenie(s, 1.4, "fikus", "#30363b", 9));
  return { etiketi: [{ t: "Сделките", p: [0.45, 2.6, -2.1] }, { t: "Среща", p: [0.2, 1.4, -0.2] }, { t: "Договорено", p: [2.15, 1.95, 1.45] }], fokus: [0.4, 1.0, 0] };
}

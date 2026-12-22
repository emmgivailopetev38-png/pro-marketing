/* Обучение в барбършоп: маса с лаптопи, екран с програмата, стол зад курсиста. */
import type { Scena } from "../osnova/dvigatel";
import type { Stroitel } from "../osnova/stroitel";
import { grafika, tablo, tabela } from "../osnova/ekrani";
import { staya, oblicovka, spotove } from "../detayli/arhitektura";
import { masa, stol, kilim } from "../detayli/mebeli";
import { ekranStena, laptop } from "../detayli/tehnika";
import { chovek } from "../detayli/hora";
import { chasha, hartii, knigi } from "../detayli/stoka";
import { rastenie } from "../detayli/priroda";
import { brasnarskiStol, ogledaloMyasto } from "./barber";

export default function obuchenie(s: Stroitel): Scena {
  staya(s, {
    W: 5.6, D: 4.1, H: 2.7, pod: "parket", podCv: "#a97a52",
    zad: { cv: "#2f3438", perv: "#1f2225", fn: () => {
      oblicovka(s, "tukla", "#8f8a84", 0.02, 1.55, 0.085, 2.6, 0.03);
      s.v(0.85, 0, 0.03, 0, () => ogledaloMyasto(s));
      s.v(3.55, 1.62, 0, 0, () => ekranStena(s, tablo({ akc: "#c9281f", tamno: true, naslov: "Програма на обучението", koloni: [{ ime: "Уча", karti: ["Реклами", "Отговори", "График"] }, { ime: "Пробвам", karti: ["Рецепционист", "Публикации"] }, { ime: "Готово", karti: ["Първа версия"] }] }), 2.5));
      s.v(3.5, 2.55, 0.8, 0, () => spotove(s, 2.6, 4));
    } },
    lyava: { cv: "#e4ded3", otvori: [{ x: 0.7, w: 1.9, y: 0.75, h: 1.55, ram: "#22262a" }], fn: () => { s.risunka(tabela("AI КЛАС", "#c9281f", "#fff", 512, 128), 0.86, 0.215, 3.35, 1.75, 0.012, {}, false); } },
  });
  s.v(-1.95, 0, -1.0, 3.0, () => brasnarskiStol(s, "#2b2f33"));
  s.v(0.35, 0, 0.55, 0, () => {
    kilim(s, 3.1, 2.1, "#b7afa3", "#8f2a22");
    masa(s, 2.0, 0.85, 0.75, "#c89b6c");
    s.v(-0.48, 0.752, 0.02, Math.PI + 0.12, () => laptop(s, grafika({ akc: "#c9281f", naslov: "Публикации", redove: ["Готов текст", "Снимка", "График"] }), 0.42));
    s.v(0.5, 0.752, 0.05, Math.PI - 0.2, () => laptop(s, tablo({ akc: "#c9281f", naslov: "Моят асистент", koloni: [{ ime: "Въпрос", karti: ["Свободен час?"] }, { ime: "Отговор", karti: ["Записан"] }] }), 0.42));
    hartii(s, 6, 0.02, 0.752, 0.18); chasha(s, 0.86, 0.752, 0.2); chasha(s, -0.86, 0.752, -0.2, "#c9281f");
    for (const x of [-0.5, 0.5]) { s.v(x, 0, -0.78, 0, () => stol(s, "#4a5258")); s.v(x, 0, -0.72, 0, () => chovek(s, { poza: "sednal", cv: x < 0 ? "#d8d0c3" : "#5f7380", pan: "#343a40", kosa: x < 0 ? "#2a1d15" : "#6a4a30" })); }
  });
  s.v(2.2, 0, -0.75, -0.75, () => chovek(s, { poza: "raboti", cv: "#c9281f", pan: "#2b3035", kosa: "#33241a" }));
  s.v(-2.35, 0, 1.45, 0, () => rastenie(s, 1.25, "fikus", "#2a2e31", 6));
  s.kutiya("darvo", "#6f4a32", 0.9, 0.03, 0.24, 2.0, 0.42, -1.9); knigi(s, 0.8, 1.6, 0.45, -1.9);
  return { etiketi: [{ t: "Програмата", p: [0.9, 2.35, -1.95] }, { t: "Учиш на живо", p: [0.35, 1.45, 0.1] }, { t: "Салонът", p: [-1.95, 1.5, -1.0] }], fokus: [0.4, 0.9, 0.2] };
}

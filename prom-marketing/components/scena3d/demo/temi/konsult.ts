/* Консултант: среща на масата, папка с условия и готов профил на екрана. */
import type { Scena } from "../osnova/dvigatel";
import type { Stroitel } from "../osnova/stroitel";
import { dokument, grafika, telefon } from "../osnova/ekrani";
import { staya, letvi } from "../detayli/arhitektura";
import { kilim, kreslo, masaKragla, raft, lampaViseshta } from "../detayli/mebeli";
import { ekranStena, laptop, totem } from "../detayli/tehnika";
import { chovek } from "../detayli/hora";
import { chasha, hartii, knigi, papki } from "../detayli/stoka";
import { rastenie } from "../detayli/priroda";

export default function konsult(s: Stroitel): Scena {
  const A = "#2b6777";
  staya(s, { W: 5.6, D: 4.2, H: 2.8, pod: "parket", podCv: "#c0956a",
    zad: { cv: "#dfe8e8", perv: "#f7f5f0", fn: () => { letvi(s, 3.6, 2.0, 0.09, 2.6, "#b98a5c"); s.v(2.35, 1.85, 0, 0, () => ekranStena(s, grafika({ akc: A, naslov: "Профилът на клиента", redove: ["Документи", "Условия", "Следваща стъпка"] }), 2.0)); s.v(0.65, 0, 0.18, 0, () => raft(s, 0.95, 2.1, 0.32, 5, { cv: "#d8b487" }, (y, i) => { if (i % 2) papki(s, 9, [A, "#c98a2e", "#e6e0d2"], -0.42, y, 0); else knigi(s, 0.62, -0.42, y, 0); })); } },
    lyava: { cv: "#e9e4d9", perv: "#f7f5f0", otvori: [{ x: 0.7, w: 2.6, y: 0.4, h: 2.0 }] } });
  s.v(0.1, 0, 0.2, 0, () => { kilim(s, 3.1, 2.7, "#e4ddcd", A); masaKragla(s, 0.62, 0.74, "#c79a6a", "darvo");
    for (const [x, z, q, c] of [[-1.0, -0.35, 1.2, "#5e8c93"], [1.0, -0.35, -1.2, "#5e8c93"], [0, 1.05, Math.PI, "#d1a25e"]] as const) s.v(x, 0, z, q, () => kreslo(s, c));
    s.v(-0.95, 0, -0.33, 1.2, () => chovek(s, { poza: "sednal", cv: A, pan: "#2b3136", kosa: "#5b3420", dalga: true })); s.v(0.95, 0, -0.33, -1.2, () => chovek(s, { poza: "sednal", cv: "#d8cdb8", pan: "#3f4a52", kosa: "#2a1d15" }));
    s.v(-0.22, 0.74, -0.12, 1.2 + Math.PI, () => laptop(s, grafika({ akc: A, naslov: "Сравнение", redove: ["Вариант 1", "Вариант 2", "Вариант 3"] }), 0.34)); hartii(s, 4, 0.25, 0.745, 0.05); s.v(0.25, 0.768, 0.05, { rx: -Math.PI / 2, rz: 0.1 }, () => s.risunka(dokument({ naslov: "Условия", akc: A, podpis: true }), 0.21, 0.297, 0, 0, 0, {}, false)); chasha(s, 0.05, 0.74, 0.36); chasha(s, -0.05, 0.74, -0.4, "#d1a25e"); });
  s.v(0.1, 0, 0.2, 0, () => lampaViseshta(s, 1.95, 2.8, "#c6a25c", 0.26)); s.v(-2.3, 0, -1.45, 0, () => rastenie(s, 1.3, "fikus", "#f1ede4", 4));
  s.v(-2.1, 0, 1.35, 0.4, () => totem(s, telefon({ akc: A, naslov: "Напомняне", izvestie: ["Изпратено", "Клиентът потвърди"], redove: ["Документите са вътре", "Обобщение от срещата", "Дата за следващата"], buton: "Към клиента" })));
  return { etiketi: [{ t: "Среща", p: [0.1, 1.3, 0.1] }, { t: "Готов профил", p: [-0.4, 2.5, -2.0] }, { t: "Напомняне", p: [-2.1, 1.82, 1.35] }], fokus: [0.2, 0.9, 0.2] };
}

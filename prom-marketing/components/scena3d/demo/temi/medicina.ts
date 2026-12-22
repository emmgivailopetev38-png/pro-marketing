/* Трудова медицина: кушетка, кантар, апарат за кръвно и картони на екрана. */
import type { Scena } from "../osnova/dvigatel";
import type { Stroitel } from "../osnova/stroitel";
import { tablo, telefon, dokument } from "../osnova/ekrani";
import { staya, zavesi } from "../detayli/arhitektura";
import { buro, stolOfis, stol, shkaf } from "../detayli/mebeli";
import { ekranStena, monitor, klaviatura, totem } from "../detayli/tehnika";
import { mivka } from "../detayli/banya";
import { chovek } from "../detayli/hora";
import { burkan, butilka, hartii, knigi } from "../detayli/stoka";

export function kushetka(s: Stroitel, cv = "#5d9aa8", L = 1.95) { s.kutiya("metal", "#c9ced1", L - 0.1, 0.05, 0.58, 0, 0.5, 0); for (const x of [-L / 2 + 0.12, L / 2 - 0.12]) for (const z of [-0.25, 0.25]) { s.cil("metal", "#c9ced1", 0.018, 0.018, 0.5, x, 0.02, z); s.cil("mat", "#24282b", 0.026, 0.026, 0.02, x, 0, z); } for (const z of [-0.25, 0.25]) s.cil("metal", "#c9ced1", 0.012, 0.012, L - 0.24, 0, 0.18 - (L - 0.24) / 2, z, { rz: Math.PI / 2 }); s.kutiya("plat", cv, L * 0.68, 0.1, 0.64, L * 0.16, 0.55, 0, { b: 0.035 }); s.v(-L * 0.18, 0.55, 0, { rz: -0.42 }, () => s.kutiya("plat", cv, L * 0.32, 0.1, 0.64, -L * 0.16, 0, 0, { b: 0.035 })); s.kutiya("mat", "#fbfbf8", L * 0.66, 0.006, 0.44, L * 0.16, 0.648, 0); s.v(-L * 0.18, 0.55, 0, { rz: -0.42 }, () => s.kutiya("plat", "#fbfbf8", 0.3, 0.07, 0.44, -L * 0.2, 0.1, 0, { b: 0.03 })); }

export default function medicina(s: Stroitel): Scena {
  const A = "#2a7f93";
  staya(s, { W: 5.8, D: 4.2, H: 2.75, pod: "plochki", podCv: "#e2e8e8",
    zad: { cv: "#eef4f3", perv: "#b9cdd0", fn: () => { s.kutiya("boya", "#cfe3e4", 5.8, 1.1, 0.008, 2.9, 0.085, 0.002); s.kutiya("boya", A, 5.8, 0.035, 0.014, 2.9, 1.18, 0.005); s.v(1.9, 1.95, 0, 0, () => ekranStena(s, tablo({ akc: A, naslov: "Прегледи по фирми", koloni: [{ ime: "Предстоят", karti: ["Фирма А", "Фирма Б"] }, { ime: "Днес", karti: ["Фирма В"] }, { ime: "Готови", karti: ["Протокол", "Картон"] }] }), 2.0)); s.v(5.1, 0, 0, 0, () => mivka(s, 0.7, "#f2f3f1"));
      s.kutiya("svetlo", "#fbfdfb", 0.55, 0.9, 0.03, 3.85, 1.35, 0.02); s.kutiya("boya", "#c3cacc", 0.6, 0.95, 0.025, 3.85, 1.325, 0.012); [0.16, 0.12, 0.09, 0.065, 0.05].forEach((h, i) => { for (let k = 0; k <= i; k++) { const x = 3.85 + (k - i / 2) * h * 1.35; s.kutiya("mat", "#1c2226", h * 0.75, h * 0.2, 0.004, x, 2.02 - i * 0.145 - h / 2, 0.037, { b: 0 }); s.kutiya("mat", "#1c2226", h * 0.2, h, 0.004, x - h * 0.28, 2.02 - i * 0.145 - h / 2, 0.037, { b: 0 }); } }); } },
    lyava: { cv: "#e2ebea", perv: "#b9cdd0", otvori: [{ x: 1.0, w: 1.7, y: 0.9, h: 1.3 }], fn: () => { zavesi(s, 1.0, 1.7, 2.45, "#f4f6f4"); s.kutiya("boya", "#fbfbf9", 0.5, 0.5, 0.18, 3.55, 1.35, 0.09); s.kutiya("boya", "#c5373a", 0.06, 0.24, 0.012, 3.55, 1.48, 0.186); s.kutiya("boya", "#c5373a", 0.24, 0.06, 0.012, 3.55, 1.57, 0.186); } } });
  s.v(-1.65, 0, -1.1, 0, () => kushetka(s)); s.v(-1.6, 0, -1.1, 0, () => { s.v(0.1, 0.12, 0.02, 0, () => chovek(s, { poza: "sednal", cv: "#d8cdb8", pan: "#3f5a6b", kosa: "#6b4126" })); }); s.v(-0.75, 0, -0.1, -2.2, () => chovek(s, { poza: "raboti", cv: "#fbfbf9", pan: "#dfe7e8", kosa: "#3a2a20", dalga: true }));
  // кантар с ръст
  s.v(0.45, 0, -1.7, 0, () => { s.kutiya("boya", "#e9ecec", 0.36, 0.07, 0.5, 0, 0, 0.1, { b: 0.015 }); s.kutiya("mat", "#2b3034", 0.3, 0.006, 0.36, 0, 0.07, 0.15); s.kutiya("metal", "#c9ced1", 0.05, 1.95, 0.04, 0, 0.05, -0.1); s.kutiya("boya", "#e9ecec", 0.3, 0.16, 0.06, 0, 1.05, -0.06); s.kutiya("svetlo", "#7fd6b2", 0.2, 0.08, 0.006, 0, 1.09, -0.028); s.kutiya("metal", "#c9ced1", 0.03, 0.02, 0.3, 0, 1.82, 0.03); });
  s.v(1.45, 0, 0.15, 0, () => { buro(s, 1.6, 0.75, { plot: "#e8ddc9", ram: "#f2f3f2", kont: 1 }); s.v(-0.3, 0.742, 0.1, Math.PI, () => monitor(s, tablo({ akc: A, naslov: "Картон", koloni: [{ ime: "Кръвно", karti: ["Измерено"] }, { ime: "Зрение", karti: ["Проверено"] }] }), 0.56)); s.v(-0.3, 0.742, -0.2, Math.PI, () => klaviatura(s)); hartii(s, 6, 0.35, 0.742, 0); s.v(0.35, 0.77, 0, { rx: -Math.PI / 2 }, () => s.risunka(dokument({ naslov: "Протокол", akc: A, podpis: true }), 0.21, 0.297, 0, 0, 0, {}, false)); s.v(0.65, 0.742, -0.15, 0, () => { s.kutiya("boya", "#f4f5f4", 0.16, 0.08, 0.13); s.kutiya("svetlo", "#8fe0c0", 0.11, 0.004, 0.08, 0, 0.081, 0); s.traba("mat", "#24282b", [[0.08, 0.04, 0], [0.16, 0.03, 0.1], [0.05, 0.02, 0.22]], 0.006); }); s.v(-0.3, 0, -0.75, 0, () => stolOfis(s, A)); s.v(-0.3, 0, 0.85, Math.PI, () => stol(s, "#9cc4ca", "#c9ced1")); });
  s.v(-2.55, 0, 0.9, Math.PI / 2, () => { shkaf(s, 1.0, 1.0, 0.42, 2, "#f4f6f5"); burkan(s, 0.05, 0.14, "#f4f5f4", -0.3, 1.0, 0, A); burkan(s, 0.045, 0.12, "#e6d7b0", -0.16, 1.0, 0.04, "#b98a4a"); butilka(s, 0.22, "#7fb6c4", 0.0, 1.0, 0.02); knigi(s, 0.24, 0.16, 1.0, 0); });
  s.v(2.35, 0, 1.4, 0.5, () => totem(s, telefon({ akc: A, naslov: "Преглед", izvestie: ["Напомнено", "Фирмата потвърди"], redove: ["Списък на хората", "Дата и час", "Протоколът е готов"], buton: "Към картона" })));
  return { etiketi: [{ t: "Преглед", p: [-1.5, 1.75, -1.0] }, { t: "Картони", p: [-1.0, 2.6, -2.0] }, { t: "Напомняне", p: [2.35, 1.82, 1.4] }], fokus: [-0.4, 0.95, -0.4] };
}

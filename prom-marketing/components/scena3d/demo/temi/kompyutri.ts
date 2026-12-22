/* Магазин за компютри: маса с лаптопи, стена с периферия и съвет от каталога. */
import type { Scena } from "../osnova/dvigatel";
import type { Stroitel } from "../osnova/stroitel";
import { grafika, tablo, telefon, kartina, tabela } from "../osnova/ekrani";
import { staya, spotove } from "../detayli/arhitektura";
import { masa, tezgyah } from "../detayli/mebeli";
import { ekranStena, laptop, totem, kasa } from "../detayli/tehnika";
import { chovek } from "../detayli/hora";
import { kashon } from "../detayli/stoka";

/** Компютърна кутия със стъклен панел и светещи вентилатори. */
export function kutiyaPC(s: Stroitel, x: number, y: number, z: number, cv: string, ry = 0) { s.v(x, y, z, ry, () => { s.kutiya("boya", "#1d2023", 0.22, 0.46, 0.44, 0, 0.015, 0, { b: 0.01 }); s.kutiya("lak", "#2b3a44", 0.006, 0.4, 0.38, 0.112, 0.045, 0); for (let i = 0; i < 3; i++) { s.strug("svetlo", cv, [[0.045, 0], [0.053, 0], [0.053, 0.006], [0.045, 0.006], [0.045, 0]], 0, 0.1 + i * 0.13, 0.221, { rx: Math.PI / 2, seg: 24 }); } s.kutiya("svetlo", cv, 0.004, 0.02, 0.24, 0.117, 0.2, 0); }); }

export default function kompyutri(s: Stroitel): Scena {
  const A = "#3557a8";
  staya(s, { W: 6.0, D: 4.3, H: 2.85, pod: "beton", podCv: "#c9ccd0",
    zad: { cv: "#2b323c", perv: "#1d2228", fn: () => {
      for (let n = 0; n < 3; n++) { s.kutiya("darvo", "#a87848", 3.5, 0.035, 0.34, 1.95, 0.62 + n * 0.62, 0.17); s.kutiya("svetlo", "#cfe0ff", 3.4, 0.012, 0.015, 1.95, 0.607 + n * 0.62, 0.32); }
      for (let i = 0; i < 4; i++) { kutiyaPC(s, 0.5 + i * 0.36, 0.655, 0.2, ["#46a0ff", "#ff5a7a", "#7be0a0", "#ffb84a"][i], -0.35); } for (let i = 0; i < 4; i++) { s.v(2.2 + i * 0.42, 0.655, 0.18, 0, () => { s.kutiya("mat", ["#e9ecef", A][i % 2], 0.34, 0.34, 0.16, 0, 0, 0, { b: 0.004 }); s.kutiya("mat", ["#30363c", "#e9ecef"][i % 2], 0.2, 0.12, 0.004, 0, 0.14, 0.081); }); }
      for (let i = 0; i < 6; i++) s.v(0.5 + i * 0.58, 1.275, 0.16, { rx: -0.25 }, () => { s.kutiya("boya", ["#1d2023", "#e9ecef"][i % 2], 0.44, 0.15, 0.02, 0, 0, 0, { b: 0.005 }); for (let k = 0; k < 4; k++) s.kutiya("mat", ["#3a4047", "#ffffff"][i % 2], 0.41, 0.026, 0.008, 0, 0.012 + k * 0.034, 0.012, { b: 0.002 }); });
      for (let i = 0; i < 6; i++) s.v(0.5 + i * 0.58, 1.895, 0.17, 0, () => { s.cil("boya", "#d9dcdf", 0.07, 0.07, 0.012); s.cil("boya", "#d9dcdf", 0.01, 0.01, 0.24); s.strug("boya", ["#1d2023", "#c5452f", "#e9ecef"][i % 3], [[0.085, -0.014], [0.1, -0.014], [0.1, 0.014], [0.085, 0.014], [0.085, -0.014]], 0, 0.2, 0, { rx: Math.PI / 2, seg: 30 }); for (const q of [-0.095, 0.095]) s.kapsula("plat", "#24282c", 0.032, 0.03, q, 0.13, 0.0); });
      s.v(4.95, 1.75, 0, 0, () => ekranStena(s, grafika({ akc: "#5b86e0", tamno: true, naslov: "Поръчки от сайта", redove: ["Лаптопи", "Монитори", "Периферия"] }), 1.85)); s.risunka(tabela("ПЕРИФЕРИЯ", "#2b323c", "#dfe8fa", 512, 80), 1.2, 0.19, 1.95, 2.62, 0.012, {}, false); s.v(3.0, 2.78, 1.2, 0, () => spotove(s, 4.4, 7)); } },
    lyava: { cv: "#e1e5ea", perv: "#1d2228", fn: () => { for (let i = 0; i < 2; i++) { s.kutiya("lak", "#17191b", 1.42, 0.84, 0.04, 1.2 + i * 1.7, 1.25, 0.03); s.risunka(kartina(["#5b86e0", "#d98a4a"][i], ["#e6b84a", "#3f8f7a"][i], "#24324a"), 1.36, 0.78, 1.2 + i * 1.7, 1.67, 0.0515); } s.kutiya("darvo", "#a87848", 3.4, 0.4, 0.4, 2.05, 0.1, 0.2); for (let i = 0; i < 4; i++) { s.kutiya("boya", "#eef0f2", 0.82, 0.36, 0.014, 0.78 + i * 0.85, 0.12, 0.405); s.kutiya("metal", "#8d959a", 0.2, 0.014, 0.02, 0.78 + i * 0.85, 0.4, 0.42); } } } });
  s.v(-0.55, 0, 0.35, 0, () => { masa(s, 2.5, 0.95, 0.85, "#c9a06d", "#2a2f34"); const e = [grafika({ akc: A, naslov: "За работа", redove: ["Лек", "Батерия", "Бърз"] }), tablo({ akc: "#3f8f7a", naslov: "За офис", koloni: [{ ime: "Памет", karti: ["Достатъчна"] }, { ime: "Екран", karti: ["Голям"] }] }), grafika({ akc: "#c5452f", tamno: true, naslov: "За игри", redove: ["Видеокарта", "Охлаждане", "Екран"] })]; e.forEach((k, i) => s.v(-0.8 + i * 0.8, 0.85, 0.06, 0.12 - i * 0.12, () => { s.kutiya("mat", "#f1f2f3", 0.5, 0.012, 0.4); s.v(0, 0.012, 0, 0, () => laptop(s, k, 0.4)); })); for (let i = 0; i < 3; i++) s.kutiya("mat", "#fbfaf6", 0.12, 0.08, 0.004, -0.55 + i * 0.8, 0.85, 0.36, { rx: -0.3 }); });
  s.v(-0.2, 0, 1.35, Math.PI + 0.15, () => chovek(s, { poza: "raboti", cv: "#c9b48f", pan: "#39434b", kosa: "#6b4126", dalga: true }));
  s.v(1.95, 0, -0.85, 0, () => { tezgyah(s, 1.6, 0.62, 1.02, { cv: "#a87848", plot: "#eceff2", led: "#9fc0ff" }); s.v(0.35, 1.02, 0, Math.PI, () => kasa(s, tablo({ akc: A, naslov: "Каса", koloni: [{ ime: "Сметка", karti: ["Лаптоп"] }] }))); }); s.v(1.75, 0, -1.5, 0, () => chovek(s, { poza: "raboti", cv: A, pan: "#2c3338", kosa: "#2a1d15" }));
  for (let i = 0; i < 3; i++) kashon(s, 0.5, 0.14, 0.38, 2.6, i * 0.142, 0.15, 0.1 - i * 0.08, ["#c79a66", "#e9ecef", "#c79a66"][i]);
  s.v(2.1, 0, 1.25, 0.5, () => totem(s, telefon({ akc: A, naslov: "Кой лаптоп?", izvestie: ["Избран модел", "По Вашия каталог"], redove: ["За какво Ви трябва", "Какъв бюджет", "Има го в наличност"], buton: "Поръчай" })));
  return { etiketi: [{ t: "Лаптопи", p: [-0.55, 1.4, 0.35] }, { t: "Периферия", p: [-1.1, 2.4, -1.9] }, { t: "Съвет", p: [2.1, 1.82, 1.25] }], fokus: [0, 1.0, 0] };
}

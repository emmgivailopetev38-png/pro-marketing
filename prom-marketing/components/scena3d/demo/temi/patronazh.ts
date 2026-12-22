/* Домашен патронаж: кухнята с порциите, микробусът и вратата на получателя. */
import type { Scena } from "../osnova/dvigatel";
import type { Stroitel } from "../osnova/stroitel";
import { tabela, tablo } from "../osnova/ekrani";
import { postament, stena, oblicovka, vrata } from "../detayli/arhitektura";
import { kuhnya, masa } from "../detayli/mebeli";
import { van } from "../detayli/koli";
import { ekranStena } from "../detayli/tehnika";
import { chovek } from "../detayli/hora";
import { hrast, rastenie } from "../detayli/priroda";

function termokutia(s: Stroitel, x: number, y: number, z: number, cv = "#d8662b", ry = 0) {
  s.v(x, y, z, ry, () => { s.kutiya("boya", cv, 0.42, 0.26, 0.32, 0, 0, 0, { b: 0.02 }); s.kutiya("boya", "#2b2f32", 0.43, 0.045, 0.33, 0, 0.25, 0, { b: 0.012 }); for (const q of [-0.22, 0.22]) s.kutiya("boya", "#2b2f32", 0.02, 0.05, 0.13, q, 0.15, 0); });
}
function portsia(s: Stroitel, x: number, y: number, z: number, cv: string) {
  s.kutiya("mat", "#f7f4ed", 0.17, 0.05, 0.13, x, y, z, { b: 0.014 });
  s.kutiya("mat", cv, 0.145, 0.006, 0.105, x, y + 0.047, z);
}
/** Знак „готово“, който леко се полюлява над предмет. */
export function znak(s: Stroitel, x: number, y: number, z: number, cv = "#3fae6a", ry = 0, m = 1) {
  const b = s.grupa(x, y, z, (q) => q.v(0, 0, 0, { s: m }, () => {
    q.cil("svetlo", cv, 0.15, 0.15, 0.03, 0, -0.015, 0, { rx: Math.PI / 2, seg: 40 });
    q.v(0.03, 0, 0.02, { rz: -0.68 }, () => q.kutiya("svetlo", "#ffffff", 0.032, 0.17, 0.012, 0, -0.085, 0));
    q.v(-0.055, -0.03, 0.02, { rz: 0.8 }, () => q.kutiya("svetlo", "#ffffff", 0.032, 0.09, 0.012, 0, -0.045, 0));
  }), ry);
  s.dvizhi((t) => { b.position.y = Math.sin(t * 2.2) * 0.04 * m; });
}

export default function patronazh(s: Stroitel): Scena {
  const W = 10.4, D = 6.2, H = 2.7, ZEL = "#4f8a2e";
  postament(s, W, D, "asfalt", "#9a9ea0");
  s.kutiya("plochki", "#efece5", 5.0, 0.05, 3.3, -2.6, 0, -1.35, { b: 0.004 });
  s.v(-5.1, 0.05, -3.0, 0, () => { stena(s, 5.0, H, { cv: "#f3f0e8", otvori: [{ x: 3.6, w: 0.95, h: 2.1, vid: "vrata" }] }); oblicovka(s, "metro", "#e9f0e4", 0.05, 3.35, 0.9, 0.62); s.v(1.75, 0, 0.32, 0, () => kuhnya(s, 3.0, { cv: "#c6ccce", mat: "metal", plot: "#d9dcdc" })); });
  s.v(-5.1, 0.05, 0.3, Math.PI / 2, () => { stena(s, 3.3, H, { cv: "#dfe9d2" }); s.v(1.45, 1.75, 0, 0, () => ekranStena(s, tablo({ akc: ZEL, naslov: "Кухнята днес", koloni: [{ ime: "Меню", karti: ["Обща храна", "Диабет", "Безсолна"] }, { ime: "Приготвено", karti: ["Супа", "Основно"] }, { ime: "Качено", karti: ["Маршрут 1"] }] }), 1.9)); });
  s.v(-2.55, 0.05, -0.75, 0, () => {
    masa(s, 2.5, 0.8, 0.9, "#d5d9da", "#8e959a", "metal");
    for (let i = 0; i < 7; i++) for (let k = 0; k < 3; k++) portsia(s, -1.0 + i * 0.22, 0.9, -0.22 + k * 0.17, ["#c7772e", "#7fa650", "#d9b355"][(i + k) % 3]);
    termokutia(s, 0.9, 0.9, 0, "#d8662b", 0.1);
    s.kutiya("metal", "#c3c8ca", 2.3, 0.025, 0.66, 0, 0.2, 0);
    for (let i = 0; i < 4; i++) termokutia(s, -0.8 + i * 0.52, 0.225, 0.02, i % 2 ? "#d8662b" : ZEL);
  });
  s.v(-3.3, 0.05, -1.5, 0, () => chovek(s, { poza: "raboti", cv: "#f7f5f0", pan: "#4a5259", kosa: "#f7f5f0" }));
  s.v(-1.9, 0.05, -1.5, 0.1, () => chovek(s, { poza: "raboti", cv: "#f7f5f0", pan: "#39424a", dalga: true, kosa: "#6d4a2f" }));
  s.v(-1.5, 0, 1.85, 0, () => van(s, "#f7f6f1", { ivica: ZEL, tabela: tabela("ТОПЛА ХРАНА", "#f7f6f1", ZEL) }));
  s.v(2.55, 0, -2.6, 0, () => { // къщата на получателя
    s.kutiya("treva", "#8fb06b", 5.1, 0.05, 4.0, 0, 0, 1.5);
    s.v(-2.3, 0.05, 0, 0, () => { stena(s, 4.6, H, { t: 0.24, cv: "#f2e3c9", perv: "#b9a98d", otvori: [{ x: 0.55, w: 1.2, y: 0.95, h: 1.25 }, { x: 2.4, w: 1.0, h: 2.1, vid: "otvor" }] }); s.v(2.9, 0, 0, 0, () => vrata(s, 1.0, 2.1, 0.24, "#8a4b2e", -1.0)); });
    s.v(0, 2.72, 0.12, { rx: 0.42 }, () => { s.kutiya("boya", "#8f4430", 5.1, 0.06, 1.15, 0, 0, 0); for (let i = 0; i < 25; i++) s.cil("boya", i % 2 ? "#a5523a" : "#b25d43", 0.075, 0.075, 1.15, -2.46 + i * 0.205, -0.52, 0, { rx: Math.PI / 2, seg: 12 }); });
    s.kutiya("beton", "#d8d3c8", 1.5, 0.17, 0.9, 0.6, 0.05, 0.45); s.kutiya("beton", "#d8d3c8", 1.5, 0.09, 0.32, 0.6, 0.05, 1.05);
    for (let i = 0; i < 4; i++) s.kutiya("beton", "#c9c4b8", 1.0, 0.03, 0.5, 0.6, 0.045, 1.65 + i * 0.58);
    for (const [x, q] of [[-1.7, 1], [-1.0, 2], [2.05, 3]]) s.v(x, 0.05, 0.5, 0, () => hrast(s, 0.32, "#5f8757", q));
    s.v(1.2, 0.22, 0.3, 0, () => rastenie(s, 0.6, "sukulent", "#b96a45"));
    s.v(0.62, 0.22, 0.12, 0, () => chovek(s, { cv: "#8a5f8c", pan: "#5d5562", kosa: "#d9d5cf", h: 1.6, dalga: true }));
  });
  s.v(3.2, 0.09, -0.95, Math.PI, () => { chovek(s, { poza: "nosi", cv: ZEL, pan: "#2f3b45" }); termokutia(s, 0, 0.98, 0.36); });
  znak(s, 4.0, 2.25, -1.7, "#3fae6a", 0.5, 1.5);
  return { etiketi: [{ t: "Кухня", p: [-2.6, 2.0, -1.4] }, { t: "Маршрут", p: [-1.6, 2.5, 1.85] }, { t: "До вратата", p: [3.2, 2.3, -1.4] }], fokus: [2.9, 1.1, -1.4], ygal: [32, 28] };
}

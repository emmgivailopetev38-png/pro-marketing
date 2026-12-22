/* Имоти: блок с избрани апартаменти, обява от телефона и среща пред входа. */
import type { Scena } from "../osnova/dvigatel";
import type { Stroitel } from "../osnova/stroitel";
import { telefon, tabela } from "../osnova/ekrani";
import { postament } from "../detayli/arhitektura";
import { blok } from "../detayli/sgradi";
import { lekaKola } from "../detayli/koli";
import { chovek } from "../detayli/hora";
import { darvo, hrast } from "../detayli/priroda";
import { znak } from "./patronazh";

/** Пейка от дъски върху бетон. */
export function peyka(s: Stroitel) { for (const x of [-0.6, 0.6]) s.kutiya("beton", "#cbc6bb", 0.14, 0.4, 0.45, x, 0, 0); for (let i = 0; i < 4; i++) s.kutiya("darvo", "#b07f50", 1.7, 0.04, 0.09, 0, 0.4, -0.17 + i * 0.115); for (let i = 0; i < 2; i++) s.v(0, 0.6 + i * 0.16, -0.24, { rx: -0.15 }, () => s.kutiya("darvo", "#b07f50", 1.7, 0.1, 0.035)); }
export function ulichnaLampa(s: Stroitel, h = 3.4) { s.cil("boya", "#2a2e32", 0.09, 0.12, 0.3); s.cil("boya", "#2a2e32", 0.045, 0.055, h); s.kutiya("boya", "#2a2e32", 0.7, 0.05, 0.12, 0.3, h, 0); s.kutiya("svetlo", "#ffe8bd", 0.4, 0.015, 0.09, 0.42, h - 0.012, 0); }

export default function obyavi(s: Stroitel): Scena {
  const W = 13, D = 11;
  postament(s, W, D, "beton", "#d5d2ca");
  s.kutiya("treva", "#8fb06b", W, 0.08, 6.6, 0, 0, -D / 2 + 3.3); s.kutiya("asfalt", "#8d9296", W, 0.03, 2.3, 0, 0, D / 2 - 1.15);
  for (let i = 0; i < 5; i++) s.kutiya("boya", "#f4f1e6", 1.1, 0.006, 0.1, -5.2 + i * 2.6, 0.03, D / 2 - 1.15);
  s.v(-1.4, 0.05, 0.1, 0, () => blok(s, { kol: 3, et: 4, d: 4.4, svetlo: [{ et: 1, kol: 0, cv: "#ffb24d" }, { et: 2, kol: 2, cv: "#ffb24d" }, { et: 3, kol: 1, cv: "#ffb24d" }] }));
  znak(s, -4.0, 5.35, 0.75, "#e2792c", 0.3, 1.9); znak(s, 1.2, 8.1, 0.75, "#3fae6a", 0.3, 1.9); znak(s, -1.4, 10.9, 0.75, "#3fae6a", 0.3, 1.9);
  s.kutiya("beton", "#e0dcd3", 2.0, 0.1, 3.0, -1.4, 0, 1.8);
  s.v(4.45, 0, 2.2, 0.5, () => { s.v(0, 0.1, 0, { s: 1.75 }, () => { s.kutiya("lak", "#1b1e21", 0.86, 1.74, 0.08, 0, 0.02, 0, { b: 0.035 }); s.risunka(telefon({ akc: "#e2792c", naslov: "Моите обяви", izvestie: ["Качена", "Във всички сайтове"], redove: ["Снимките са подредени", "Текстът е написан", "Подновяване всеки ден"], buton: "Нова обява" }), 0.79, 1.64, 0, 0.89, 0.0415); }); s.kutiya("beton", "#cbc6bb", 1.8, 0.14, 0.7); });
  s.v(-0.5, 0, 2.7, -0.7, () => chovek(s, { poza: "raboti", cv: "#2f4a5c", pan: "#22282c", kosa: "#2a1d15" })); s.v(-1.5, 0, 3.0, 0.8, () => chovek(s, { cv: "#c8a57a", pan: "#4b535a", kosa: "#6d4a2f", dalga: true })); s.v(-2.1, 0, 2.6, 0.9, () => chovek(s, { cv: "#7d8f84", pan: "#30363b" }));
  s.v(-4.3, 0.03, 4.35, 0, () => lekaKola(s, "#dfe2e3"));
  for (const [x, z, h] of [[-5.7, -3.6, 4.2], [4.2, -3.6, 4.6], [5.5, -1.7, 3.6], [-5.8, 0.4, 3.2]]) s.v(x, 0.08, z, 0, () => darvo(s, h, undefined, Math.round(x * 3 + 30)));
  for (const x of [-5.0, -4.0, -3.0, 0.4, 1.3, 2.2]) s.v(x, 0.05, 1.0, 0, () => hrast(s, 0.32, "#5f8757", Math.round(x * 5 + 30)));
  s.v(1.6, 0, 2.5, 0, () => peyka(s)); s.v(2.9, 0, 2.95, Math.PI / 2, () => ulichnaLampa(s, 3.6));
  s.risunka(tabela("ПРОДАВА СЕ", "#e2792c", "#ffffff"), 2.1, 0.5, 1.2, 4.15, 1.16, {}, false);
  return { etiketi: [{ t: "Продава се", p: [1.2, 4.6, 1.2] }, { t: "Обявата", p: [4.45, 3.55, 2.2] }, { t: "Огледът", p: [-1.2, 2.1, 2.8] }], fokus: [2.6, 2.4, 2.0], ygal: [33, 24] };
}

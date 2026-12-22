/* Апартаменти под наем до морето: тераса, плаж и отговор на госта. */
import type { Scena } from "../osnova/dvigatel";
import type { Stroitel } from "../osnova/stroitel";
import { telefon, tabela } from "../osnova/ekrani";
import { postament } from "../detayli/arhitektura";
import { blok, chadar, shezlong } from "../detayli/sgradi";
import { totem } from "../detayli/tehnika";
import { chovek } from "../detayli/hora";
import { hrast, rastenie } from "../detayli/priroda";
import { kufar } from "./recepcia";
import { znak } from "./patronazh";

export default function gosti(s: Stroitel): Scena {
  const W = 13, D = 11, A = "#1d7f93";
  postament(s, W, D, "beton", "#e9d9b6"); s.kutiya("treva", "#93b26d", W, 0.05, 4.9, 0, 0, -D / 2 + 2.45); s.kutiya("beton", "#ded9cd", W, 0.07, 1.5, 0, 0, 0.1);
  s.kutiya("voda", "#3aa0b8", W, 0.07, 2.6, 0, 0, D / 2 - 1.3); for (let i = 0; i < 4; i++) { const g = s.grupa(-4.6 + i * 3.1, 0.066, D / 2 - 2.4, (q) => q.kutiya("mat", "#f4fbfb", 2.2, 0.012, 0.08, 0, 0, 0)); s.dvizhi((t) => { g.position.z = Math.sin(t * 0.8 + i) * 0.14; }); }
  s.v(-1.0, 0.05, -1.0, 0, () => blok(s, { kol: 2, et: 3, d: 3.6, stapka: 3.6, cv: "#f7f4ec", acent: "#d6c29a", svetlo: [{ et: 1, kol: 0, cv: "#ffc766" }, { et: 2, kol: 1, cv: "#ffc766" }], terasi: () => true }));
  s.risunka(tabela("1", A, "#fff", 192, 192), 0.6, 0.6, -4.3, 4.6, -0.96, {}, false); s.risunka(tabela("2", A, "#fff", 192, 192), 0.6, 0.6, 2.35, 7.4, -0.96, {}, false);
  znak(s, -2.8, 5.95, 0.4, "#3fae6a", 0.3, 1.5); znak(s, 0.8, 8.75, 0.4, "#3fae6a", 0.3, 1.5);
  for (const [x, c] of [[-4.6, "#e4793e"], [-1.5, "#2f8ea3"], [1.5, "#e4793e"]] as const) { s.v(x, 0, 2.0, 0, () => chadar(s, c, 0.95)); s.v(x - 0.65, 0, 1.75, 0.1, () => shezlong(s)); s.v(x + 0.65, 0, 1.75, -0.1, () => shezlong(s)); }
  for (const [x, z] of [[-5.6, -1.6], [4.0, -2.0], [5.4, -3.8]]) s.v(x, 0.05, z, 0, () => { s.traba("darvo", "#a58560", [[0, 0, 0], [0.14, 1.5, 0], [0.05, 3.0, 0]], 0.12); s.v(0.05, 2.5, 0, 0, () => rastenie(s, 2.2, "palma", "#a58560", Math.round(x + 9))); });
  for (const x of [-4.5, -3.6, 1.9, 2.8]) s.v(x, 0.05, -0.7, 0, () => hrast(s, 0.3, "#6f9a5e", Math.round(x * 4 + 30)));
  s.v(2.9, 0.07, 0.35, -2.4, () => chovek(s, { poza: "telefon", cv: "#f0c04e", pan: "#e9e2d3", kosa: "#5b3420", dalga: true })); s.v(3.55, 0.07, 0.0, 0.5, () => { kufar(s, "#2f7f8f", 0, 0, 0, 0.66); }); s.v(3.8, 0.07, 0.55, -2.4, () => chovek(s, { cv: "#5f86a0", pan: "#d9cdb8", kosa: "#2a1d15" }));
  s.v(4.9, 0, 1.45, 0.45, () => s.v(0, 0, 0, { s: 1.6 }, () => totem(s, telefon({ akc: A, naslov: "Гостът пита", izvestie: ["Отговорено", "На езика на госта"], redove: ["Свободни дати", "Паркинг и плаж", "Как се влиза"], buton: "Към разговора" }))));
  return { etiketi: [{ t: "Апартамент 1", p: [-2.8, 6.6, -0.2] }, { t: "Апартамент 2", p: [0.8, 9.4, -0.2] }, { t: "Отговор за госта", p: [4.9, 3.0, 1.45] }], fokus: [3.6, 1.8, 1.0], ygal: [30, 23] };
}

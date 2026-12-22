/* Квартал от имоти: блок, хотел с басейн и къща с двор, вързани към един екран. */
import type { Scena } from "../osnova/dvigatel";
import type { Stroitel } from "../osnova/stroitel";
import { tablo } from "../osnova/ekrani";
import { postament } from "../detayli/arhitektura";
import { blok, baseyn, chadar, shezlong, kashta } from "../detayli/sgradi";
import { ekranStena } from "../detayli/tehnika";
import { lekaKola } from "../detayli/koli";
import { darvo, hrast } from "../detayli/priroda";
import { chovek } from "../detayli/hora";
import { ulichnaLampa } from "./obyavi";
import { vrazka } from "./platforma";

export default function kvartal(s: Stroitel): Scena {
  const W = 26, D = 17, A = "#a9713f";
  postament(s, W, D, "treva", "#8fb06b"); s.kutiya("asfalt", "#8d9296", W, 0.04, 3.0, 0, 0, 4.4); s.kutiya("beton", "#dcd8ce", W, 0.07, 1.3, 0, 0, 2.2); s.kutiya("beton", "#dcd8ce", W, 0.07, 1.2, 0, 0, 6.5); for (let i = 0; i < 9; i++) s.kutiya("boya", "#f4f1e6", 1.4, 0.006, 0.12, -11.6 + i * 2.9, 0.04, 4.4);
  s.v(-8.4, 0.03, -2.0, 0, () => blok(s, { kol: 3, et: 5, d: 4.6, svetlo: [{ et: 2, kol: 0, cv: "#ffc766" }, { et: 3, kol: 2, cv: "#ffc766" }, { et: 1, kol: 2, cv: "#ffc766" }, { et: 4, kol: 1, cv: "#ffc766" }] }));
  s.v(1.0, 0.03, -3.4, 0, () => blok(s, { kol: 3, et: 3, d: 4.2, stapka: 2.7, cv: "#f7f3e8", acent: "#35584d", terasi: () => true, svetlo: [{ et: 2, kol: 1, cv: "#ffc766" }, { et: 1, kol: 0, cv: "#ffc766" }] })); s.v(1.0, 0.03, -0.4, 0, () => baseyn(s, 4.6, 1.9)); for (const x of [-2.4, 4.4]) { s.v(x, 0.03, -0.5, 0, () => chadar(s, "#e9dfcb", 1.0)); s.v(x, 0.03, 0.4, 0, () => shezlong(s)); }
  s.v(9.2, 0.03, -1.8, 0, () => { s.v(0, 0, 0, { s: 1.15 }, () => kashta(s, { W: 5.4, D: 4.4 })); for (let i = 0; i < 26; i++) { const x = -3.3 + i * 0.264; if (Math.abs(x) > 0.5) s.kutiya("darvo", "#f3efe5", 0.09, 0.85, 0.03, x, 0, 3.0); } for (const h of [0.25, 0.62]) for (const q of [-1, 1]) s.kutiya("darvo", "#f3efe5", 2.8, 0.06, 0.03, q * 1.93, h, 2.97); for (let i = 0; i < 4; i++) s.kutiya("beton", "#d9d4c8", 0.9, 0.05, 0.45, 0, 0, 1.0 + i * 0.6); });
  for (const [x, z, h] of [[-12.0, -6.5, 5.0], [-3.8, -6.6, 4.6], [-3.6, -3.4, 3.8], [5.7, -6.8, 4.8], [12.0, -6.8, 4.4], [-12.2, 0.2, 3.6]]) s.v(x, 0.02, z, 0, () => darvo(s, h, undefined, Math.round(x + 20)));
  for (let i = 0; i < 7; i++) s.v(-11.6 + i * 1.05, 0, -1.0, 0, () => hrast(s, 0.36, "#5f8757", i + 3)); for (const x of [-10.5, -3.2, 4.9, 11.5]) s.v(x, 0.05, 6.6, 0, () => ulichnaLampa(s, 3.6));
  const k = s.grupa(0, 0.04, 5.1, (q) => lekaKola(q, "#b5443a")); s.dvizhi((t) => { k.position.x = -10.2 + ((t * 1.1 + 3) % 20.4); }); s.v(4.5, 0.04, 3.6, Math.PI, () => lekaKola(s, "#dfe2e3"));
  s.v(-1.2, 0, 7.4, 0.2, () => { s.v(0, 4.2, 0, 0, () => ekranStena(s, tablo({ akc: A, naslov: "Имотите", koloni: [{ ime: "Жилища", karti: ["Свободни", "Огледи"] }, { ime: "Хотел", karti: ["Резервации", "Рецепция"] }, { ime: "Къщи", karti: ["3D разходка", "Обяви"] }] }), 5.4)); for (const x of [-2, 2]) { s.kutiya("boya", "#2a2e32", 0.16, 4.2, 0.12, x, 0, -0.06); s.kutiya("boya", "#2a2e32", 0.2, 0.08, 1.4, x, 0, 0); } });
  for (const [x, z, q] of [[-6.4, 2.2, 0.8], [-5.8, 2.3, -1.2], [2.2, 2.3, 1.4], [8.6, 2.2, -0.4]]) s.v(x, 0.07, z, q, () => chovek(s, { poza: "varvi", cv: ["#5b7a8c", "#c9a27a", "#7a4a4a"][Math.round(Math.abs(x)) % 3], pan: "#30373d" }));
  vrazka(s, [-6.0, 14.6, -3.0], [-2.6, 4.3, 7.3], 1.5, A); vrazka(s, [1.6, 9.4, -4.0], [-1.0, 4.3, 7.3], 1.8, A); vrazka(s, [9.2, 6.0, -4.0], [0.8, 4.3, 7.3], 2.6, A);
  return { etiketi: [{ t: "Апартаменти", p: [-8.4, 15.4, -3.6] }, { t: "Хотел", p: [1.0, 10.0, -5.2] }, { t: "Къщи", p: [9.2, 6.6, -4.2] }, { t: "Една система", p: [-1.2, 4.5, 7.4] }], fokus: [0, 3.0, 4.0], ygal: [25, 26] };
}

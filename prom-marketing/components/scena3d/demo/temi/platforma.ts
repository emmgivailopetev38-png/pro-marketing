/* Два хотела на една платформа: на море и в планината, с карта на настаняването. */
import type { Scena } from "../osnova/dvigatel";
import type { Stroitel } from "../osnova/stroitel";
import { tablo } from "../osnova/ekrani";
import { postament } from "../detayli/arhitektura";
import { blok, baseyn, shezlong, chadar } from "../detayli/sgradi";
import { ekranStena } from "../detayli/tehnika";
import { bor, kamak, rastenie } from "../detayli/priroda";
import { chovek } from "../detayli/hora";

/** Пътят на данните: светла точка, която тича по дъга. */
export function vrazka(s: Stroitel, a: [number, number, number], b: [number, number, number], vis: number, cv: string, n = 4) {
  const t: [number, number, number][] = Array.from({ length: 17 }, (_, i) => { const q = i / 16; return [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q + Math.sin(Math.PI * q) * vis, a[2] + (b[2] - a[2]) * q]; });
  s.traba("boya", cv, t, 0.022); for (const p of [a, b]) s.sfera("boya", cv, 0.09, p[0], p[1], p[2]);
  for (let i = 0; i < n; i++) { const g = s.grupa(0, 0, 0, (q) => q.sfera("svetlo", "#ffffff", 0.075, 0, 0, 0, 1, 14)); s.dvizhi((v) => { const q = (v * 0.16 + i / n) % 1; g.position.set(a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q + Math.sin(Math.PI * q) * vis, a[2] + (b[2] - a[2]) * q); }); }
}

export default function platforma(s: Stroitel): Scena {
  const W = 24, D = 14, A = "#1f7a8c";
  postament(s, W, D, null);
  s.kutiya("beton", "#ead9b4", W / 2, 0.06, D, -W / 4, -0.03, 0); s.kutiya("treva", "#86a866", W / 2, 0.06, D, W / 4, -0.03, 0);
  // морето
  s.kutiya("voda", "#3aa0b8", W / 2 - 0.1, 0.08, 3.2, -W / 4, 0.0, D / 2 - 1.6); for (let i = 0; i < 3; i++) s.kutiya("mat", "#f4fbfb", 3.0, 0.012, 0.07, -9.6 + i * 3.6, 0.075, D / 2 - 3.05 + (i % 2) * 0.25, { ry: 0.03 * (i - 1) });
  s.v(-7.0, 0.03, -2.3, 0, () => blok(s, { kol: 3, et: 4, d: 3.8, cv: "#f6f3ea", acent: "#cdb68c", svetlo: [{ et: 2, kol: 1, cv: "#ffcf73" }, { et: 3, kol: 2, cv: "#ffcf73" }, { et: 1, kol: 0, cv: "#ffcf73" }], terasi: () => true }));
  s.v(-7.0, 0.03, 0.9, 0, () => baseyn(s, 4.4, 1.9)); for (const x of [-10.6, -3.7]) { s.v(x, 0.03, 1.2, 0, () => chadar(s, "#e4793e", 1.05)); s.v(x + 0.75, 0.03, 1.3, 0.1, () => shezlong(s)); s.v(x - 0.7, 0.03, 1.3, -0.1, () => shezlong(s)); }
  for (const [x, z] of [[-11.2, -3.6], [-2.4, -4.4], [-2.2, -1.6]]) s.v(x, 0.03, z, 0, () => { s.traba("darvo", "#a58560", [[0, 0, 0], [0.12, 1.3, 0], [0.05, 2.6, 0]], 0.11); s.v(0.05, 2.15, 0, 0, () => rastenie(s, 2.1, "palma", "#a58560", 6)); });
  // планината
  s.v(9.6, 0, -4.6, 0, () => { for (const [x, r, h] of [[0, 3.0, 5.6], [-3.4, 2.4, 4.2]]) { s.cil("beton", "#8b9187", 0.02, r, h, x, 0, 0, { seg: 7 }); s.cil("beton", "#f7f8f7", 0.03, r * 0.37, h * 0.36, x, h * 0.645, 0, { seg: 7 }); } });
  s.v(6.4, 0.03, -1.2, 0, () => { blok(s, { kol: 3, et: 3, d: 3.6, cv: "#e9dcc4", acent: "#80756a", svetlo: [{ et: 1, kol: 2, cv: "#ffcf73" }, { et: 2, kol: 0, cv: "#ffcf73" }] }); s.v(0, 8.75, -1.8, 0, () => { for (const q of [1, -1]) s.v(0, 1.65, 0, { ry: q > 0 ? 0 : Math.PI }, () => s.v(0, 0, 0, { rx: 0.62 }, () => s.kutiya("darvo", "#7a5238", 9.2, 0.16, 3.0, 0, 0, 1.5))); s.v(0, 0.0, 0, { ry: Math.PI / 2 }, () => s.profil("darvo", "#a87a50", [[-1.95, 0], [1.95, 0], [0, 1.5]], 7.6, 0, 0, 0, { b: 0 })); }); });
  for (const [x, z, h] of [[1.5, -4.8, 3.6], [2.4, -5.8, 4.4], [11.0, 0.6, 3.4], [10.6, 2.4, 2.6], [1.4, 0.4, 2.8], [11.2, -1.4, 4.0], [2.0, 5.6, 2.6], [10.9, 5.4, 3.0]]) s.v(x, 0.03, z, 0, () => bor(s, h));
  for (const [r, x, z] of [[0.4, 10.0, 4.6], [0.28, 9.4, 5.1], [0.32, 1.8, 3.0]]) kamak(s, r, x, z, 0.03, Math.round(r * 40));
  s.kutiya("beton", "#d8d3c6", 2.0, 0.05, 4.6, 6.4, 0.02, 2.4);
  // общият екран
  s.v(0.8, 0, 4.7, 0.25, () => { s.v(0, 4.4, 0, 0, () => ekranStena(s, tablo({ akc: A, naslov: "Настаняване: море и планина", koloni: [{ ime: "Море", karti: ["Двойна стая", "Апартамент"] }, { ime: "Планина", karti: ["Двойна стая", "Семейна"] }, { ime: "Заявки", karti: ["Нова група", "Потвърдена"] }] }), 5.4)); for (const x of [-2, 2]) { s.kutiya("boya", "#2a2e32", 0.16, 4.4, 0.12, x, 0, -0.06); s.kutiya("boya", "#2a2e32", 0.2, 0.08, 1.4, x, 0, 0); } });
  vrazka(s, [-5.4, 5.6, -2.0], [0.0, 4.5, 4.6], 2.4, A); vrazka(s, [5.0, 5.4, -0.9], [1.6, 4.5, 4.6], 2.2, A);
  s.v(-7.6, 0.03, 2.6, 0.5, () => chovek(s, { cv: "#f0e6d6", pan: "#4d7f9a" })); s.v(6.7, 0.07, 2.2, 0.2, () => chovek(s, { cv: "#c9543a", pan: "#3a4248" }));
  return { etiketi: [{ t: "Хотел на море", p: [-7.0, 12.2, -3.6] }, { t: "Хотел в планината", p: [6.4, 11.0, -2.6] }, { t: "Една система", p: [0.8, 4.7, 4.7] }], fokus: [0.8, 3.0, 3.5], ygal: [22, 24] };
}

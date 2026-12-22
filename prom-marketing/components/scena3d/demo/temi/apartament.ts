/* Апартамент в разрез: дневна с кухня, спалня и баня, обзаведени. */
import type { Scena } from "../osnova/dvigatel";
import type { Stroitel } from "../osnova/stroitel";
import { kartina } from "../osnova/ekrani";
import { postament, stena, zavesi } from "../detayli/arhitektura";
import { divan, kilim, masa, masaKragla, stol, kuhnya, leglo, lampaViseshta, lampaStoyashta, raft } from "../detayli/mebeli";
import { mivka, toaletna, dush } from "../detayli/banya";
import { chasha, kartinaRamka, knigi } from "../detayli/stoka";
import { rastenie } from "../detayli/priroda";

export function obzaveden(s: Stroitel, o: { stena?: string } = {}) {
  const W = 9.6, D = 6.6, H = 2.5, x0 = 1.5, cv = o.stena ?? "#efe9dd";
  postament(s, W, D, "parket", "#c39a6c");
  s.kutiya("plochki", "#e6e2d8", W / 2 - x0, 0.006, 2.5, (W / 2 + x0) / 2, 0, D / 2 - 1.25);
  s.v(-W / 2, 0, -D / 2, 0, () => stena(s, W, H, { cv, otvori: [{ x: 7.1, w: 1.7, y: 0.85, h: 1.35 }] }));
  s.v(-W / 2, 0, D / 2, Math.PI / 2, () => { stena(s, D, H, { cv: "#dfe2da", otvori: [{ x: 1.0, w: 2.2, y: 0.12, h: 2.1 }] }); zavesi(s, 1.0, 2.2, 2.38, "#cdbfa6"); });
  // вътрешни стени: ниски, за да се вижда вътре
  s.v(x0, 0, D / 2, Math.PI / 2, () => { stena(s, D, H, { t: 0.12, cv, otvori: [{ x: 2.7, w: 0.85, h: 2.05, vid: "vrata", cv: "#b98d5f", otvorena: 0.9 }] }); });
  s.v(x0, 0, D / 2 - 2.5, 0, () => stena(s, W / 2 - x0, 1.15, { t: 0.1, cv }));
  // кухнята
  s.v(-0.55, 0, -D / 2 + 0.32, 0, () => kuhnya(s, 3.0, { cv: "#7f8f83", plot: "#e9e2d4" }));
  s.v(-0.55, 0, -1.25, 0, () => { masa(s, 1.5, 0.8, 0.75, "#b9834f"); for (const [x, z, r] of [[-0.4, -0.62, 0], [0.4, -0.62, 0], [-0.42, 0.62, Math.PI], [0.38, 0.66, Math.PI + 0.2]]) s.v(x, 0, z, r, () => stol(s, "#efe8da")); s.strug("lak", "#d9cdb8", [[0.05, 0], [0.13, 0.05], [0.125, 0.055], [0.001, 0.02]], 0.1, 0.752, 0); s.sfera("mat", "#d58b2c", 0.045, 0.07, 0.81, 0.01); s.sfera("mat", "#c94f36", 0.045, 0.14, 0.81, -0.02); lampaViseshta(s, 1.65, H, "#2b2e31", 0.24); });
  // дневната
  s.v(-2.6, 0, 1.35, 0, () => { kilim(s, 2.9, 2.2, "#d9cfbc", "#a9977a"); s.v(-1.35, 0, 0, Math.PI / 2, () => divan(s, 2.1, "#8d9a8c", "#c97f3e")); s.v(0.05, 0.012, 0, 0, () => { masaKragla(s, 0.42, 0.38, "#b98a58", "darvo"); chasha(s, 0.1, 0.38, 0.1); knigi(s, 0.09, -0.2, 0.38, -0.08); }); });
  s.v(0.95, 0, 1.45, -Math.PI / 2, () => { s.kutiya("darvo", "#a87848", 1.9, 0.4, 0.42, 0, 0.12, 0); for (const x of [-0.47, 0.47]) s.kutiya("boya", "#ece5d6", 0.9, 0.34, 0.012, x, 0.15, 0.212); s.kutiya("lak", "#17191b", 1.4, 0.8, 0.04, 0, 0.72, 0); s.kutiya("lak", "#17191b", 0.5, 0.02, 0.24, 0, 0.52, 0); s.kutiya("lak", "#17191b", 0.08, 0.2, 0.04, 0, 0.53, 0); s.risunka(kartina("#5f8a9a", "#c98a4a", "#28444e"), 1.34, 0.74, 0, 1.12, 0.0215); });
  s.v(-4.35, 0, 2.85, 0, () => lampaStoyashta(s, 1.6)); s.v(-4.3, 0, -0.35, 0, () => rastenie(s, 1.4, "fikus", "#cdb18a", 3));
  s.v(-3.55, 0, -D / 2 + 0.19, 0, () => raft(s, 1.3, 2.0, 0.32, 5, { cv: "#c99e6c" }, (y, i) => { if (i % 2) knigi(s, 0.7, -0.58, y, 0); else { s.strug("mat", "#c9b79a", [[0.05, 0], [0.09, 0.12], [0.03, 0.22], [0.035, 0.24]], -0.35, y, 0); knigi(s, 0.4, 0.1, y, 0); } }));
  // спалнята
  s.v(3.0, 0, -2.15, 0, () => { kilim(s, 2.6, 1.7, "#e3dccd", "#b3a389"); });
  s.v(3.3, 0, -2.1, 0, () => { leglo(s, 1.6, "#f6f3ec", "#7f98a0", "#a87848"); });
  s.v(-W / 2, 0, -D / 2, 0, () => kartinaRamka(s, kartina("#c97f3e", "#7f98a0", "#3c4a46"), 0.8, 0.6, 6.75, 1.45));
  // банята
  s.v(2.55, 0.006, D / 2 - 2.5, 0, () => mivka(s, 0.85)); s.v(3.75, 0.006, D / 2 - 2.5, 0, () => dush(s, 0.95)); s.v(1.56, 0.006, 2.45, Math.PI / 2, () => toaletna(s));
}

export default function apartament(s: Stroitel): Scena {
  obzaveden(s);
  return { etiketi: [{ t: "Дневна", p: [-2.6, 1.0, 1.3] }, { t: "Кухня", p: [-0.55, 2.3, -2.9] }, { t: "Спалня", p: [3.3, 1.15, -2.0] }, { t: "Баня", p: [3.0, 1.5, 1.3] }], fokus: [-1.9, 0.8, 0.4], ygal: [30, 38] };
}

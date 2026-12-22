/* Ремонт: лявата половина е „преди“, дясната е „след“; майсторът снима. */
import type { Scena } from "../osnova/dvigatel";
import type { Stroitel } from "../osnova/stroitel";
import { kartina, publikacia } from "../osnova/ekrani";
import { sluchai } from "../osnova/teksturi";
import { postament, stena, oblicovka } from "../detayli/arhitektura";
import { divan, kilim, lampaStoyashta, masaKragla } from "../detayli/mebeli";
import { plosak } from "../detayli/tehnika";
import { chovek } from "../detayli/hora";
import { kartinaRamka, chasha, stalba } from "../detayli/stoka";
import { rastenie } from "../detayli/priroda";

export function kofaBoya(s: Stroitel, x: number, y: number, z: number, cv: string) { s.strug("boya", "#eceae4", [[0.001, 0], [0.13, 0], [0.145, 0.27], [0.135, 0.27], [0.125, 0.2], [0.001, 0.2]], x, y, z); s.cil("lak", cv, 0.13, 0.13, 0.01, x, y + 0.21, z); s.traba("metal", "#b9bec1", [[x - 0.14, y + 0.24, z], [x - 0.08, y + 0.36, z + 0.03], [x + 0.08, y + 0.36, z + 0.03], [x + 0.14, y + 0.24, z]], 0.005); }

export default function remont(s: Stroitel): Scena {
  const W = 6.6, D = 4.2, H = 2.75, A = "#d07a2a", r = sluchai(12);
  postament(s, W, D, null); s.kutiya("beton", "#a9a59c", W / 2, 0.022, D, -W / 4, -0.022, 0); s.kutiya("parket", "#c4966a", W / 2, 0.03, D, W / 4, -0.022, 0); s.kutiya("metal", "#c8a25a", 0.03, 0.036, D, 0, -0.022, 0);
  s.v(-W / 2, 0, -D / 2, 0, () => { stena(s, W / 2, H, { cv: "#bdb5a6", perv: false }); oblicovka(s, "tukla", "#b9674c", 0.0, 1.5, 0, 1.35, 0.02); for (let i = 0; i < 16; i++) s.kutiya("gips", "#cfc8b9", 0.12 + r() * 0.24, 0.05 + r() * 0.13, 0.03, r() * 1.45, 1.25 + r() * 0.16, 0.008, { rz: (r() - 0.5) * 0.4 }); s.traba("boya", "#e6e2d6", [[2.3, 0.35, 0.02], [2.3, 1.4, 0.02], [2.75, 1.9, 0.02], [2.75, H, 0.02]], 0.014); s.kutiya("boya", "#e5e1d6", 0.09, 0.09, 0.03, 2.3, 0.28, 0.01); for (const [x, y, q] of [[1.9, 2.1, 0.5], [2.2, 1.0, -0.6]]) s.kutiya("mat", "#8f8879", 0.5, 0.008, 0.004, x, y, 0.001, { rz: q }); });
  s.v(0, 0, -D / 2, 0, () => { stena(s, W / 2, H, { cv: "#dfe5dc", otvori: [{ x: 1.75, w: 1.15, y: 0.85, h: 1.4 }] }); kartinaRamka(s, kartina(A, "#5f8577", "#33454b"), 0.6, 0.75, 0.85, 1.25); s.kutiya("svetlo", "#ffe9c4", W / 2, 0.02, 0.03, W / 4, H - 0.04, 0.03); });
  s.v(-W / 2, 0, D / 2, Math.PI / 2, () => stena(s, D, H, { cv: "#b3ab9c", perv: false, otvori: [{ x: 1.2, w: 1.4, y: 0.9, h: 1.3, ram: "#a98c68" }] }));
  // преди: кофи, стълба, чували, найлон
  s.kutiya("mat", "#d7d6cf", 2.4, 0.006, 1.8, -1.8, 0, -0.9, { ry: 0.05 }); s.v(-1.3, 0, -1.35, 0.1, () => stalba(s, 1.85));
  kofaBoya(s, -2.2, 0.01, -1.0, "#dfe5dc"); kofaBoya(s, -1.95, 0.01, -0.6, A); for (let i = 0; i < 4; i++) s.kutiya("mat", ["#c9c1ae", "#bdb49f"][i % 2], 0.62, 0.15, 0.38, -2.75 + (i % 2) * 0.05, Math.floor(i) * 0.145, 0.45, { b: 0.05, ry: i * 0.08 });
  for (let i = 0; i < 14; i++) s.kutiya("tukla", "#a9583f", 0.12 + r() * 0.1, 0.06, 0.08, -2.6 + r() * 1.1, 0, -1.7 + r() * 0.35, { ry: r() * 3 });
  // майсторът боядисва границата
  s.v(-0.35, 0, -1.35, Math.PI + 0.2, () => { chovek(s, { poza: "raboti", cv: "#e9e6de", pan: "#3f6385", kosa: "#d9a62c" }); }); s.v(-0.18, 1.35, -1.98, { rx: 0.1 }, () => { s.cil("plat", "#dfe5dc", 0.035, 0.035, 0.24, 0, -0.12, 0, { rz: Math.PI / 2 }); s.cil("darvo", "#b98a55", 0.012, 0.012, 0.3, 0, -0.32, 0.06, { rx: 0.3 }); });
  // след
  s.v(1.75, 0.008, 0.0, 0, () => { kilim(s, 2.4, 1.9, "#e2dccf", "#b7a78b"); s.v(0, 0, -1.05, 0, () => divan(s, 1.9, "#6f8f86", "#e0a24c")); s.v(0, 0.012, 0.15, 0, () => { masaKragla(s, 0.38, 0.4, "#f3f0ea"); chasha(s, 0.12, 0.4, 0.05); }); });
  s.v(2.95, 0.008, -1.7, 0, () => lampaStoyashta(s, 1.6)); s.v(2.95, 0.008, 1.55, 0, () => rastenie(s, 1.3, "palma", "#c9b18a", 4));
  s.v(0.35, 0.008, 1.55, Math.PI + 0.1, () => chovek(s, { poza: "telefon", cv: A, pan: "#2c3338", kosa: "#2a1d15" }));
  s.v(-1.55, 0, 1.45, 0.45, () => { s.kutiya("boya", "#2a2e32", 0.7, 0.03, 0.42); s.kutiya("boya", "#2a2e32", 0.07, 0.4, 0.05, 0, 0.03, -0.03); s.v(0, 0.3, 0, 0, () => plosak(s, publikacia({ akc: A, ime: "Преди и след", red: "Готов пост" }), 1.05, 1.32, { rx: 0 })); });
  return { etiketi: [{ t: "Преди", p: [-2.4, 2.2, -1.9] }, { t: "След", p: [1.75, 1.35, -0.9] }, { t: "Готов пост", p: [-1.55, 1.75, 1.45] }], fokus: [0, 1.0, -0.4], ygal: [28, 28] };
}

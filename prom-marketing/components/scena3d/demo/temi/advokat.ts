/* Адвокатска кантора: библиотека, масивно бюро, клиенти и записан час. */
import type { Scena } from "../osnova/dvigatel";
import type { Stroitel } from "../osnova/stroitel";
import { telefon, kartina, tablo } from "../osnova/ekrani";
import { staya, zavesi, oblicovka } from "../detayli/arhitektura";
import { kreslo, kilim, raft, lampaStoyashta } from "../detayli/mebeli";
import { laptop, totem } from "../detayli/tehnika";
import { chovek } from "../detayli/hora";
import { hartii, knigi, kartinaRamka, papki } from "../detayli/stoka";
import { rastenie } from "../detayli/priroda";
import { sluchai } from "../osnova/teksturi";

/** Везни от месинг. */
export function vezni(s: Stroitel, x: number, y: number, z: number, m = 1) { const M = "#c6a25c"; s.v(x, y, z, { s: m, ry: 0.3 }, () => { s.strug("metal", M, [[0.09, 0], [0.085, 0.02], [0.03, 0.04], [0.014, 0.08], [0.012, 0.4], [0.022, 0.42], [0.001, 0.45]]); s.traba("metal", M, [[-0.19, 0.375, 0], [-0.1, 0.4, 0], [0, 0.39, 0], [0.1, 0.4, 0], [0.19, 0.375, 0]], 0.008); for (const q of [-0.19, 0.19]) { for (const d of [-0.05, 0.05]) s.traba("metal", M, [[q, 0.375, 0], [q + d, 0.2, 0]], 0.0022); s.strug("metal", M, [[0.001, 0.0], [0.045, 0.008], [0.066, 0.025], [0.06, 0.026], [0.001, 0.008]], q, 0.178, 0); } }); }

export default function advokat(s: Stroitel): Scena {
  const O = "#6b4129", A = "#7a2f38", K = ["#7a2f38", "#2e4a3c", "#26384d", "#8a6a3c", "#4b2f28", "#c9b48a"], r = sluchai(8);
  staya(s, { W: 6.0, D: 4.4, H: 2.9, pod: "parket", podCv: "#8f6041",
    zad: { cv: "#e9e1d0", perv: O, fn: () => { for (let i = 0; i < 3; i++) s.v(0.8 + i * 1.3, 0, 0.2, 0, () => { raft(s, 1.26, 2.55, 0.36, 7, { cv: O }, (y, k) => { if ((i + k) % 5 === 3) { papki(s, 6, ["#26384d", A], -0.58, y, 0); knigi(s, 0.5, 0.05, y, 0, r, K); } else knigi(s, 1.12, -0.58, y, 0, r, K); }); s.kutiya("darvo", O, 1.34, 0.08, 0.42, 0, 2.55, 0, { b: 0.015 }); }); kartinaRamka(s, kartina(A, "#c6a25c", "#26384d"), 0.9, 0.7, 5.0, 1.45, "#8a6a3c"); } },
    lyava: { cv: "#dcd3bf", perv: O, otvori: [{ x: 0.9, w: 1.7, y: 0.7, h: 1.7 }], fn: () => { oblicovka(s, "darvo", O, 0, 4.4, 0.085, 0.5, 0.02); zavesi(s, 0.9, 1.7, 2.65, A); } } });
  s.v(0.35, 0, -0.45, 0, () => { s.v(0, 0, 0.5, 0, () => kilim(s, 3.4, 2.9, "#8f3b3c", "#d9c08a"));
    s.kutiya("darvo", O, 1.9, 0.05, 0.92, 0, 0.73, 0, { b: 0.012 }); s.kutiya("plat", "#2e4a3c", 1.2, 0.006, 0.55, 0, 0.779, -0.05); for (const x of [-0.68, 0.68]) { s.kutiya("darvo", O, 0.46, 0.7, 0.82, x, 0.03, 0); for (let i = 0; i < 3; i++) { s.kutiya("darvo", "#75492f", 0.4, 0.2, 0.014, x, 0.07 + i * 0.22, 0.415); s.kutiya("metal", "#c6a25c", 0.12, 0.014, 0.018, x, 0.17 + i * 0.22, 0.428); } } s.kutiya("darvo", "#75492f", 0.92, 0.5, 0.025, 0, 0.2, 0.36);
    s.v(-0.1, 0.785, -0.12, Math.PI, () => laptop(s, tablo({ akc: A, naslov: "Срокове по дела", koloni: [{ ime: "Тази седмица", karti: ["Отговор", "Среща"] }, { ime: "Готови", karti: ["Договор"] }] }), 0.36)); hartii(s, 10, 0.45, 0.78, 0.02); vezni(s, -0.72, 0.78, 0.18, 1.0); knigi(s, 0.16, 0.66, 0.78, -0.22, r, K);
    s.kutiya("metal", "#c6a25c", 0.12, 0.015, 0.12, 0.8, 0.78, 0.25); s.cil("metal", "#c6a25c", 0.008, 0.008, 0.32, 0.8, 0.79, 0.25); s.kapsula("lak", "#2e6b4a", 0.055, 0.16, 0.8, 1.05, 0.25, { rx: 0 });
    s.v(0, 0, -0.95, 0, () => kreslo(s, "#4b2f28", O)); s.v(0, 0, -0.86, 0, () => chovek(s, { poza: "sednal", cv: "#26303a", pan: "#1f262c", kosa: "#5b3420", dalga: true })); });
  for (const [x, q] of [[-0.25, Math.PI + 0.25], [0.95, Math.PI - 0.25]]) s.v(x, 0, 0.95, q, () => kreslo(s, "#7a5a40", O)); s.v(-0.25, 0, 0.9, Math.PI + 0.25, () => chovek(s, { poza: "sednal", cv: "#8b98a2", pan: "#3a4249", kosa: "#c9c4ba" }));
  s.v(-2.55, 0, 1.75, 0, () => lampaStoyashta(s, 1.65, "#e3d3ae")); s.v(-2.5, 0, -1.5, 0, () => rastenie(s, 1.35, "fikus", "#8a6a3c", 5)); s.v(2.6, 0, -1.7, 0, () => { s.kutiya("darvo", O, 0.5, 0.95, 0.4); vezni(s, 0, 0.95, 0, 1.9); });
  s.v(2.25, 0, 1.15, 0.5, () => totem(s, telefon({ akc: A, naslov: "Консултация", izvestie: ["Записан час", "Потвърден от кантората"], redove: ["Въпросът е описан", "Документите са качени", "Напомняне за срока"], buton: "Виж часа" })));
  return { etiketi: [{ t: "Библиотека", p: [-1.0, 2.75, -2.0] }, { t: "Консултация", p: [0.2, 1.6, -0.3] }, { t: "Записан час", p: [2.25, 1.82, 1.15] }], fokus: [0.4, 1.0, -0.2] };
}

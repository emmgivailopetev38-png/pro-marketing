/* Санитария: тоалетна, мивка с шкаф, душ, вана, тръби. Гърбът е към z = 0. */
import type { Stroitel } from "../osnova/stroitel";
import { ogledalo } from "../osnova/ekrani";

export function toaletna(s: Stroitel) {
  s.kutiya("lak", "#fafaf8", 0.38, 0.36, 0.17, 0, 0.4, 0.09, { b: 0.03 }); s.kutiya("lak", "#fafaf8", 0.4, 0.03, 0.19, 0, 0.76, 0.09, { b: 0.01 }); s.cil("hrom", "#d5d9db", 0.022, 0.022, 0.012, 0, 0.79, 0.09);
  s.v(0, 0, 0.42, { ry: 0, s: 1 }, () => { s.strug("lak", "#fafaf8", [[0.12, 0], [0.11, 0.18], [0.19, 0.38], [0.2, 0.41], [0.16, 0.41], [0.12, 0.3], [0.001, 0.26]], 0, 0, 0, { sz: 1.3 }); s.strug("lak", "#f1f1ee", [[0.125, 0.41], [0.205, 0.41], [0.205, 0.435], [0.125, 0.435], [0.125, 0.41]], 0, 0, 0, { sz: 1.28 }); });
  s.kutiya("lak", "#fafaf8", 0.24, 0.4, 0.3, 0, 0, 0.2, { b: 0.05 });
}

export function mivka(s: Stroitel, w = 0.8, cv = "#b98d5f") {
  s.kutiya("darvo", cv, w, 0.42, 0.44, 0, 0.36, 0.23); for (const q of [0.38, 0.59]) { s.kutiya("darvo", cv, w - 0.02, 0.195, 0.016, 0, q, 0.455); s.kutiya("metal", "#3a4044", w * 0.4, 0.014, 0.018, 0, q + 0.15, 0.468); }
  s.kutiya("mramor", "#f3f1ec", w + 0.02, 0.03, 0.48, 0, 0.78, 0.24); s.strug("lak", "#fcfcfa", [[0.13, 0], [0.2, 0.11], [0.185, 0.115], [0.12, 0.02], [0.001, 0.015]], 0, 0.81, 0.25, { seg: 28 });
  s.traba("hrom", "#d9dddf", [[0, 0.81, 0.06], [0, 1.06, 0.06], [0, 1.09, 0.1], [0, 1.05, 0.19]], 0.013); s.kutiya("hrom", "#d9dddf", 0.018, 0.07, 0.018, 0.06, 0.95, 0.06);
  s.kutiya("svetlo", "#fff1d2", w * 0.86, 0.94, 0.012, 0, 1.18, 0.012); s.kutiya("boya", "#2b2f33", w * 0.84, 0.92, 0.02, 0, 1.19, 0.018); s.risunka(ogledalo(), w * 0.8, 0.88, 0, 1.65, 0.0295, {}, false);
}

export function dush(s: Stroitel, w = 0.95) {
  s.kutiya("lak", "#f5f5f2", w, 0.045, w, 0, 0, w / 2, { b: 0.012 }); s.kutiya("hrom", "#cfd4d6", 0.6, 0.008, 0.06, 0, 0.042, 0.12);
  s.cil("hrom", "#d9dddf", 0.012, 0.012, 1.15, 0, 1.0, 0.07); s.traba("hrom", "#d9dddf", [[0, 2.12, 0.07], [0, 2.18, 0.12], [0, 2.18, 0.4]], 0.012); s.cil("hrom", "#d9dddf", 0.14, 0.14, 0.014, 0, 2.15, 0.42);
  s.kutiya("hrom", "#d9dddf", 0.24, 0.05, 0.06, 0, 1.0, 0.05); s.traba("hrom", "#c3c8ca", [[0.1, 1.0, 0.08], [0.2, 0.7, 0.13], [0.16, 1.3, 0.12], [0.05, 1.5, 0.12]], 0.008);
  s.kutiya("staklo", "#a9d3dc", w, 1.95, 0.012, 0, 0.05, w); s.kutiya("staklo", "#a9d3dc", 0.012, 1.95, w, w / 2, 0.05, w / 2); s.kutiya("hrom", "#cfd4d6", 0.025, 1.97, 0.025, w / 2, 0.045, w); s.kutiya("hrom", "#cfd4d6", 0.02, 0.3, 0.05, -w * 0.28, 0.95, w + 0.02);
}

/** Тръба с муфи по точките. */
export function trabi(s: Stroitel, t: [number, number, number][], cv: string, r = 0.028) {
  s.traba("boya", cv, t, r, { ostar: true }); for (const p of t.slice(1, -1)) s.sfera("metal", "#c8a25a", r * 1.45, p[0], p[1], p[2], 1, 12);
}

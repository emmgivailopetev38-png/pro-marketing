/* Мебелите. Лицето им е към +z, стъпват на y = 0. */
import type { Mat } from "../osnova/materiali";
import type { Stroitel } from "../osnova/stroitel";
import { DAB, GRAFIT } from "./arhitektura";

/** Работно бюро: плот, метална рамка и контейнер с чекмеджета (плотът е на 0,74). */
export function buro(s: Stroitel, w = 1.4, d = 0.7, o: { plot?: string; ram?: string; kont?: -1 | 0 | 1 } = {}) {
  const ram = o.ram ?? GRAFIT;
  s.kutiya("darvo", o.plot ?? DAB, w, 0.032, d, 0, 0.71, 0, { b: 0.006 });
  for (const x of [-w / 2 + 0.05, w / 2 - 0.05]) {
    for (const z of [-d / 2 + 0.05, d / 2 - 0.05]) s.kutiya("boya", ram, 0.04, 0.71, 0.04, x, 0, z);
    s.kutiya("boya", ram, 0.04, 0.04, d - 0.1, x, 0.66, 0);
    s.kutiya("boya", ram, 0.04, 0.03, d - 0.1, x, 0.02, 0);
  }
  s.kutiya("boya", ram, w - 0.1, 0.04, 0.03, 0, 0.66, -d / 2 + 0.05);
  const k = o.kont ?? 1;
  if (k) s.v(k * (w / 2 - 0.28), 0, 0, 0, () => {
    s.kutiya("boya", "#eceae5", 0.4, 0.55, d - 0.14, 0, 0.05, 0);
    for (let i = 0; i < 3; i++) {
      s.kutiya("boya", "#f7f5f1", 0.38, 0.165, 0.016, 0, 0.065 + i * 0.178, (d - 0.14) / 2 + 0.006);
      s.kutiya("metal", "#8b9094", 0.13, 0.012, 0.018, 0, 0.18 + i * 0.178, (d - 0.14) / 2 + 0.024);
    }
    for (const x of [-0.15, 0.15]) for (const z of [-0.2, 0.2]) s.cil("mat", "#202224", 0.025, 0.025, 0.05, x, 0, z, { seg: 12 });
  });
}

export function stolOfis(s: Stroitel, cv = "#3d4852") {
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    s.kutiya("metal", "#b9bec2", 0.29, 0.028, 0.045, Math.cos(a) * 0.15, 0.07, -Math.sin(a) * 0.15, { ry: a });
    s.sfera("mat", "#1d1f21", 0.032, Math.cos(a) * 0.29, 0.032, -Math.sin(a) * 0.29, 1, 12);
  }
  s.cil("hrom", "#cfd3d6", 0.026, 0.03, 0.33, 0, 0.09, 0);
  s.kutiya("plat", cv, 0.49, 0.09, 0.48, 0, 0.42, 0, { b: 0.035 });
  s.kutiya("boya", "#25282b", 0.05, 0.34, 0.03, 0, 0.42, -0.25);
  s.kutiya("plat", cv, 0.46, 0.55, 0.07, 0, 0.6, -0.23, { b: 0.03, rx: -0.1 });
  for (const x of [-0.275, 0.275]) {
    s.kutiya("boya", "#25282b", 0.03, 0.22, 0.04, x, 0.45, -0.03);
    s.kutiya("mat", "#2a2d30", 0.06, 0.026, 0.26, x, 0.66, 0, { b: 0.01 });
  }
}

/** Стол за посетител или маса: дървени крака, тапицирана черупка. */
export function stol(s: Stroitel, cv = "#7d8b86", krak = DAB) {
  for (const x of [-0.19, 0.19]) for (const z of [-0.18, 0.18]) s.cil("darvo", krak, 0.016, 0.012, 0.43, x * 1.06, 0, z * 1.06, { rx: z > 0 ? -0.07 : 0.07, rz: x > 0 ? 0.07 : -0.07, seg: 12 });
  s.kutiya("plat", cv, 0.46, 0.065, 0.44, 0, 0.42, 0, { b: 0.028 });
  s.kutiya("plat", cv, 0.45, 0.38, 0.05, 0, 0.47, -0.21, { b: 0.022, rx: -0.14 });
}

export function kreslo(s: Stroitel, cv = "#8a5a44", krak = "#3a2a20") {
  for (const x of [-0.29, 0.29]) for (const z of [-0.27, 0.27]) s.cil("darvo", krak, 0.02, 0.014, 0.17, x, 0, z, { seg: 12 });
  s.kutiya("plat", cv, 0.72, 0.16, 0.7, 0, 0.16, 0, { b: 0.04 });
  s.kutiya("plat", cv, 0.52, 0.13, 0.56, 0, 0.31, 0.05, { b: 0.05 });
  s.kutiya("plat", cv, 0.72, 0.58, 0.15, 0, 0.28, -0.29, { b: 0.06, rx: -0.12 });
  for (const x of [-0.32, 0.32]) s.kutiya("plat", cv, 0.13, 0.34, 0.64, x, 0.24, 0.02, { b: 0.05 });
}

export function divan(s: Stroitel, w = 1.9, cv = "#7c8a92", vaz = "#d8b26a") {
  for (const x of [-w / 2 + 0.12, w / 2 - 0.12]) for (const z of [-0.32, 0.32]) s.cil("darvo", "#3a2a20", 0.022, 0.016, 0.13, x, 0, z, { seg: 12 });
  s.kutiya("plat", cv, w, 0.19, 0.84, 0, 0.12, 0, { b: 0.04 });
  s.kutiya("plat", cv, w, 0.5, 0.2, 0, 0.27, -0.33, { b: 0.07, rx: -0.08 });
  for (const x of [-w / 2 + 0.08, w / 2 - 0.08]) s.kutiya("plat", cv, 0.17, 0.36, 0.84, x, 0.2, 0, { b: 0.06 });
  const n = w > 1.6 ? 2 : 1, sw = (w - 0.36) / n;
  for (let i = 0; i < n; i++) s.kutiya("plat", cv, sw - 0.012, 0.15, 0.6, -w / 2 + 0.18 + sw * (i + 0.5), 0.3, 0.09, { b: 0.05 });
  s.kutiya("plat", vaz, 0.4, 0.38, 0.13, -w / 2 + 0.4, 0.45, -0.12, { b: 0.06, rx: -0.3, ry: 0.2 });
}

export function masa(s: Stroitel, w = 1.2, d = 0.7, h = 0.75, plot = DAB, krak = "#2d3135", mat: Mat = "darvo") {
  s.kutiya(mat, plot, w, 0.034, d, 0, h - 0.034, 0, { b: 0.008 });
  for (const x of [-w / 2 + 0.07, w / 2 - 0.07]) for (const z of [-d / 2 + 0.07, d / 2 - 0.07]) s.kutiya("boya", krak, 0.045, h - 0.034, 0.045, x, 0, z);
  for (const z of [-d / 2 + 0.07, d / 2 - 0.07]) s.kutiya("boya", krak, w - 0.16, 0.05, 0.022, 0, h - 0.09, z);
}

export function masaKragla(s: Stroitel, r = 0.4, h = 0.74, plot = "#f4f1ec", mat: Mat = "mramor") {
  s.cil(mat, plot, r, r, 0.026, 0, h - 0.026, 0);
  s.strug("boya", "#2a2d30", [[0.001, h - 0.026], [0.08, h - 0.03], [0.026, h - 0.09], [0.024, 0.09], [0.06, 0.05], [r * 0.6, 0.016], [r * 0.6, 0], [0.001, 0]]);
}

/** Отворен стелаж; fn пълни всеки рафт (y на плота, номер). */
export function raft(s: Stroitel, w: number, h: number, d: number, n: number, o: { cv?: string; mat?: Mat; grab?: boolean; kraka?: string } = {}, fn?: (y: number, i: number) => void) {
  const mat = o.mat ?? "darvo", cv = o.cv ?? DAB, t = 0.024;
  if (o.kraka) for (const x of [-w / 2 + 0.02, w / 2 - 0.02]) for (const z of [-d / 2 + 0.02, d / 2 - 0.02]) s.kutiya("boya", o.kraka, 0.035, h, 0.035, x, 0, z);
  else for (const x of [-w / 2 + t / 2, w / 2 - t / 2]) s.kutiya(mat, cv, t, h, d, x, 0, 0);
  if (o.grab !== false) s.kutiya(mat, cv, w - 2 * t, h - 0.06, 0.008, 0, 0.05, -d / 2 + 0.006, { b: 0.001 });
  for (let i = 0; i <= n; i++) {
    const y = 0.06 + (i * (h - 0.06 - t)) / n;
    s.kutiya(mat, cv, w - (o.kraka ? 0 : 2 * t), t, d - 0.01, 0, y, 0);
    if (i < n) fn?.(y + t, i);
  }
  if (!o.kraka) s.kutiya(mat, cv, w - 2 * t, 0.06, d - 0.06, 0, 0, -0.02);
}

/** Шкаф с врати и дръжки. */
export function shkaf(s: Stroitel, w: number, h: number, d: number, vrati = 2, cv = "#efece6", dr = "#8a8f93", mat: Mat = "boya") {
  s.kutiya("mat", "#33373a", w - 0.05, 0.07, d - 0.06, 0, 0, -0.02);
  s.kutiya(mat, cv, w, h - 0.07, d - 0.02, 0, 0.07, -0.01);
  const vw = w / vrati;
  for (let i = 0; i < vrati; i++) {
    const x = -w / 2 + vw * (i + 0.5);
    s.kutiya(mat, cv, vw - 0.008, h - 0.084, 0.019, x, 0.077, d / 2 - 0.006, { b: 0.004 });
    const dx = vrati === 1 || i % 2 === 0 ? vw / 2 - 0.045 : -vw / 2 + 0.045;
    s.kutiya("metal", dr, 0.014, Math.min(0.2, h * 0.25), 0.02, x + dx, h > 1.2 ? 1 : h * 0.6, d / 2 + 0.014);
  }
}

/** Тезгях/рецепция: облицован корпус, каменен плот, LED ивица. */
export function tezgyah(s: Stroitel, w: number, d = 0.62, h = 1.05, o: { cv?: string; plot?: string; led?: string; mat?: Mat; letvi?: boolean } = {}) {
  s.kutiya("mat", "#26292c", w - 0.08, 0.09, d - 0.1, 0, 0, -0.03);
  s.kutiya(o.mat ?? "darvo", o.cv ?? DAB, w, h - 0.14, d - 0.04, 0, 0.1, -0.02, { b: 0.006 });
  if (o.letvi !== false) {
    const n = Math.round(w / 0.09);
    for (let i = 0; i < n; i++) s.kutiya(o.mat ?? "darvo", o.cv ?? DAB, 0.05, h - 0.18, 0.026, -w / 2 + ((i + 0.5) * w) / n, 0.12, d / 2 - 0.028, { b: 0.006 });
  }
  if (o.led) s.kutiya("svetlo", o.led, w - 0.1, 0.016, 0.012, 0, 0.088, d / 2 - 0.05);
  s.kutiya("mramor", o.plot ?? "#f2efea", w + 0.06, 0.036, d + 0.06, 0, h - 0.036, 0, { b: 0.006 });
}

export function kilim(s: Stroitel, w: number, d: number, cv = "#c9bda9", rab = "#8d7d68") {
  s.kutiya("plat", rab, w, 0.012, d, 0, 0, 0, { b: 0.004 });
  s.kutiya("plat", cv, w - 0.12, 0.016, d - 0.12, 0, 0, 0, { b: 0.004 });
}

export function lampaViseshta(s: Stroitel, dolu: number, gore: number, cv = "#2b2e31", r = 0.17) {
  s.cil("mat", "#1f2123", 0.005, 0.005, gore - dolu - 0.17, 0, dolu + 0.17, 0, { seg: 6 });
  s.strug("boya", cv, [[r, 0], [r * 0.93, 0.06], [r * 0.55, 0.13], [0.03, 0.16], [0.026, 0.2], [0.001, 0.2]], 0, dolu, 0);
  s.strug("svetlo", "#ffe9bd", [[0.001, 0.02], [r * 0.9, 0.02]], 0, dolu, 0, { rx: Math.PI });
  s.sfera("svetlo", "#fff3d6", r * 0.34, 0, dolu + 0.02, 0, 1, 14);
}

export function lampaStoyashta(s: Stroitel, h = 1.55, cv = "#e9dfcd") {
  s.cil("metal", "#8f7a55", 0.14, 0.15, 0.022);
  s.cil("metal", "#8f7a55", 0.011, 0.011, h - 0.2, 0, 0.02, 0);
  s.strug("plat", cv, [[0.2, 0], [0.145, 0.27]], 0, h - 0.26, 0);
  s.strug("svetlo", "#ffeccb", [[0.001, 0], [0.19, 0]], 0, h - 0.23, 0, { rx: Math.PI });
}

export function lampaBuro(s: Stroitel, cv = "#2d3235") {
  s.cil("boya", cv, 0.075, 0.08, 0.018);
  s.traba("boya", cv, [[0, 0.01, 0], [-0.09, 0.22, 0], [0.06, 0.42, 0]], 0.008, { ostar: true });
  s.v(0.09, 0.4, 0, { rz: -0.7 }, () => { s.strug("boya", cv, [[0.065, -0.05], [0.03, 0.04], [0.001, 0.05]]); s.cil("svetlo", "#ffedc4", 0.056, 0.056, 0.004, 0, -0.046, 0); });
}

export function leglo(s: Stroitel, w = 1.6, cv = "#f4f1ec", pok = "#8fa39a", tabl = DAB) {
  s.kutiya("darvo", tabl, w + 0.12, 0.2, 2.06, 0, 0.1, 0, { b: 0.01 });
  for (const x of [-w / 2, w / 2]) for (const z of [-0.92, 0.92]) s.kutiya("darvo", tabl, 0.06, 0.1, 0.06, x, 0, z);
  s.kutiya("plat", tabl === DAB ? "#b9a68c" : tabl, w + 0.12, 0.72, 0.09, 0, 0.3, -1.0, { b: 0.03 });
  s.kutiya("plat", "#fbfaf7", w, 0.2, 1.96, 0, 0.28, 0.02, { b: 0.05 });
  s.kutiya("plat", cv, w + 0.05, 0.075, 1.4, 0, 0.445, 0.31, { b: 0.035 });
  s.kutiya("plat", pok, w + 0.07, 0.045, 0.56, 0, 0.5, 0.68, { b: 0.02 });
  for (const x of [-w / 4, w / 4]) s.kutiya("plat", "#ffffff", w * 0.42, 0.13, 0.38, x, 0.49, -0.7, { b: 0.06, rx: 0.16 });
}

/** Кухненски ред с плот, мивка, котлон, фурна и горни шкафове. */
export function kuhnya(s: Stroitel, w = 2.4, o: { cv?: string; plot?: string; gorni?: boolean; mat?: Mat } = {}) {
  const cv = o.cv ?? "#5d7468", n = Math.round(w / 0.6), k = w / n, mat = o.mat ?? "boya";
  s.kutiya("mat", "#25282a", w, 0.1, 0.5, 0, 0, -0.03);
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + k * (i + 0.5);
    s.kutiya(mat, cv, k - 0.004, 0.76, 0.56, x, 0.1, 0);
    if (i === n - 2) {
      s.kutiya("metal", "#30353a", k - 0.02, 0.58, 0.02, x, 0.17, 0.285);
      s.kutiya("lak", "#0f1214", k - 0.12, 0.34, 0.01, x, 0.23, 0.297);
      s.kutiya("hrom", "#d5d8da", k - 0.12, 0.018, 0.025, x, 0.64, 0.315);
    } else {
      s.kutiya(mat, cv, k - 0.014, 0.74, 0.019, x, 0.11, 0.287, { b: 0.004 });
      s.kutiya("metal", "#b9a37a", 0.15, 0.012, 0.022, x, 0.77, 0.306);
    }
  }
  s.kutiya("mramor", o.plot ?? "#f1eee8", w + 0.02, 0.038, 0.63, 0, 0.86, 0.01, { b: 0.005 });
  const xk = -w / 2 + k * (n - 1.5);
  s.kutiya("lak", "#101315", 0.54, 0.008, 0.48, xk, 0.898, 0, { b: 0.003 });
  for (const [x, z, r] of [[-0.13, -0.11, 0.09], [0.13, -0.11, 0.075], [-0.13, 0.12, 0.075], [0.13, 0.12, 0.09]]) s.cil("mat", "#3a3f43", r, r, 0.002, xk + x, 0.906, z);
  const xm = -w / 2 + k * 0.6;
  s.kutiya("metal", "#9aa0a4", 0.46, 0.006, 0.38, xm, 0.897, 0, { b: 0.002 });
  s.kutiya("metal", "#5c6266", 0.4, 0.004, 0.32, xm, 0.902, 0.01, { b: 0.001 });
  s.traba("hrom", "#e0e3e5", [[xm, 0.9, -0.2], [xm, 1.18, -0.2], [xm, 1.24, -0.12], [xm, 1.16, -0.05]], 0.013);
  if (o.gorni !== false) {
    for (let i = 0; i < n; i++) if (i !== n - 2) {
      const x = -w / 2 + k * (i + 0.5);
      s.kutiya(mat, cv, k - 0.006, 0.68, 0.33, x, 1.46, -0.13);
      s.kutiya(mat, cv, k - 0.016, 0.665, 0.018, x, 1.467, 0.043, { b: 0.004 });
    }
    s.profil("metal", "#aeb4b8", [[-0.29, 0], [0.29, 0], [0.13, 0.17], [0.13, 0.6], [-0.13, 0.6], [-0.13, 0.17]], 0.3, xk, 1.5, -0.13);
    s.kutiya("svetlo", "#fff2d4", 0.4, 0.004, 0.1, xk, 1.494, -0.1);
  }
}

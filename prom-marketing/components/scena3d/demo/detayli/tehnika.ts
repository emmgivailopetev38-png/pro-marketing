/* Техниката: екрани, лаптопи, камери, принтери и тотемът със системата. */
import type { Stroitel } from "../osnova/stroitel";

const CHER = "#1b1e21", SIV = "#b4b9bd";

/** Тотем с екран: „телефонът“ на системата в човешки ръст (1,75 м). */
export function totem(s: Stroitel, k: HTMLCanvasElement, h = 1.72, obod = CHER) {
  const w = h * 0.485;
  s.kutiya("metal", "#3a3f44", w * 0.86, 0.022, 0.36, 0, 0, 0, { b: 0.006 });
  s.kutiya("lak", obod, w, h, 0.075, 0, 0.022, 0, { b: 0.03 });
  s.kutiya("metal", "#8d9398", w + 0.008, h - 0.12, 0.03, 0, 0.08, 0, { b: 0.01 });
  s.risunka(k, w - 0.07, h - 0.09, 0, 0.022 + h / 2, 0.0392);
}

/** Екран на стена или стойка. */
export function ekranStena(s: Stroitel, k: HTMLCanvasElement, w = 1.5, stoyka = false) {
  const h = (w * 9) / 16;
  s.kutiya("lak", CHER, w + 0.035, h + 0.035, 0.045, 0, -h / 2 - 0.0175, 0.03, { b: 0.008 });
  s.risunka(k, w, h, 0, 0, 0.0545);
  if (stoyka) {
    for (const x of [-w * 0.3, w * 0.3]) s.kutiya("boya", "#2a2e32", 0.05, 0.03, 0.6, x, -1.45, 0.02);
    for (const x of [-w * 0.3, w * 0.3]) s.kutiya("boya", "#2a2e32", 0.05, 1.45, 0.045, x, -1.43, -0.02);
  } else s.kutiya("boya", "#2a2e32", w * 0.4, h * 0.4, 0.02, 0, -h * 0.2, 0.004);
}

export function monitor(s: Stroitel, k: HTMLCanvasElement, w = 0.56) {
  const h = (w * 9) / 16;
  s.kutiya("metal", SIV, 0.22, 0.012, 0.17);
  s.kutiya("metal", SIV, 0.045, 0.17, 0.02, 0, 0.01, -0.03);
  s.kutiya("lak", CHER, w + 0.02, h + 0.025, 0.028, 0, 0.12, 0, { b: 0.006 });
  s.risunka(k, w, h, 0, 0.133 + h / 2, 0.0152);
}

export function klaviatura(s: Stroitel) {
  s.kutiya("boya", "#e6e7e7", 0.4, 0.014, 0.13, 0, 0, 0, { b: 0.004 });
  for (let i = 0; i < 4; i++) s.kutiya("mat", "#fafafa", 0.375, 0.006, 0.023, 0, 0.013, -0.045 + i * 0.03, { b: 0.002 });
  s.kapsula("boya", "#eceded", 0.026, 0.045, 0.28, 0.012, 0, { rx: Math.PI / 2 });
}

export function laptop(s: Stroitel, k: HTMLCanvasElement, w = 0.34) {
  const d = w * 0.68;
  s.kutiya("metal", SIV, w, 0.014, d, 0, 0, 0, { b: 0.004 });
  s.kutiya("mat", "#2b2f33", w * 0.86, 0.002, d * 0.42, 0, 0.0135, -d * 0.16, { b: 0.0005 });
  s.kutiya("mat", "#9ea3a7", w * 0.34, 0.002, d * 0.26, 0, 0.0135, d * 0.3, { b: 0.0005 });
  s.v(0, 0.012, -d / 2, { rx: -0.28 }, () => {
    s.kutiya("metal", SIV, w, d * 0.98, 0.009, 0, 0, 0, { b: 0.003 });
    s.risunka(k, w * 0.94, d * 0.88, 0, d * 0.5, 0.0056);
  });
}

/** Легнал или подпрян таблет/телефон. */
export function plosak(s: Stroitel, k: HTMLCanvasElement, w: number, h: number, o: { rx?: number } = {}) {
  s.v(0, 0.004, 0, { rx: o.rx ?? -Math.PI / 2 }, () => { s.kutiya("lak", CHER, w, h, 0.01, 0, 0, 0, { b: 0.004 }); s.risunka(k, w * 0.93, h * 0.93, 0, h / 2, 0.0062); });
}

export function kamera(s: Stroitel, cv = "#f2f3f3") {
  s.kutiya("boya", cv, 0.09, 0.12, 0.03, 0, -0.06, 0.015);
  s.kutiya("boya", cv, 0.035, 0.035, 0.14, 0, -0.02, 0.09);
  s.v(0, -0.03, 0.2, { rx: 0.32 }, () => {
    s.kutiya("boya", cv, 0.12, 0.105, 0.27, 0, -0.05, 0.04, { b: 0.02 });
    s.kutiya("boya", cv, 0.15, 0.012, 0.32, 0, 0.056, 0.06);
    s.cil("lak", "#0d0f11", 0.04, 0.04, 0.02, 0, -0.008, 0.18, { rx: Math.PI / 2 });
    s.cil("svetlo", "#ff4a3d", 0.007, 0.007, 0.006, 0.036, 0.034, 0.178, { rx: Math.PI / 2, seg: 10 });
  });
}

export function printer(s: Stroitel) {
  s.kutiya("boya", "#eef0f0", 0.46, 0.24, 0.4, 0, 0, 0, { b: 0.02 });
  s.kutiya("boya", "#4b5258", 0.44, 0.06, 0.38, 0, 0.24, 0, { b: 0.015 });
  s.kutiya("mat", "#23272a", 0.34, 0.05, 0.02, 0, 0.1, 0.195);
  s.kutiya("boya", "#dfe2e2", 0.32, 0.01, 0.2, 0, 0.06, 0.28);
  s.kutiya("mat", "#ffffff", 0.21, 0.012, 0.26, 0, 0.07, 0.26, { b: 0.001 });
  s.kutiya("svetlo", "#48c37e", 0.03, 0.008, 0.004, 0.15, 0.2, 0.201);
}

export function kasa(s: Stroitel, k: HTMLCanvasElement) {
  s.kutiya("boya", "#30353a", 0.2, 0.02, 0.18, 0, 0, 0);
  s.kutiya("boya", "#30353a", 0.05, 0.14, 0.05, 0, 0.02, -0.02);
  s.v(0, 0.13, 0, { rx: -0.35 }, () => { s.kutiya("lak", CHER, 0.36, 0.25, 0.022, 0, 0, 0); s.risunka(k, 0.335, 0.225, 0, 0.125, 0.0122); });
}

/** Стационарен телефон със слушалка. */
export function telefonBuro(s: Stroitel, cv = "#22272b") {
  s.kutiya("boya", cv, 0.2, 0.045, 0.22, 0, 0, 0, { b: 0.012, rx: 0.12 });
  s.kapsula("boya", cv, 0.026, 0.17, -0.065, 0.075, 0, { rx: Math.PI / 2 });
  s.kutiya("svetlo", "#8fe3c0", 0.085, 0.004, 0.045, 0.04, 0.056, -0.05, { rx: 0.12 });
  for (let i = 0; i < 9; i++) s.kutiya("mat", "#e6e8e9", 0.018, 0.006, 0.016, 0.012 + (i % 3) * 0.028, 0.05, 0.005 + Math.floor(i / 3) * 0.026, { rx: 0.12 });
}

/** Софтбокс на триножник. */
export function softboks(s: Stroitel, h = 1.75) {
  for (let i = 0; i < 3; i++) s.v(0, 0.75, 0, (i / 3) * Math.PI * 2, () => s.traba("boya", CHER, [[0, 0, 0], [0, -0.74, 0.42]], 0.011, { ostar: true }));
  s.cil("metal", "#4a4f54", 0.014, 0.014, h - 0.6, 0, 0.6, 0);
  s.v(0, h, 0.05, { rx: 0.22 }, () => {
    s.strug("mat", CHER, [[0.09, -0.16], [0.39, 0.13], [0.385, 0.14]], 0, 0, 0.02, { rx: Math.PI / 2, seg: 4, ry: 0 });
    s.kutiya("svetlo", "#fff8ea", 0.5, 0.5, 0.012, 0, -0.25, 0.14, { rz: 0 });
    s.kutiya("mat", CHER, 0.55, 0.55, 0.03, 0, -0.275, 0.12);
    s.cil("boya", CHER, 0.07, 0.07, 0.18, 0, -0.09, -0.16, { rx: Math.PI / 2 });
  });
}

/** Камера на триножник. */
export function kinokamera(s: Stroitel, h = 1.35) {
  for (let i = 0; i < 3; i++) s.v(0, h - 0.12, 0, (i / 3) * Math.PI * 2 + 0.5, () => s.traba("boya", CHER, [[0, 0, 0], [0, -(h - 0.13), 0.4]], 0.014, { ostar: true }));
  s.cil("metal", "#4a4f54", 0.03, 0.04, 0.12, 0, h - 0.12, 0);
  s.kutiya("boya", "#24282b", 0.13, 0.14, 0.2, 0, h, 0, { b: 0.015 });
  s.cil("lak", "#121416", 0.055, 0.05, 0.15, 0, h - 0.005, 0.17, { rx: Math.PI / 2 });
  s.cil("lak", "#3b5a78", 0.044, 0.044, 0.004, 0, h + 0.068, 0.247, { rx: Math.PI / 2 });
  s.kutiya("boya", "#24282b", 0.03, 0.04, 0.2, 0, h + 0.16, -0.01);
  s.kutiya("svetlo", "#ff4a3d", 0.012, 0.012, 0.004, 0.045, h + 0.115, 0.101);
}

/** Сноп гладки точки, които текат по линия: „пътят на заявката“. */
export function pat(s: Stroitel, t: [number, number, number][], cv: string, n = 5, r = 0.035) {
  const L = t.slice(1).map((p, i) => Math.hypot(p[0] - t[i][0], p[1] - t[i][1], p[2] - t[i][2]));
  const vs = L.reduce((a, b) => a + b, 0);
  const vzemi = (q: number) => {
    let d = q * vs;
    for (let i = 0; i < L.length; i++) { if (d <= L[i] || i === L.length - 1) { const k = Math.min(1, d / L[i]); return t[i].map((v, j) => v + (t[i + 1][j] - v) * k); } d -= L[i]; }
    return t[0];
  };
  for (let i = 0; i < n; i++) {
    const g = s.grupa(0, 0, 0, (q) => q.sfera("svetlo", cv, r, 0, 0, 0, 1, 14));
    s.dvizhi((v) => { const q = (v * 0.16 + i / n) % 1; const [x, y, z] = vzemi(q); g.position.set(x, y, z); g.scale.setScalar(Math.min(1, Math.sin(q * Math.PI) * 3)); });
  }
}

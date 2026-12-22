/* Цех: робот, конвейер с детайли, контрол на качеството и пулт. */
import type { Scena } from "../osnova/dvigatel";
import type { Stroitel } from "../osnova/stroitel";
import { tablo } from "../osnova/ekrani";
import { postament, stena } from "../detayli/arhitektura";
import { ekranStena } from "../detayli/tehnika";
import { chovek } from "../detayli/hora";
import { paleKashoni, kashon } from "../detayli/stoka";

/** Конвейер по x с дължина L; лентата е на 0,85. */
export function konveyer(s: Stroitel, L: number, w = 0.7, cv = "#2f6fb0") {
  for (const z of [-w / 2 - 0.04, w / 2 + 0.04]) { s.kutiya("boya", cv, L, 0.16, 0.06, 0, 0.7, z); s.kutiya("metal", "#b4babd", L, 0.03, 0.05, 0, 0.9, z); }
  s.kutiya("mat", "#30353a", L - 0.06, 0.02, w, 0, 0.83, 0); s.kutiya("mat", "#1b1e20", L - 0.1, 0.02, w - 0.05, 0, 0.72, 0);
  for (const x of [-L / 2 + 0.05, L / 2 - 0.05]) s.cil("metal", "#8f969a", 0.075, 0.075, w, x, 0.78 - w / 2, 0, { rx: Math.PI / 2 });
  const n = Math.max(2, Math.round(L / 1.4));
  for (let i = 0; i <= n; i++) { const x = -L / 2 + 0.2 + (i * (L - 0.4)) / n; for (const z of [-w / 2, w / 2]) { s.kutiya("boya", "#3a4147", 0.07, 0.72, 0.07, x, 0, z); s.kutiya("mat", "#1d2022", 0.13, 0.02, 0.13, x, 0, z); } s.kutiya("boya", "#3a4147", 0.05, 0.05, w, x, 0.25, 0); }
}

/** Робот с шест оси; връща функция за завой и наклон на рамото. */
export function robot(s: Stroitel, x: number, z: number, cv = "#e8731f") {
  s.v(x, 0, z, 0, () => { s.cil("boya", "#3a4147", 0.34, 0.38, 0.12); s.cil("lak", cv, 0.24, 0.3, 0.34, 0, 0.12, 0); });
  const kula = s.grupa(x, 0.46, z, (q) => { q.kutiya("lak", cv, 0.42, 0.34, 0.4, 0, 0, 0, { b: 0.06 }); q.cil("boya", "#2b2f32", 0.17, 0.17, 0.5, 0, 0.01, 0, { rx: Math.PI / 2 }); });
  const ramo = s.grupa(x, 0.72, z, (q) => {
    q.profil("lak", cv, [[-0.15, -0.1], [-0.1, 1.02], [0.1, 1.02], [0.15, -0.1]], 0.22, 0, 0, 0, { b: 0.04 });
    q.cil("boya", "#2b2f32", 0.14, 0.14, 0.34, 0, 0.82, 0, { rx: Math.PI / 2 });
    q.v(0, 1.0, 0, { rz: -1.95 }, () => {
      q.cil("lak", cv, 0.075, 0.12, 0.85, 0, 0.05, 0); q.cil("boya", "#2b2f32", 0.085, 0.085, 0.12, 0, 0.9, 0);
      q.traba("mat", "#1a1c1e", [[-0.1, 0.05, 0.1], [-0.2, 0.45, 0.12], [-0.08, 0.9, 0.06]], 0.018);
      q.v(0, 1.02, 0, { rz: -1.15 }, () => { q.cil("metal", "#c3c8cb", 0.05, 0.06, 0.16); for (const t of [-0.07, 0.07]) q.kutiya("metal", "#9aa0a4", 0.025, 0.18, 0.06, t, 0.16, 0); q.kutiya("metal", "#9aa0a4", 0.2, 0.03, 0.08, 0, 0.14, 0); });
    });
  });
  return (zavoy: number, naklon: number) => { kula.rotation.y = zavoy; ramo.rotation.set(0, zavoy, naklon); };
}

export default function proizvodstvo(s: Stroitel): Scena {
  const W = 9.4, D = 6.4, A = "#2f6fb0";
  postament(s, W, D, "beton", "#cfd1d0");
  s.v(-W / 2, 0, -D / 2, 0, () => {
    stena(s, W, 3.7, { t: 0.22, cv: "#e9eaea", perv: "#3a4147", otvori: [0, 1, 2, 3].map((i) => ({ x: 0.75 + i * 2.1, w: 1.6, y: 2.4, h: 0.95, ram: "#3a4147" })) });
    s.kutiya("boya", A, W, 0.1, 0.02, W / 2, 2.2, 0.01);
    s.v(7.1, 1.4, 0, 0, () => ekranStena(s, tablo({ akc: A, tamno: true, naslov: "Поръчки в цеха", koloni: [{ ime: "Чака", karti: ["Серия А", "Серия Б"] }, { ime: "На линия", karti: ["Серия В"] }, { ime: "Проверени", karti: ["Серия Г"] }] }), 2.4));
  });
  s.v(-W / 2, 0, D / 2, Math.PI / 2, () => { stena(s, D, 3.7, { t: 0.22, cv: "#dfe2e2", perv: "#3a4147", otvori: [{ x: 0.9, w: 2.6, h: 2.9, vid: "otvor" }] }); for (let i = 0; i < 9; i++) s.kutiya("metal", "#c3c8ca", 2.6, 0.13, 0.03, 2.2, 2.77 - 0.14 * i, -0.1); });
  s.kutiya("boya", "#e0b02e", W - 0.4, 0.008, 0.07, 0, 0, 1.55); s.kutiya("boya", "#e0b02e", W - 0.4, 0.008, 0.07, 0, 0, -1.75);
  s.v(0.2, 0, 0.35, 0, () => konveyer(s, 7.6));
  // тунелът за контрол
  s.v(2.1, 0, 0.35, 0, () => { for (const z of [-0.55, 0.55]) s.kutiya("boya", "#f1f2f2", 1.1, 1.75, 0.12, 0, 0, z); s.kutiya("boya", "#f1f2f2", 1.1, 0.34, 1.22, 0, 1.6, 0, { b: 0.03 }); s.kutiya("svetlo", "#7fe0ff", 0.9, 0.015, 0.7, 0, 1.585, 0); s.kutiya("boya", A, 1.11, 0.08, 1.23, 0, 1.72, 0); s.kutiya("svetlo", "#3ecf86", 0.2, 0.1, 0.01, 0.35, 1.45, 0.612); });
  const det = Array.from({ length: 7 }, () => s.grupa(0, 0.852, 0.35, (q) => { q.kutiya("metal", "#cfd4d7", 0.42, 0.1, 0.34); q.cil("metal", "#aab1b5", 0.12, 0.12, 0.14, 0, 0.1, 0); q.cil("mat", "#3a4147", 0.07, 0.07, 0.01, 0, 0.236, 0); for (const x of [-0.16, 0.16]) for (const z of [-0.12, 0.12]) q.cil("hrom", "#e3e6e8", 0.02, 0.02, 0.02, x, 0.1, z, { seg: 6 }); }));
  s.dvizhi((t) => det.forEach((g, i) => { g.position.x = -3.35 + ((t * 0.32 + i) % 7); }));
  const r1 = robot(s, -2.2, -0.95), r2 = robot(s, 0.2, -0.95);
  s.dvizhi((t) => { r1(-1.2 + Math.sin(t * 0.9) * 0.55, -0.12 + Math.sin(t * 1.8) * 0.12); r2(-1.6 + Math.sin(t * 0.9 + 2) * 0.55, -0.12 + Math.sin(t * 1.8 + 1) * 0.12); });
  s.v(-3.7, 0, -2.1, 0, () => paleKashoni(s, 3)); s.v(3.85, 0, 2.3, 0.1, () => paleKashoni(s, 2)); kashon(s, 0.4, 0.3, 0.3, 2.7, 0, 2.5, 0.5);
  s.v(2.35, 0, -2.1, 0, () => { s.kutiya("boya", "#3a4147", 0.9, 0.95, 0.5, 0, 0, 0, { b: 0.02 }); s.v(0, 0.95, 0, { rx: 0.35 }, () => { s.kutiya("boya", "#e9eaea", 0.88, 0.04, 0.46); for (let i = 0; i < 5; i++) s.cil("boya", ["#c9302a", "#3ecf86", "#e0b02e", "#2f6fb0", "#f4f4f4"][i], 0.03, 0.03, 0.03, -0.32 + i * 0.16, 0.04, 0.08); }); });
  s.v(2.35, 0, -1.45, Math.PI, () => chovek(s, { poza: "raboti", cv: A, pan: "#2b3136", kosa: "#e9c53a" }));
  s.v(-0.6, 0, 1.55, Math.PI - 0.2, () => chovek(s, { poza: "raboti", cv: A, pan: "#2b3136", kosa: "#e9c53a" }));
  return { etiketi: [{ t: "Линията", p: [-1.0, 2.3, -0.5] }, { t: "Контрол", p: [2.1, 2.0, 0.35] }, { t: "Поръчки", p: [2.4, 2.25, -3.1] }], fokus: [0.4, 1.1, 0], ygal: [34, 28] };
}

/* Пожароизвестяване: централа, датчици, пожарогасител и протокол на таблет. */
import type { Scena } from "../osnova/dvigatel";
import type { Stroitel } from "../osnova/stroitel";
import { dokument, telefon } from "../osnova/ekrani";
import { staya } from "../detayli/arhitektura";
import { totem, plosak } from "../detayli/tehnika";
import { chovek } from "../detayli/hora";
import { stalba } from "../detayli/stoka";
import { shkaf } from "../detayli/mebeli";

export function pozharogasitel(s: Stroitel, x: number, y: number, z: number) {
  s.v(x, y, z, 0, () => { s.strug("lak", "#c5281f", [[0.001, 0], [0.085, 0.005], [0.085, 0.42], [0.05, 0.5], [0.03, 0.52], [0.001, 0.53]]); s.kutiya("metal", "#2a2d30", 0.05, 0.07, 0.05, 0, 0.52, 0); s.kutiya("boya", "#1d2022", 0.03, 0.02, 0.17, 0, 0.6, 0.05, { rx: -0.2 }); s.kutiya("boya", "#1d2022", 0.03, 0.015, 0.15, 0, 0.56, 0.05); s.traba("mat", "#17191a", [[0.03, 0.55, 0], [0.12, 0.5, 0.02], [0.12, 0.25, 0.04], [0.1, 0.12, 0.05]], 0.012); s.cil("mat", "#f7f5ef", 0.0862, 0.0862, 0.16, 0, 0.18, 0, { otv: true }); });
}
/** Димен датчик, обърнат надолу на y. */
export function datchik(s: Stroitel, x: number, y: number, z: number) { s.cil("boya", "#fbfbf9", 0.09, 0.09, 0.02, x, y - 0.02, z); s.cil("boya", "#f2f2ef", 0.055, 0.075, 0.05, x, y - 0.068, z); s.cil("mat", "#30353a", 0.058, 0.066, 0.012, x, y - 0.045, z); s.cil("svetlo", "#ff4336", 0.009, 0.009, 0.008, x + 0.045, y - 0.072, z, { seg: 8 }); }

export default function protokol(s: Stroitel): Scena {
  const C = "#c5281f";
  staya(s, {
    W: 5.6, D: 4.0, H: 2.8, pod: "plochki", podCv: "#d5d8d7",
    zad: { cv: "#edeeec", perv: "#6d7579", otvori: [{ x: 4.2, w: 0.95, h: 2.1, vid: "vrata", cv: "#c9cdcf" }], fn: () => {
      s.kutiya("lak", C, 0.78, 0.98, 0.17, 1.55, 1.15, 0.085, { b: 0.02 }); s.kutiya("lak", "#14191c", 0.46, 0.2, 0.01, 1.55, 1.82, 0.173); s.kutiya("svetlo", "#7fe0a3", 0.4, 0.14, 0.004, 1.55, 1.85, 0.18);
      for (let i = 0; i < 8; i++) for (let k = 0; k < 2; k++) { s.cil("svetlo", i === 2 && !k ? "#ff5a4a" : "#46d183", 0.014, 0.014, 0.008, 1.29 + i * 0.074, 1.7 - k * 0.08, 0.174, { rx: Math.PI / 2, seg: 10 }); }
      for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) s.kutiya("boya", "#f1efe9", 0.06, 0.045, 0.012, 1.42 + i * 0.085, 1.3 + k * 0.065, 0.175); s.cil("metal", "#d9b14a", 0.022, 0.022, 0.02, 1.27, 1.34, 0.17, { rx: Math.PI / 2 });
      s.traba("boya", C, [[1.55, 2.13, 0.03], [1.55, 2.62, 0.03], [3.4, 2.62, 0.03]], 0.016); s.traba("boya", C, [[3.4, 2.62, 0.03], [3.4, 1.55, 0.03]], 0.016);
      s.kutiya("lak", C, 0.15, 0.15, 0.05, 3.4, 1.4, 0.025); s.kutiya("mat", "#fbf9f3", 0.1, 0.08, 0.006, 3.4, 1.435, 0.053); s.cil("mat", "#23282b", 0.018, 0.018, 0.01, 3.4, 1.47, 0.053, { rx: Math.PI / 2 });
      s.strug("lak", C, [[0.11, 0], [0.1, 0.05], [0.05, 0.09], [0.001, 0.1]], 2.7, 2.25, 0.0, { rx: Math.PI / 2 }); pozharogasitel(s, 2.75, 0.55, 0.12); s.kutiya("boya", C, 0.24, 0.24, 0.008, 2.75, 1.3, 0.004); s.kutiya("boya", "#ffffff", 0.05, 0.14, 0.01, 2.75, 1.34, 0.005);
      s.kutiya("svetlo", "#2fae66", 0.5, 0.2, 0.05, 4.68, 2.3, 0.03); s.kutiya("svetlo", "#ffffff", 0.2, 0.05, 0.052, 4.62, 2.375, 0.032); s.v(4.79, 2.4, 0.058, { rz: Math.PI / 4 }, () => s.kutiya("svetlo", "#ffffff", 0.08, 0.08, 0.004, 0, -0.04, 0));
    } },
    lyava: { cv: "#dde1e0", perv: "#6d7579", otvori: [{ x: 1.0, w: 1.6, y: 0.95, h: 1.3, ram: "#6d7579" }] },
  });
  // носеща шина с датчици над стаята
  s.kutiya("metal", "#c9cdcf", 5.4, 0.05, 0.12, 0, 2.7, -0.4); for (const x of [-1.6, 0.3, 2.1]) datchik(s, x, 2.7, -0.4); for (const x of [-2.6, 2.6]) s.cil("metal", "#9da3a6", 0.02, 0.02, 2.7, x, 0, -0.4);
  s.traba("boya", C, [[-2.6, 2.76, -0.4], [2.6, 2.76, -0.4]], 0.014);
  const v = [0, 1, 2].map(() => s.grupa(0.3, 2.6, -0.4, (q) => q.strug("svetlo", "#ff6a5a", [[0.2, -0.006], [0.225, -0.006], [0.225, 0.006], [0.2, 0.006], [0.2, -0.006]], 0, 0, 0, { seg: 40 }))); s.dvizhi((t) => v.forEach((g, i) => { const q = (t * 0.5 + i / 3) % 1; g.scale.setScalar(0.3 + q * 1.7); g.position.y = -q * 0.35; g.visible = q < 0.9; }));
  // стълбата и техникът
  s.v(0.75, 0, -0.75, 0.15, () => stalba(s, 1.7, "#c5cacd", "metal"));
  s.v(-1.0, 0, 0.55, Math.PI + 0.25, () => { chovek(s, { poza: "nosi", cv: "#2f4a5c", pan: "#262b2f", kosa: "#e7c23a" }); s.v(0, 1.08, 0.36, { ry: Math.PI, rx: -0.7 }, () => plosak(s, dokument({ naslov: "Протокол", akc: C, podpis: true }), 0.24, 0.33, { rx: 0 })); });
  s.v(-0.05, 0, 0.75, Math.PI + 0.9, () => chovek(s, { cv: "#d8d1c4", pan: "#444c53", kosa: "#3a2a20", dalga: true }));
  s.v(-2.4, 0, -1.45, 0, () => shkaf(s, 0.7, 1.0, 0.4, 2, "#d3d7d8"));
  s.kutiya("boya", "#d6532c", 0.5, 0.2, 0.26, -0.35, 0, 1.0, { ry: 0.4, b: 0.03 }); s.kutiya("boya", "#25292c", 0.46, 0.05, 0.27, -0.35, 0.2, 1.0, { ry: 0.4, b: 0.02 }); s.v(-0.35, 0, 1.0, 0.4, () => s.traba("boya", "#25292c", [[-0.12, 0.25, 0], [-0.1, 0.34, 0], [0.1, 0.34, 0], [0.12, 0.25, 0]], 0.014));
  s.v(2.15, 0, 0.9, 0.55, () => totem(s, telefon({ akc: C, naslov: "Протокол", izvestie: ["Подписан", "Копие по имейл"], redove: ["Датчиците са проверени", "Снимките са вътре", "Подпис на екрана"], buton: "Свали PDF" })));
  return { etiketi: [{ t: "Централа", p: [-1.25, 2.3, -1.9] }, { t: "Датчици", p: [2.1, 2.95, -0.4] }, { t: "Протокол", p: [2.15, 1.82, 0.9] }], fokus: [-0.6, 1.4, -0.6] };
}

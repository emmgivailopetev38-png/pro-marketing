/* Рециклиране: контейнери по цвят, камион на кантара и бали суровина. */
import type { Scena } from "../osnova/dvigatel";
import type { Stroitel } from "../osnova/stroitel";
import { sluchai } from "../osnova/teksturi";
import { tablo } from "../osnova/ekrani";
import { postament, stena } from "../detayli/arhitektura";
import { kamion, motokar } from "../detayli/koli";
import { ekranStena } from "../detayli/tehnika";
import { chovek } from "../detayli/hora";

/** Контейнер тип „бобър“ с капак и колела. */
export function konteyner(s: Stroitel, cv: string, x: number, z: number, ry = 0, otvoren = false) {
  s.v(x, 0, z, ry, () => {
    s.v(0, 0.2, 0, { ry: Math.PI / 2 }, () => s.profil("boya", cv, [[-0.42, 0], [-0.55, 1.02], [0.55, 1.02], [0.42, 0]], 1.36, 0, 0, 0, { b: 0.03 }));
    for (let i = 0; i < 6; i++) s.v(-0.56 + i * 0.225, 0.26, 0.475, { rx: 0.127 }, () => s.kutiya("boya", cv, 0.055, 0.86, 0.045));
    s.kutiya("boya", cv, 1.46, 0.07, 1.16, 0, 1.2, 0);
    s.v(0, 1.26, -0.54, { rx: otvoren ? -1.1 : -0.03 }, () => { s.kutiya("boya", cv, 1.42, 0.06, 1.14, 0, 0, 0.57, { b: 0.025 }); s.kutiya("mat", "#23272a", 0.34, 0.035, 0.05, 0, 0.02, 1.13); });
    for (const q of [-0.7, 0.7]) s.cil("metal", "#9aa0a4", 0.035, 0.035, 0.12, q * 1.08, 1.06, 0, { rz: Math.PI / 2 });
    for (const q of [-0.52, 0.52]) for (const p of [-0.32, 0.32]) { s.cil("mat", "#1b1e20", 0.1, 0.1, 0.05, q, 0.075, p, { rz: Math.PI / 2 }); s.kutiya("metal", "#8f969a", 0.09, 0.1, 0.06, q, 0.13, p); }
    s.kutiya("mat", "#f8f7f2", 0.42, 0.3, 0.006, 0, 0.66, 0.565, { rx: 0.127 });
  });
}

/** Пресована бала с ленти. */
export function bala(s: Stroitel, x: number, y: number, z: number, cv: string[], seed: number) {
  const r = sluchai(seed * 77 + 3);
  s.v(x, y, z, (r() - 0.5) * 0.08, () => {
    s.kutiya("mat", cv[0], 1.08, 0.74, 0.74, 0, 0.02, 0, { b: 0.05 });
    for (let i = 0; i < 70; i++) { const st = i % 3; const w = 0.1 + r() * 0.16, h = 0.06 + r() * 0.12, c = cv[1 + Math.floor(r() * (cv.length - 1))]; const zav = { rz: (r() - 0.5) * 0.5, rx: (r() - 0.5) * 0.15, b: 0.004 }; if (st === 0) s.kutiya("mat", c, w, h, 0.02, (r() - 0.5) * 0.9, 0.05 + r() * 0.58, 0.372, zav); else if (st === 1) s.kutiya("mat", c, 0.02, h, w, 0.543, 0.05 + r() * 0.58, (r() - 0.5) * 0.58, zav); else s.kutiya("mat", c, w, 0.02, h, (r() - 0.5) * 0.9, 0.752, (r() - 0.5) * 0.6, { ry: r() * 3, b: 0.004 }); }
    for (const q of [-0.3, 0, 0.3]) s.kutiya("mat", "#2b2f32", 0.025, 0.775, 0.775, q, 0.005, 0);
  });
}

export default function reciklirane(s: Stroitel): Scena {
  const W = 12, D = 8.4, Z = "#2f8f5b";
  postament(s, W, D, "beton", "#c9cbc8");
  s.v(-W / 2, 0, -D / 2 + 0.3, 0, () => { stena(s, W, 2.5, { t: 0.3, cv: "#cfccc4", mat: "beton", perv: false }); for (const x of [3.6, 6.6]) s.kutiya("beton", "#c4c1b9", 0.3, 2.3, 2.6, x, 0, 1.3); });
  const HAR = ["#b98d5c", "#cda474", "#a87c4d", "#dcb98c", "#efe3cd"], PET = ["#a9cfe0", "#d9ecf2", "#7fb6cf", "#4f9d86", "#f4f6f4"], MET = ["#aab0b3", "#cfd4d6", "#8f979b", "#c0443a", "#e3e6e7"];
  [HAR, PET, MET].forEach((c, k) => { const x0 = [-5.2, -1.85, 1.2][k]; for (let r = 0; r < 3; r++) for (let i = 0; i < 2; i++) if (r < 2 || i === 0) bala(s, x0 + i * 1.13 + (r === 2 ? 0.5 : 0), r * 0.77, -3.05, c, k * 10 + r * 2 + i); });
  s.v(4.45, 0, -2.5, -0.35, () => { s.v(0, 2.55, 0, 0, () => ekranStena(s, tablo({ akc: Z, naslov: "Партида", koloni: [{ ime: "Приета", karti: ["Хартия", "Тегло"] }, { ime: "Документ", karti: ["Кантарна бележка"] }, { ime: "Предадена", karti: ["Проследена"] }] }), 2.6)); for (const x of [-1, 1]) { s.kutiya("boya", "#2a2e32", 0.09, 2.6, 0.07, x, 0, -0.03); s.kutiya("boya", "#2a2e32", 0.1, 0.05, 0.8, x, 0, 0); } });
  // кантарът
  s.v(0.7, 0, 0.75, 0, () => {
    s.kutiya("metal", "#8b9296", 9.2, 0.14, 3.1, 0, 0, 0, { b: 0.02 }); s.kutiya("beton", "#d5d3cc", 8.9, 0.02, 2.8, 0, 0.13, 0);
    for (const z of [-1.5, 1.5]) for (let i = 0; i < 20; i++) s.kutiya("boya", i % 2 ? "#e8b92c" : "#24282b", 0.46, 0.05, 0.1, -4.37 + i * 0.46, 0.13, z);
    s.v(-0.6, 0.15, 0, 0, () => kamion(s, Z, { L: 4.6, vid: "samosval", karos: "#3f9f69" }));
    const r = sluchai(4); s.v(-0.6, 0.15, 0, 0, () => { for (let i = 0; i < 90; i++) s.kutiya("mat", HAR[i % 5], 0.3 + r() * 0.35, 0.2 + r() * 0.25, 0.25 + r() * 0.3, (r() - 0.5) * 4.0, 1.85 + r() * 0.45, (r() - 0.5) * 1.8, { ry: r() * 3, rz: (r() - 0.5) * 0.9 }); });
  });
  const cvK = ["#2f6fb0", "#e0b02e", "#2f8f5b", "#7a4f35"];
  cvK.forEach((c, i) => konteyner(s, c, -4.9 + i * 1.75, 3.3, 0.0, i === 1));
  s.v(4.4, 0, 3.15, 0.5, () => { s.kutiya("boya", "#eceeee", 0.5, 1.2, 0.34, 0, 0, 0, { b: 0.03 }); s.kutiya("lak", "#14181b", 0.42, 0.24, 0.02, 0, 0.82, 0.175); s.kutiya("svetlo", "#4be08f", 0.3, 0.08, 0.004, 0, 0.9, 0.187); });
  s.v(3.6, 0, 3.4, 0.9, () => chovek(s, { poza: "raboti", cv: "#e98b1f", pan: "#33424e", kosa: "#e9c53a" }));
  s.v(-5.35, 0, -0.9, Math.PI / 2, () => { motokar(s, "#e9a92c", 0.1); });
  return { etiketi: [{ t: "Кантар", p: [0.6, 3.1, 0.75] }, { t: "Бали", p: [-1.3, 2.3, -3.0] }, { t: "Разделно", p: [-3.1, 1.6, 3.3] }], fokus: [1.5, 1.4, 0.8], ygal: [33, 29] };
}

/* Козметично студио: кушетка, лампа лупа, продукти и записан час. */
import type { Scena } from "../osnova/dvigatel";
import type { Stroitel } from "../osnova/stroitel";
import { telefon, tabela, kartina } from "../osnova/ekrani";
import { staya, zavesi, oblicovka } from "../detayli/arhitektura";
import { kilim, kreslo, masaKragla, raft, lampaViseshta } from "../detayli/mebeli";
import { totem } from "../detayli/tehnika";
import { chovek } from "../detayli/hora";
import { burkan, butilka, chasha, kartinaRamka } from "../detayli/stoka";
import { rastenie } from "../detayli/priroda";
import { sluchai } from "../osnova/teksturi";

export default function salon(s: Stroitel): Scena {
  const A = "#b0647c", M = "#c6a25c", K = ["#e9c4cc", "#f3ece2", "#b0647c", "#d8b27a", "#9db0a2"], r = sluchai(14);
  staya(s, { W: 5.6, D: 4.1, H: 2.75, pod: "parket", podCv: "#d3b28c",
    zad: { cv: "#f0dfdc", perv: "#fbf8f3", fn: () => { oblicovka(s, "mramor", "#f4eee6", 0, 5.6, 0.085, 0.95, 0.018); s.kutiya("metal", M, 5.6, 0.018, 0.024, 2.8, 1.035, 0.01); s.strug("metal", M, [[0.43, 0], [0.46, 0], [0.46, 0.03], [0.43, 0.03], [0.43, 0]], 3.0, 1.75, 0.0, { rx: Math.PI / 2, seg: 48 }); s.v(3.0, 1.75, 0.012, 0, () => { s.cil("lak", "#c3d0d4", 0.43, 0.43, 0.008, 0, 0, 0, { rx: Math.PI / 2, seg: 48 }); }); s.risunka(tabela("BEAUTY", "#f0dfdc", "#a4566d", 512, 128), 1.1, 0.27, 1.5, 2.15, 0.012, {}, false);
      s.v(4.55, 0, 0.17, 0, () => { raft(s, 1.3, 1.85, 0.3, 5, { cv: "#d9b88c" }, (y) => { let x = -0.56; while (x < 0.5) { const c = K[Math.floor(r() * 5)]; if (r() > 0.5) { burkan(s, 0.04 + r() * 0.012, 0.09 + r() * 0.05, c, x + 0.05, y, 0.03, M); x += 0.125; } else { butilka(s, 0.2 + r() * 0.05, c, x + 0.04, y, 0.02, M, 0.028); x += 0.09; } } }); }); } },
    lyava: { cv: "#efe6dd", perv: "#fbf8f3", otvori: [{ x: 1.0, w: 1.7, y: 0.6, h: 1.65 }], fn: () => { zavesi(s, 1.0, 1.7, 2.5, "#e3bfc4"); kartinaRamka(s, kartina(A, M, "#7d8f82"), 0.5, 0.64, 3.45, 1.3, M); } } });
  // кушетката с клиентката
  s.v(-0.55, 0, -0.55, 0, () => { kilim(s, 2.7, 1.7, "#f3ebe0", "#d9b5a8"); s.kutiya("boya", "#fbf9f5", 1.2, 0.42, 0.5, 0.05, 0.03, 0, { b: 0.03 }); s.kutiya("metal", M, 1.22, 0.02, 0.52, 0.05, 0.42, 0); s.kutiya("plat", "#f6efe6", 1.85, 0.14, 0.72, 0, 0.46, 0, { b: 0.05 }); s.kutiya("plat", "#e3bfc4", 1.25, 0.12, 0.66, 0.26, 0.57, 0, { b: 0.055 }); s.kapsula("plat", "#ffffff", 0.07, 0.36, -0.72, 0.45, 0, { rx: Math.PI / 2 }); s.sfera("mat", "#e8bd9c", 0.105, -0.7, 0.72, 0, 1.05, 18); s.sfera("mat", "#fdfaf5", 0.112, -0.735, 0.725, 0, 0.98, 16); s.kapsula("mat", "#e8bd9c", 0.035, 0.42, 0.1, 0.42, 0.36, { rx: 0 }); });
  s.v(-1.75, 0, -0.55, Math.PI / 2, () => chovek(s, { poza: "raboti", cv: "#fbf9f5", pan: "#f0e4dc", kosa: "#5b3420", dalga: true }));
  // лампа лупа
  s.v(-1.35, 0, -1.25, 0, () => { s.cil("boya", "#f4f2ee", 0.17, 0.19, 0.04); s.cil("metal", "#c9ced1", 0.014, 0.014, 1.2); s.traba("metal", "#c9ced1", [[0, 1.2, 0], [0.12, 1.55, 0.1], [0.3, 1.35, 0.5]], 0.013, { ostar: true }); s.v(0.3, 1.33, 0.52, 0, () => { s.strug("boya", "#fbf9f5", [[0.09, 0], [0.13, 0], [0.13, 0.035], [0.09, 0.035], [0.09, 0]], 0, 0, 0); s.strug("svetlo", "#fff7e6", [[0.095, -0.003], [0.125, -0.003]], 0, 0, 0); s.cil("staklo", "#cfe7ec", 0.09, 0.09, 0.012, 0, 0.012, 0); }); });
  s.v(0.95, 0, -1.25, 0, () => { for (let i = 0; i < 3; i++) { s.kutiya("boya", "#fbf9f5", 0.52, 0.025, 0.4, 0, 0.18 + i * 0.32, 0); s.kutiya("metal", M, 0.54, 0.012, 0.42, 0, 0.172 + i * 0.32, 0); } for (const x of [-0.25, 0.25]) for (const z of [-0.18, 0.18]) { s.cil("metal", M, 0.01, 0.01, 0.8, x, 0.06, z); s.sfera("mat", "#2b2e31", 0.03, x, 0.03, z, 1, 10); } for (let i = 0; i < 5; i++) burkan(s, 0.034, 0.08, K[i], -0.19 + i * 0.095, 0.845, 0.05, M); for (let i = 0; i < 5; i++) s.kapsula("plat", ["#ffffff", "#e9c4cc"][i % 2], 0.045, 0.24, -0.18 + (i % 4) * 0.105, 0.4 + (i > 3 ? 0.08 : 0), 0, { rx: Math.PI / 2 }); butilka(s, 0.2, "#e9c4cc", 0.15, 0.525, 0, M); });
  s.v(-1.55, 0, 1.25, 0, () => { s.v(0, 0, 0, Math.PI - 0.6, () => kreslo(s, "#d99aa8", M)); s.v(0.85, 0, 0.1, 0, () => { masaKragla(s, 0.24, 0.5); chasha(s, 0.09, 0.5, 0.05); s.v(-0.07, 0.5, -0.06, 0, () => rastenie(s, 0.2, "sukulent", "#e9c4cc", 2)); }); });
  s.v(0.55, 0, 1.25, Math.PI + 0.5, () => chovek(s, { poza: "telefon", cv: "#d8cdb8", pan: "#6b7d88", kosa: "#c99a55", dalga: true })); s.v(-2.35, 0, -1.6, 0, () => rastenie(s, 1.2, "palma", "#f6efe6", 5)); s.v(-0.6, 0, -0.5, 0, () => lampaViseshta(s, 2.05, 2.75, M, 0.24));
  s.v(2.05, 0, 1.05, 0.5, () => totem(s, telefon({ akc: A, naslov: "Твоят час", izvestie: ["Записан", "Напомняне ден по-рано"], redove: ["Избрана услуга", "Свободен час", "Потвърден"], buton: "Запиши" })));
  return { etiketi: [{ t: "Процедура", p: [-0.5, 1.15, -0.5] }, { t: "Продукти", p: [1.75, 2.0, -1.8] }, { t: "Записан час", p: [2.05, 1.82, 1.05] }], fokus: [-0.5, 0.8, -0.4] };
}

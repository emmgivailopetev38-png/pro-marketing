/* ВиК: баня в разрез с тръбите в стената, теч и заявка до майстора. */
import type { Scena } from "../osnova/dvigatel";
import type { Stroitel } from "../osnova/stroitel";
import { telefon } from "../osnova/ekrani";
import { postament, stena, oblicovka } from "../detayli/arhitektura";
import { dush, mivka, toaletna, trabi } from "../detayli/banya";
import { totem } from "../detayli/tehnika";
import { chovek } from "../detayli/hora";

export default function vik(s: Stroitel): Scena {
  const W = 5.8, D = 4.0, H = 2.7, A = "#1f74a8", TOP = "#c5452f", ST = "#2f7fbd", K = "#8d959a";
  postament(s, W, D, "plochki", "#cdd6d8");
  s.v(-W / 2, 0, -D / 2, 0, () => {
    // отворената част на стената показва тръбите
    stena(s, 3.5, H, { cv: "#eef1f0", perv: false }); oblicovka(s, "plochki", "#a9c6cd", 0, 3.5, 0, 1.55, 0.018); s.kutiya("boya", "#f7f8f7", 3.5, 0.03, 0.03, 1.75, 1.55, 0.012);
    s.v(3.5, 0, 0, 0, () => { stena(s, 2.3, H, { cv: "#c9bfae", perv: false }); s.v(0, 0, -0.0, 0, () => { oblicovka(s, "tukla", "#bd7053", 0, 2.3, 0, 2.35, 0.012); s.kutiya("gips", "#eef1f0", 2.3, 0.35, 0.09, 1.15, 2.35, 0.045); s.kutiya("gips", "#eef1f0", 0.09, 2.35, 0.09, 0.045, 0, 0.045); });
      trabi(s, [[0.55, 2.35, 0.07], [0.55, 0.62, 0.07], [1.75, 0.62, 0.07], [1.75, 1.05, 0.07]], TOP, 0.026); trabi(s, [[0.75, 2.35, 0.07], [0.75, 0.46, 0.07], [1.95, 0.46, 0.07], [1.95, 1.05, 0.07]], ST, 0.026); trabi(s, [[0.3, 2.35, 0.09], [0.3, 0.2, 0.09], [2.2, 0.14, 0.09]], K, 0.055);
      for (const [x, y] of [[0.55, 1.8], [0.75, 1.55]]) { s.cil("metal", "#c8a25a", 0.04, 0.04, 0.09, x, y, 0.07); s.kutiya("boya", x < 0.6 ? TOP : ST, 0.15, 0.022, 0.03, x, y + 0.04, 0.12, { b: 0.006 }); } s.cil("boya", "#f4f5f4", 0.075, 0.075, 0.05, 1.25, 0.595, 0.12, { rx: Math.PI / 2 }); s.cil("svetlo", "#dff2f7", 0.06, 0.06, 0.006, 1.25, 0.617, 0.148, { rx: Math.PI / 2 }); for (const [x, y] of [[0.65, 1.2], [1.2, 0.54], [1.85, 0.8]]) s.kutiya("metal", "#b9bfc2", 0.32, 0.03, 0.02, x, y, 0.105); });
    s.v(0.95, 0, 0.02, 0, () => mivka(s, 0.95, "#c39a68")); s.v(2.35, 0, 0.02, 0, () => toaletna(s)); s.kutiya("boya", "#fbfbf9", 0.16, 0.14, 0.12, 2.85, 0.75, 0.08); s.cil("mat", "#fdfdfb", 0.055, 0.055, 0.11, 2.85, 0.62, 0.1, { rz: Math.PI / 2 });
  });
  s.v(-W / 2, 0, D / 2, Math.PI / 2, () => { stena(s, D, H, { cv: "#dfe8e9", perv: false, otvori: [{ x: 0.5, w: 1.0, y: 1.35, h: 0.95 }] }); oblicovka(s, "plochki", "#a9c6cd", 1.6, 2.4, 0, H - 0.05, 0.018); s.v(2.25, 0, 0.02, 0, () => dush(s, 1.0)); });
  // бойлер и течът под него
  s.v(2.1, 0, -D / 2 + 0.36, 0, () => { s.strug("boya", "#f6f7f6", [[0.001, 1.2], [0.22, 1.22], [0.26, 1.3], [0.26, 2.05], [0.22, 2.13], [0.001, 2.15]]); s.cil("boya", A, 0.262, 0.262, 0.05, 0, 1.36, 0, { otv: true }); s.cil("lak", "#24333a", 0.055, 0.055, 0.02, 0, 1.52, 0.255, { rx: Math.PI / 2 }); for (const [x, c] of [[-0.1, TOP], [0.1, ST]] as const) s.cil("boya", c, 0.02, 0.02, 0.3, x, 0.95, -0.15); });
  for (let i = 0; i < 3; i++) { const g = s.grupa(1.2, 0.6, -D / 2 + 0.14, (q) => q.strug("lak", "#4fb0dc", [[0.001, 0], [0.026, 0.018], [0.02, 0.045], [0.001, 0.085]])); s.dvizhi((t) => { const q = (t * 0.7 + i / 3) % 1; g.position.y = -q * q * 0.56; g.scale.setScalar(q < 0.12 ? q * 8 : 1); }); } s.strug("lak", "#5fb4d8", [[0.001, 0.008], [0.3, 0.006], [0.38, 0.0], [0.001, 0.0]], 1.2, 0.002, -D / 2 + 0.38, { sz: 0.75, seg: 32 });
  s.kutiya("boya", "#c5452f", 0.46, 0.2, 0.24, 1.1, 0, -0.55, { ry: 0.3, b: 0.03 }); s.v(1.1, 0.2, -0.55, 0.3, () => s.traba("boya", "#24282b", [[-0.12, 0, 0], [-0.1, 0.1, 0], [0.1, 0.1, 0], [0.12, 0, 0]], 0.014)); s.v(1.75, 0.005, -0.8, 0.9, () => { s.kutiya("boya", "#c5452f", 0.03, 0.02, 0.22); s.kutiya("metal", "#c3c8ca", 0.03, 0.022, 0.14, 0, 0, -0.17); s.kutiya("metal", "#c3c8ca", 0.08, 0.024, 0.06, 0.02, 0, -0.24); });
  s.v(0.55, 0, -1.25, Math.PI - 1.0, () => chovek(s, { poza: "raboti", cv: A, pan: "#33424e", kosa: "#c5452f" })); s.v(-0.45, 0, 0.75, Math.PI - 0.9, () => chovek(s, { poza: "telefon", cv: "#c9b48f", pan: "#5d6a72", kosa: "#6b4126", dalga: true }));
  s.kutiya("plat", "#e9e4d8", 0.8, 0.025, 0.5, -1.95, 0, -0.95, { b: 0.01 });
  s.v(-1.45, 0, 1.25, 0.4, () => totem(s, telefon({ akc: A, naslov: "Нова заявка", izvestie: ["Записана", "С адрес и снимка"], redove: ["Течащ кран", "Удобен час", "Майсторът е известен"], buton: "Приеми" })));
  return { etiketi: [{ t: "Теч", p: [1.2, 0.85, -1.8] }, { t: "Тръбите", p: [1.2, 2.3, -1.95] }, { t: "Заявката", p: [-1.45, 1.82, 1.25] }], fokus: [0.9, 0.9, -0.8], ygal: [24, 26] };
}

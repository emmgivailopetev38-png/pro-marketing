/* Печатница за опаковки: офсетова машина с четири секции, листове и кутии. */
import type { Scena } from "../osnova/dvigatel";
import type { Stroitel } from "../osnova/stroitel";
import { tablo, telefon, tabela } from "../osnova/ekrani";
import { postament, stena } from "../detayli/arhitektura";
import { ekranStena, totem } from "../detayli/tehnika";
import { masa } from "../detayli/mebeli";
import { chovek } from "../detayli/hora";
import { pale, paleKashoni } from "../detayli/stoka";
import { sluchai } from "../osnova/teksturi";

/** Готова кутия с печат и лента. */
export function kutiyaPechat(s: Stroitel, x: number, y: number, z: number, w: number, h: number, d: number, a: string, b: string, ry = 0) { s.v(x, y, z, ry, () => { s.kutiya("mat", a, w, h, d, 0, 0, 0, { b: 0.005 }); s.kutiya("mat", b, w + 0.002, h * 0.28, d + 0.002, 0, h * 0.12, 0, { b: 0.004 }); s.kutiya("mat", "#fbfaf6", w * 0.5, h * 0.28, 0.003, 0, h * 0.52, d / 2 + 0.001); s.cil("mat", b, w * 0.09, w * 0.09, 0.004, 0, h * 0.63, d / 2 + 0.002, { rx: Math.PI / 2, seg: 20 }); }); }

export default function pechat(s: Stroitel): Scena {
  const W = 9.8, D = 6.4, A = "#1f7a7a", C = ["#1f9fd0", "#c9347c", "#f0c32a", "#24282b"], r = sluchai(9);
  postament(s, W, D, "beton", "#d2d3cf");
  s.v(-W / 2, 0, -D / 2, 0, () => { stena(s, W, 3.4, { t: 0.2, cv: "#eceeec", perv: "#4a5459", otvori: [0, 1].map((i) => ({ x: 0.7 + i * 2.6, w: 2.1, y: 2.05, h: 0.95, ram: "#4a5459" })) }); s.kutiya("boya", A, W, 0.09, 0.02, W / 2, 1.85, 0.01); s.v(7.5, 1.95, 0, 0, () => ekranStena(s, tablo({ akc: A, naslov: "Тиражи", koloni: [{ ime: "Запитване", karti: ["Размери", "Картон"] }, { ime: "Печат", karti: ["Кутии"] }, { ime: "Готови", karti: ["За клиента"] }] }), 2.6)); });
  s.v(-0.9, 0, -1.2, 0, () => {
    s.kutiya("beton", "#b9bcb8", 6.6, 0.06, 1.7);
    for (let i = 0; i < 4; i++) s.v(-1.35 + i * 1.08, 0.06, 0, 0, () => { s.kutiya("boya", "#e9ebea", 0.94, 1.55, 1.45, 0, 0, 0, { b: 0.05 }); s.kutiya("boya", "#4a5459", 0.96, 0.2, 1.47, 0, 0, 0, { b: 0.02 }); s.kutiya("boya", C[i], 0.7, 0.34, 0.02, 0, 1.08, 0.73, { b: 0.006 }); s.kutiya("lak", "#2a3a42", 0.7, 0.5, 0.02, 0, 0.45, 0.73, { b: 0.006 }); s.kutiya("metal", "#c9ced1", 0.2, 0.025, 0.04, 0, 0.88, 0.75); for (const z of [-0.36, 0, 0.36]) s.cil("metal", "#c3c8ca", 0.07, 0.07, 0.02, 0.473, 0.75 + z * 0.4, z, { rz: Math.PI / 2 }); s.strug("boya", "#4a5459", [[0.001, 0], [0.26, 0], [0.3, 0.12], [0.001, 0.12]], 0, 1.55, 0); s.cil("lak", C[i], 0.24, 0.24, 0.01, 0, 1.67, 0); });
    s.kutiya("metal", "#c9ced1", 4.4, 0.04, 1.6, 0.27, 0.28, 0); s.v(-2.6, 0.06, 0, 0, () => { pale(s, 1.0, 1.1); s.kutiya("mat", "#fbfaf6", 0.86, 0.62, 1.02, 0, 0.122, 0, { b: 0.002 }); for (const z of [-0.6, 0.6]) s.kutiya("boya", "#4a5459", 0.9, 1.3, 0.07, 0, 0, z); s.kutiya("boya", "#4a5459", 0.2, 0.1, 1.2, 0.3, 1.25, 0); });
    s.v(2.75, 0.06, 0, 0, () => { pale(s, 1.0, 1.1); s.kutiya("mat", "#f4efe6", 0.86, 0.42, 1.02, 0, 0.122, 0, { b: 0.002 }); s.v(0, 0.545, 0, { rx: -Math.PI / 2 }, () => { s.kutiya("mat", "#fbfaf6", 0.84, 1.0, 0.004, 0, -0.5, 0); for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) s.kutiya("mat", [A, "#e08a3c", "#c9347c"][(i + k) % 3], 0.22, 0.26, 0.004, -0.27 + i * 0.27, -0.45 + k * 0.32, 0.004); }); for (const z of [-0.6, 0.6]) { s.kutiya("boya", "#e9ebea", 0.95, 1.1, 0.07, 0, 0, z); s.kutiya("lak", "#2a3a42", 0.6, 0.5, 0.075, 0, 0.45, z); } s.kutiya("boya", "#e9ebea", 0.3, 0.2, 1.24, 0.3, 1.05, 0, { b: 0.03 }); });
    const l = [0, 1, 2].map(() => s.grupa(0, 0.75, 0, (q) => { q.kutiya("mat", "#fbfaf6", 0.55, 0.005, 0.95); for (let k = 0; k < 3; k++) q.kutiya("mat", [A, "#e08a3c", "#c9347c"][k], 0.36, 0.004, 0.22, 0, 0.004, -0.3 + k * 0.3); })); s.dvizhi((t) => l.forEach((g, i) => { const q = (t * 0.32 + i / 3) % 1; g.position.x = 1.9 + q * 0.95; g.position.y = 0.42 - q * 0.5 + Math.sin(q * Math.PI) * 0.18; g.rotation.z = -0.25 + q * 0.25; }));
  });
  s.v(-0.7, 0, 0.35, Math.PI, () => chovek(s, { poza: "raboti", cv: A, pan: "#33424e", kosa: "#2a1d15" }));
  // пулт с пробния лист
  s.v(1.4, 0, 1.0, 0, () => { masa(s, 2.0, 0.95, 0.85, "#c9a06d", "#4a5459"); const q: [number, number, number, number, string, string][] = [[-0.7, 0.34, 0.26, 0.2, "#e9e2d0", A], [-0.35, 0.22, 0.34, 0.18, "#f2c14b", "#c9347c"], [0.0, 0.3, 0.18, 0.18, "#24333a", "#e08a3c"]]; q.forEach(([x, w, h, d, a, b], i) => kutiyaPechat(s, x, 0.85, -0.12 + (i % 2) * 0.1, w, h, d, a, b, 0.2 - i * 0.15)); s.kutiya("mat", "#d9b98c", 0.62, 0.006, 0.5, 0.58, 0.855, 0.05, { ry: 0.1 }); s.kutiya("mat", "#c49a66", 0.2, 0.007, 0.68, 0.58, 0.856, 0.05, { ry: 0.1 }); });
  s.v(1.4, 0, 1.95, Math.PI - 0.1, () => chovek(s, { poza: "raboti", cv: "#c9b48f", pan: "#39434b", kosa: "#6b4126", dalga: true }));
  s.v(-3.4, 0, 1.7, 0.1, () => { pale(s); for (let i = 0; i < 3; i++) for (let a = 0; a < 4; a++) for (let b = 0; b < 2; b++) if (i < 2 || r() > 0.3) kutiyaPechat(s, -0.44 + a * 0.29, 0.122 + i * 0.31, -0.18 + b * 0.36, 0.27, 0.3, 0.33, ["#e9e2d0", "#24333a"][(a + i) % 2], [A, "#e08a3c"][(a + i) % 2]); }); s.v(-1.8, 0, 2.2, 0, () => paleKashoni(s, 2)); for (let i = 0; i < 4; i++) s.cil("mat", ["#fbfaf6", "#d9b98c"][i % 2], 0.32, 0.32, 0.95, 4.2, 0, -1.9 + i * 0.68);
  s.risunka(tabela("ОПАКОВКИ", "#eceeec", A, 512, 96), 1.3, 0.24, 0.9, 2.55, -D / 2 + 0.012, {}, false);
  s.v(3.6, 0, 1.75, 0.5, () => totem(s, telefon({ akc: A, naslov: "Тиражът Ви", izvestie: ["В печат", "Клиентът вижда етапа"], redove: ["Размерите са вътре", "Пробата е одобрена", "Готово за доставка"], buton: "Проследи" })));
  return { etiketi: [{ t: "Печат", p: [-0.6, 2.05, -1.2] }, { t: "Готови кутии", p: [-3.4, 1.35, 1.7] }, { t: "Докъде е тиражът", p: [3.6, 1.82, 1.75] }], fokus: [0.8, 0.9, 0.2], ygal: [30, 27] };
}

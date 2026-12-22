/* Застраховане: дом и кола под чадър, папка с полица и напомняне за датата. */
import type { Scena } from "../osnova/dvigatel";
import type { Stroitel } from "../osnova/stroitel";
import { dokument, telefon } from "../osnova/ekrani";
import { postament } from "../detayli/arhitektura";
import { kashta } from "../detayli/sgradi";
import { totem } from "../detayli/tehnika";
import { lekaKola } from "../detayli/koli";
import { chovek } from "../detayli/hora";
import { darvo, hrast } from "../detayli/priroda";
import { znak } from "./patronazh";

export default function zastrahovka(s: Stroitel): Scena {
  const W = 12, D = 9.4, A = "#2a5d9c";
  postament(s, W, D, "treva", "#8fb06b"); s.kutiya("beton", "#d9d5cb", 3.4, 0.05, 5.4, 3.0, 0, 1.6); s.kutiya("asfalt", "#8d9296", W, 0.045, 1.3, 0, 0, D / 2 - 0.65);
  s.v(-1.6, 0.02, -0.7, 0, () => { kashta(s, { W: 5.4, D: 4.2 }); for (let i = 0; i < 6; i++) s.kutiya("beton", "#d9d4c8", 1.0, 0.045, 0.46, 0, 0, 1.0 + i * 0.6); for (let i = 0; i < 5; i++) for (const q of [-1, 1]) s.v(q * (0.95 + i * 0.44), 0, 0.42, 0, () => hrast(s, 0.24, ["#5f8757", "#b86f7e", "#7da35c"][i % 3], i * 3 + (q > 0 ? 1 : 2))); });
  s.v(3.0, 0.05, 1.5, Math.PI / 2, () => lekaKola(s, "#b5443a"));
  // големият чадър над двора
  s.v(0.55, 0, 0.55, { rz: -0.05 }, () => { const n = 10; s.cil("metal", "#a9b0b4", 0.06, 0.06, 7.5); s.traba("darvo", "#7a4d30", [[0, 0.55, 0], [0, 0.12, 0], [0.16, -0.0, 0], [0.32, 0.12, 0], [0.32, 0.32, 0]], 0.085);
    s.strug("plat", A, [[5.0, 6.15], [4.4, 6.62], [3.3, 7.08], [1.8, 7.36], [0.001, 7.45]], 0, 0, 0, { seg: n }); s.strug("plat", "#e9eef4", [[4.94, 6.12], [4.36, 6.58], [3.28, 7.04], [1.79, 7.32], [0.001, 7.41]], 0, 0, 0, { seg: n });
    for (let i = 0; i < n; i++) s.v(0, 0, 0, (i * Math.PI * 2) / n, () => { s.traba("metal", "#c9ced1", [[0, 7.38, 0], [0, 7.3, 1.8], [0, 7.02, 3.3], [0, 6.56, 4.4], [0, 6.1, 5.0]], 0.022, { ostar: true }); s.sfera("metal", "#c9ced1", 0.06, 0, 6.1, 5.02, 1, 8); }); s.cil("metal", "#c9ced1", 0.03, 0.05, 0.4, 0, 7.42, 0); });
  s.v(-4.9, 0.02, -2.9, 0, () => darvo(s, 3.4, undefined, 4)); s.v(5.0, 0.02, -3.0, 0, () => darvo(s, 3.8, undefined, 8));
  s.v(-0.6, 0.06, 2.4, 0.4, () => chovek(s, { cv: "#5b7a8c", pan: "#30373d" })); s.v(-1.35, 0.06, 2.45, 0.2, () => chovek(s, { cv: "#c9a27a", pan: "#4b535a", dalga: true, kosa: "#6b4126" })); s.v(-0.95, 0.06, 2.8, 0.3, () => chovek(s, { cv: "#d1a25e", pan: "#3a5a72", h: 1.15 }));
  // полицата на стойка
  s.v(-4.1, 0, 2.5, 0.35, () => { s.kutiya("beton", "#cbc6bb", 1.5, 0.12, 0.7); s.v(0, 0.12, 0, { rx: -0.08 }, () => { s.kutiya("boya", A, 1.42, 1.95, 0.05, 0, 0, 0, { b: 0.02 }); s.risunka(dokument({ naslov: "Полица", akc: A, podpis: true }), 1.28, 1.81, 0, 0.975, 0.027); }); });
  s.v(4.9, 0, 3.0, 0.5, () => s.v(0, 0, 0, { s: 1.25 }, () => totem(s, telefon({ akc: A, naslov: "Напомняне", izvestie: ["Изтича скоро", "Клиентът е известен"], redove: ["Гражданска", "Каско", "Готов за обаждане"], buton: "Поднови" }))));
  znak(s, 3.0, 2.15, 1.5, "#3fae6a", 0.4, 1.5);
  return { etiketi: [{ t: "Полицата", p: [-4.1, 2.35, 2.5] }, { t: "Дом и кола", p: [0.6, 7.9, 0.5] }, { t: "Напомняне", p: [4.9, 2.4, 3.0] }], fokus: [1.6, 1.4, 1.6], ygal: [33, 17] };
}

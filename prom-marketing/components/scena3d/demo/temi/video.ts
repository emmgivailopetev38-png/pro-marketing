/* Палети и стока: снимка с телефон на склада става видео реклама на екрана. */
import type { Scena } from "../osnova/dvigatel";
import type { Stroitel } from "../osnova/stroitel";
import { publikacia, tablo } from "../osnova/ekrani";
import { postament, stena } from "../detayli/arhitektura";
import { ekranStena, plosak } from "../detayli/tehnika";
import { palStelazh } from "../detayli/targovia";
import { paleKashoni, pale } from "../detayli/stoka";
import { motokar } from "../detayli/koli";
import { chovek } from "../detayli/hora";

export default function video(s: Stroitel): Scena {
  const A = "#d2452d";
  postament(s, 9.4, 6.8, "beton", "#cdcdc8");
  s.v(-4.7, 0, -3.4, 0, () => { stena(s, 9.4, 4.0, { t: 0.2, cv: "#e6e4de", perv: "#4a5056" }); s.kutiya("boya", A, 9.4, 0.12, 0.02, 4.7, 3.6, 0.01); });
  s.v(-1.95, 0, -2.75, 0, () => palStelazh(s, 3, 2));
  s.v(2.7, 2.75, -3.3, 0, () => ekranStena(s, tablo({ akc: A, tamno: true, naslov: "Видеата за седмицата", koloni: [{ ime: "Снимано", karti: ["Палет днес", "Разопаковане"] }, { ime: "С глас", karti: ["Палет днес"] }, { ime: "Пуснато", karti: ["Готова реклама"] }] }), 3.0));
  // героят: палетът пред камерата
  s.v(-0.6, 0, 0.55, 0.12, () => { s.kutiya("boya", "#e2ab2b", 1.9, 0.008, 0.07, 0, 0, 0.75); s.kutiya("boya", "#e2ab2b", 1.9, 0.008, 0.07, 0, 0, -0.75); for (const x of [-0.95, 0.95]) s.kutiya("boya", "#e2ab2b", 0.07, 0.008, 1.57, x, 0, 0); paleKashoni(s, 4); });
  s.v(1.25, 0, 2.0, -2.35, () => { chovek(s, { poza: "telefon", cv: "#30475a", pan: "#2a2f33", kosa: "#2a1d15" }); });
  // телефонът, голям, с готовото видео
  s.v(3.2, 0, 0.9, 0.35, () => { s.kutiya("boya", "#2a2e32", 0.9, 0.05, 0.6); s.kutiya("boya", "#2a2e32", 0.1, 0.5, 0.06, 0, 0.05, -0.03); s.v(0, 0.45, 0.02, 0, () => plosak(s, publikacia({ akc: A, ime: "Видео реклама", red: "Готова за пускане", igray: true }), 1.42, 1.8, { rx: 0 })); });
  s.v(-3.6, 0, 1.0, -0.6, () => motokar(s, "#e9a92c", 0.12)); s.v(-3.7, 0, 2.7, 0, () => { for (let i = 0; i < 4; i++) s.v(0, i * 0.125, 0, i * 0.02, () => pale(s)); }); s.v(4.0, 0, -1.3, 0, () => paleKashoni(s, 2, "#d5ab78"));
  // лъчът на снимането
  const k = s.grupa(-0.6, 0, 0.55, (q) => { for (const [a, b] of [[-0.85, 0.62], [0.85, 0.62]]) for (const y of [0.05, 1.55]) { q.kutiya("svetlo", "#ff5a43", 0.26, 0.025, 0.025, a - Math.sign(a) * 0.12, y, b + 0.15); q.kutiya("svetlo", "#ff5a43", 0.025, 0.26, 0.025, a, y === 0.05 ? y : y - 0.24, b + 0.15); } }, 0.12); s.dvizhi((t) => { const m = 1 + Math.sin(t * 2.4) * 0.025; k.scale.set(m, m, 1); });
  return { etiketi: [{ t: "Снимате стоката", p: [-0.6, 1.75, 0.6] }, { t: "Готово видео", p: [3.2, 2.45, 0.95] }, { t: "Склад", p: [-2.6, 3.15, -2.7] }], fokus: [0.9, 1.0, 0.9], ygal: [30, 25] };
}

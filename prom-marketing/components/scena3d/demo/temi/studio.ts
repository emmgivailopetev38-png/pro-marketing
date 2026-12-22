/* Студио за съдържание: камера, софтбоксове, фон и екран с публикациите. */
import type { Scena } from "../osnova/dvigatel";
import type { Stroitel } from "../osnova/stroitel";
import { grafika, publikacia, tablo } from "../osnova/ekrani";
import { staya } from "../detayli/arhitektura";
import { buro, kreslo, kilim, stolOfis } from "../detayli/mebeli";
import { ekranStena, kinokamera, monitor, klaviatura, softboks } from "../detayli/tehnika";
import { chovek } from "../detayli/hora";
import { chasha, knigi } from "../detayli/stoka";
import { rastenie } from "../detayli/priroda";

export default function studio(s: Stroitel): Scena {
  const A = "#c2447a", P: [string, string][] = [["Рийлс", "Готов"], ["Пост", "Насрочен"], ["Реклама", "Пусната"]];
  staya(s, {
    W: 6.0, D: 4.4, H: 2.9, pod: "beton", podCv: "#c4bfb8",
    zad: { cv: "#3b3440", perv: "#26222b", fn: () => { s.v(4.45, 1.85, 0, 0, () => ekranStena(s, grafika({ akc: A, tamno: true, naslov: "Резултатът от поста", redove: ["Запитвания", "Гледания", "Записи"] }), 2.2)); s.kutiya("svetlo", "#ff9cc4", 2.2, 0.03, 0.02, 4.45, 2.55, 0.03); } },
    lyava: { cv: "#d9d0cc", perv: "#26222b", fn: () => P.forEach(([i, r], k) => { s.kutiya("lak", "#1b1e21", 0.8, 1.0, 0.03, 1.0 + k * 0.98, 1.15, 0.015, { b: 0.015 }); s.risunka(publikacia({ akc: [A, "#3b6ea8", "#cf7a2c"][k], ime: i, red: r, igray: k === 0 }), 0.74, 0.925, 1.0 + k * 0.98, 1.65, 0.032); }) },
  });
  // извитият фон
  s.v(-0.9, 0, -2.0, { ry: Math.PI / 2 }, () => s.profil("mat", "#eac7cd", [[0, 2.45], [-0.03, 2.45], [-0.03, 0.55], [-0.12, 0.25], [-0.32, 0.08], [-0.62, 0.025], [-2.0, 0.025], [-2.0, 0.0], [-0.55, 0.0], [-0.2, 0.06], [-0.05, 0.25], [0, 0.55]], 2.5, 0, 0, 0, { b: 0 }));
  s.cil("metal", "#b9bec2", 0.035, 0.035, 2.8, -0.9, 1.05, -2.0, { rz: Math.PI / 2 }); for (const x of [-2.25, 0.45]) { s.cil("boya", "#2a2d31", 0.02, 0.02, 2.5, x, 0, -2.0); for (let i = 0; i < 3; i++) s.v(x, 0.02, -2.0, (i * Math.PI * 2) / 3, () => s.kutiya("boya", "#2a2d31", 0.03, 0.02, 0.3, 0, 0, 0.15)); }
  s.v(-0.9, 0.025, -1.0, 0, () => { kreslo(s, "#c2447a"); s.v(0, 0.0, 0.1, 0, () => chovek(s, { poza: "sednal", cv: "#f0e6da", pan: "#3b4f63", kosa: "#5b3420", dalga: true })); });
  s.v(-1.95, 0, -0.75, 0, () => rastenie(s, 1.1, "palma", "#f1ede4", 5));
  s.v(-2.35, 0, 0.35, 2.2, () => softboks(s, 1.9)); s.v(0.85, 0, 0.05, -2.4, () => softboks(s, 1.9));
  s.v(-0.65, 0, 1.05, Math.PI + 0.1, () => kinokamera(s, 1.35)); s.v(-0.5, 0, 1.75, Math.PI + 0.1, () => chovek(s, { poza: "raboti", cv: "#2f353b", pan: "#4b5a66", kosa: "#241912" }));
  s.v(2.1, 0, -0.55, 0, () => { kilim(s, 2.0, 1.7, "#d6cfc8", "#8e7f86"); buro(s, 1.6, 0.75, { plot: "#caa27a", ram: "#2a2d31", kont: 1 }); s.v(-0.3, 0.742, -0.15, 0, () => monitor(s, tablo({ akc: A, naslov: "Календар", koloni: [{ ime: "Пн", karti: ["Рийлс"] }, { ime: "Ср", karti: ["Пост"] }, { ime: "Пт", karti: ["Видео"] }] }), 0.7)); s.v(-0.3, 0.742, 0.16, 0, () => klaviatura(s)); chasha(s, 0.25, 0.742, 0.12, A); knigi(s, 0.2, 0.42, 0.742, -0.12); s.v(-0.2, 0, 0.78, Math.PI + 0.2, () => stolOfis(s, "#8e5a72")); });
  const r = s.grupa(-0.66, 1.72, 1.02, (q) => q.sfera("svetlo", "#ff3b30", 0.035, 0, 0, 0)); s.dvizhi((t) => { r.visible = t % 1.2 < 0.75; });
  return { etiketi: [{ t: "Снимаме", p: [-0.65, 1.85, 1.05] }, { t: "Готови постове", p: [-2.9, 2.35, 0.2] }, { t: "Резултатът", p: [1.45, 2.65, -2.1] }], fokus: [-0.8, 1.1, -0.2] };
}

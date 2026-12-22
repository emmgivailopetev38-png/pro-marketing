/* Подреден офис: почистване, растения и публикация от свършената работа. */
import type { Scena } from "../osnova/dvigatel";
import type { Stroitel } from "../osnova/stroitel";
import { publikacia, grafika, kartina } from "../osnova/ekrani";
import { staya, zavesi } from "../detayli/arhitektura";
import { buro, stolOfis, raft, kilim, divan } from "../detayli/mebeli";
import { ekranStena, monitor, klaviatura, plosak } from "../detayli/tehnika";
import { chovek } from "../detayli/hora";
import { papki, knigi, kartinaRamka } from "../detayli/stoka";
import { rastenie } from "../detayli/priroda";

/** Количка на почистването: кофи, спрейове, моп. */
export function kolichkaChist(s: Stroitel) {
  s.kutiya("boya", "#8d979c", 0.5, 0.04, 0.95, 0, 0.14, 0); s.kutiya("boya", "#8d979c", 0.5, 0.04, 0.6, 0, 0.75, -0.15);
  for (const x of [-0.22, 0.22]) { for (const z of [-0.42, 0.12]) s.cil("metal", "#c3c8cb", 0.014, 0.014, 0.8, x, 0.16, z); s.traba("metal", "#c3c8cb", [[x, 0.78, -0.42], [x, 1.02, -0.5]], 0.014); for (const z of [-0.4, 0.4]) s.cil("mat", "#1d2022", 0.06, 0.06, 0.035, x, 0.04, z, { rz: Math.PI / 2 }); } s.cil("metal", "#c3c8cb", 0.014, 0.014, 0.44, 0, 0.8, -0.5, { rz: Math.PI / 2 });
  s.strug("boya", "#d9a62c", [[0.13, 0], [0.17, 0.3], [0.16, 0.3], [0.12, 0.02], [0.001, 0.02]], 0, 0.18, 0.28); s.strug("boya", "#2f6fa8", [[0.12, 0], [0.15, 0.26], [0.14, 0.26], [0.11, 0.02], [0.001, 0.02]], 0, 0.18, -0.12);
  ["#3a8f6a", "#d46a35", "#4d7fb8", "#e6e2d8"].forEach((c, i) => { const x = -0.14 + (i % 2) * 0.28, z = -0.32 + Math.floor(i / 2) * 0.3; s.kutiya("boya", c, 0.08, 0.17, 0.06, x, 0.79, z, { b: 0.015 }); s.kutiya("boya", "#f5f4f0", 0.03, 0.05, 0.09, x, 0.96, z + 0.015); });
  s.cil("darvo", "#c79d68", 0.012, 0.012, 1.5, 0.14, 0.2, 0.3, { rx: -0.12 }); for (let i = 0; i < 4; i++) s.kutiya("plat", ["#e8efe9", "#9ec3b4"][i % 2], 0.24, 0.02, 0.18, 0.0, 0.79 + i * 0.02, 0.05);
}

export default function ofis(s: Stroitel): Scena {
  const A = "#2c7a6b";
  staya(s, {
    W: 6.0, D: 4.4, H: 2.75, pod: "parket", podCv: "#cda679",
    zad: { cv: "#e9efe9", fn: () => { s.v(1.0, 0, 0.18, 0, () => raft(s, 1.3, 2.1, 0.33, 5, { cv: "#e9e4d9", mat: "boya" }, (y, i) => { if (i % 2) papki(s, 9, [A, "#d9d4c8", "#7a8a84"], -0.58, y, 0); else { knigi(s, 0.5, -0.58, y, 0); s.v(0.35, y, 0, 0, () => rastenie(s, 0.22, "sukulent", "#efe9de", i)); } })); s.v(4.1, 1.75, 0, 0, () => ekranStena(s, grafika({ akc: A, naslov: "Публикации с резултат", redove: ["Прегледи", "Коментари", "Запитвания"] }), 2.3)); } },
    lyava: { cv: "#d7e2dc", otvori: [{ x: 0.7, w: 2.4, y: 0.6, h: 1.75 }], fn: () => { zavesi(s, 0.7, 2.4, 2.55, "#f3f0e8"); kartinaRamka(s, kartina(A, "#d9a62c", "#38524c"), 0.5, 0.62, 3.75, 1.3); } },
  });
  for (const [x, z] of [[-0.35, -0.55], [1.75, -0.55]]) s.v(x, 0, z, 0, () => { buro(s, 1.5, 0.72, { plot: "#e6cfa9", ram: "#f1f0ec", kont: 1 }); s.v(-0.2, 0.742, -0.12, 0, () => monitor(s, publikacia({ akc: A, ime: "Нова публикация", red: "Готова" }), 0.55)); s.v(-0.2, 0.742, 0.15, 0, () => klaviatura(s)); s.v(0.5, 0.742, -0.1, 0, () => rastenie(s, 0.24, "sukulent", "#cfd8d2")); s.v(-0.15, 0, 0.72, Math.PI + (x > 0 ? 0.3 : -0.1), () => stolOfis(s, "#4a7568")); });
  s.v(-2.05, 0, 0.35, 0, () => { kilim(s, 1.7, 2.2, "#dfe6df", "#9db5aa"); s.v(-0.35, 0, 0, Math.PI / 2, () => divan(s, 1.7, "#7f9c92", "#e0b04c")); });
  s.v(0.65, 0, 1.35, 0.7, () => kolichkaChist(s)); s.v(-0.35, 0, 1.45, Math.PI - 0.5, () => chovek(s, { poza: "raboti", cv: A, pan: "#38444b", kosa: "#6b4126", dalga: true }));
  s.v(2.15, 0, 1.35, 0.5, () => { s.kutiya("boya", "#2a2e32", 0.7, 0.03, 0.42); s.kutiya("boya", "#2a2e32", 0.07, 0.4, 0.05, 0, 0.03, -0.03); s.v(0, 0.32, 0, 0, () => plosak(s, publikacia({ akc: A, ime: "Преди и след", red: "Насрочена" }), 1.02, 1.3, { rx: 0 })); });
  s.v(2.7, 0, -1.8, 0, () => rastenie(s, 1.45, "fikus", "#efe9de", 7));
  // блясъкът на чистото
  [[-1.0, 0.1, 1.9], [1.2, 0.9, -0.5], [2.2, 0.9, -0.35]].forEach((p, i) => { const g = s.grupa(p[0], p[1] + 0.12, p[2], (q) => { for (const a of [0, Math.PI / 2]) q.v(0, 0, 0, { rz: a }, () => { q.kutiya("svetlo", "#ffffff", 0.018, 0.2, 0.01, 0, -0.1, 0); }); }, 0.6); s.dvizhi((t) => g.scale.setScalar(Math.max(0.001, Math.sin(t * 1.6 + i * 2.1)))); });
  return { etiketi: [{ t: "Свършената работа", p: [-0.3, 1.95, 1.4] }, { t: "Готов пост", p: [2.15, 1.72, 1.35] }, { t: "Резултатът", p: [1.1, 2.5, -2.1] }], fokus: [1.1, 0.9, 0.9] };
}

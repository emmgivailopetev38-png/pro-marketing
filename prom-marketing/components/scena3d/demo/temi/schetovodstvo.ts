/* Счетоводна кантора: документите излизат от скенера и сядат в папките. */
import type { Scena } from "../osnova/dvigatel";
import type { Stroitel, Tochka3 } from "../osnova/stroitel";
import { dokument, tablo, kartina } from "../osnova/ekrani";
import { staya, zavesi } from "../detayli/arhitektura";
import { buro, stolOfis, raft, lampaBuro, kilim, stol } from "../detayli/mebeli";
import { monitor, klaviatura, printer, ekranStena } from "../detayli/tehnika";
import { chovek } from "../detayli/hora";
import { papki, hartii, chasha, kartinaRamka, kosh } from "../detayli/stoka";
import { rastenie } from "../detayli/priroda";

/** Лист, който излита от a и каца в b по дъга. */
export function letyashtList(s: Stroitel, k: HTMLCanvasElement, a: Tochka3, b: Tochka3, faza: number, vis = 0.9, m = 0.3) {
  const g = s.grupa(0, 0, 0, (q) => { q.kutiya("mat", "#fdfdfb", m, m * 1.414, 0.006, 0, -m * 0.707, 0, { b: 0.001 }); q.risunka(k, m, m * 1.414, 0, 0, 0.0042, {}, false); });
  s.dvizhi((t) => {
    const q = (t * 0.13 + faza) % 1, e = q < 0.5 ? 2 * q * q : 1 - (2 - 2 * q) ** 2 / 2;
    g.position.set(a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e + Math.sin(Math.PI * e) * vis, a[2] + (b[2] - a[2]) * e);
    g.rotation.set(-0.25 * Math.sin(Math.PI * e), 0.6 * (1 - e), 0.1 * Math.sin(e * 9));
    g.scale.setScalar(Math.max(0.001, Math.min(1, Math.sin(Math.PI * q) * 5)));
  });
}

/** Шкафче с многофункционално устройство отгоре. */
export function shkafPrinter(s: Stroitel) {
  s.kutiya("boya", "#e9e7e1", 0.62, 0.62, 0.5);
  for (let i = 0; i < 2; i++) { s.kutiya("boya", "#f6f4ef", 0.6, 0.27, 0.016, 0, 0.03 + i * 0.29, 0.254); s.kutiya("metal", "#8b9094", 0.16, 0.012, 0.02, 0, 0.24 + i * 0.29, 0.272); }
  s.v(0, 0.62, 0, 0, () => printer(s));
}

export default function schetovodstvo(s: Stroitel): Scena {
  const A = "#1b7f5c", C = ["#1b7f5c", "#2f5d7c", "#c98a2e", "#8a3f3a", "#3c444b"];
  staya(s, {
    W: 5.6, D: 4.1, H: 2.7, pod: "parket", podCv: "#c79f73",
    zad: { cv: "#eef0ea", fn: () => {
      for (const x of [0.85, 2.05]) s.v(x, 0, 0.18, 0, () => raft(s, 1.16, 2.25, 0.33, 5, { cv: "#d3ad7d" }, (y, i) => { papki(s, i === 1 && x > 2 ? 9 : 15, C, -0.52, y, 0); }));
      s.v(4.1, 1.72, 0, 0, () => ekranStena(s, tablo({ akc: A, naslov: "Документи за месеца", koloni: [{ ime: "Дойдоха", karti: ["Фактура", "Касова бележка", "Извлечение"] }, { ime: "Въведени", karti: ["Фактура", "Договор"] }, { ime: "Проверени", karti: ["ДДС дневник"] }] }), 2.1));
    } },
    lyava: { cv: "#dfe6dc", otvori: [{ x: 1.05, w: 1.6, y: 0.85, h: 1.45 }], fn: () => { zavesi(s, 1.05, 1.6, 2.45, "#cfd8c8"); kartinaRamka(s, kartina("#1b7f5c", "#c98a2e", "#2f3d48"), 0.44, 0.56, 3.35, 1.3); } },
  });
  s.v(0.35, 0, 0.35, 0, () => {
    s.v(0, 0, 0.1, 0, () => kilim(s, 2.9, 2.1, "#cfc9ba", "#8fa394"));
    buro(s, 1.8, 0.8, { plot: "#dcb687", kont: 1 });
    s.v(-0.28, 0.742, 0.1, Math.PI, () => monitor(s, tablo({ akc: A, naslov: "Фактури", koloni: [{ ime: "Прочетени", karti: ["Доставчик", "Основа", "ДДС"] }, { ime: "За преглед", karti: ["Готово"] }] }), 0.6));
    s.v(-0.28, 0.742, -0.2, Math.PI, () => klaviatura(s));
    s.v(0.72, 0.742, 0.2, 0.4, () => lampaBuro(s, A));
    hartii(s, 14, 0.4, 0.742, -0.05); hartii(s, 5, 0.12, 0.742, 0.24); chasha(s, -0.76, 0.742, -0.05);
    s.v(-0.28, 0, -0.72, 0, () => stolOfis(s, "#3d5a4d"));
    s.v(-0.28, 0, -0.66, 0, () => chovek(s, { poza: "sednal", cv: "#ece6da", pan: "#39434b", kosa: "#5b3a25", dalga: true }));
  });
  s.v(2.3, 0, -0.5, -0.35, () => shkafPrinter(s));
  s.v(0.75, 0, 1.5, Math.PI + 0.2, () => stol(s, "#8fa394"));
  const f = dokument({ naslov: "Фактура", akc: A }), r = dokument({ naslov: "Извлечение", akc: "#2f5d7c" });
  letyashtList(s, f, [2.2, 1.0, -0.35], [-0.35, 1.05, -1.62], 0.06); letyashtList(s, r, [2.2, 1.0, -0.35], [-1.5, 1.45, -1.62], 0.4); letyashtList(s, f, [2.2, 1.0, -0.35], [-0.7, 0.65, -1.62], 0.74);
  s.v(-2.35, 0, 1.45, 0, () => rastenie(s, 1.2, "fikus", "#f1ede4", 2)); kosh(s, 1.65, 0.75);
  return { etiketi: [{ t: "Скенер", p: [2.3, 0.98, -0.5] }, { t: "Подредени папки", p: [-1.35, 2.3, -1.85] }, { t: "Проверка", p: [0.05, 1.42, 0.4] }], fokus: [0.2, 1.0, -0.3] };
}

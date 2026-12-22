/* Архив: стелажи с кутии, скенер и документи, които се подреждат сами. */
import type { Scena } from "../osnova/dvigatel";
import type { Stroitel } from "../osnova/stroitel";
import { dokument, tablo, tabela } from "../osnova/ekrani";
import { staya } from "../detayli/arhitektura";
import { buro, stolOfis, raft } from "../detayli/mebeli";
import { ekranStena, monitor, klaviatura } from "../detayli/tehnika";
import { chovek } from "../detayli/hora";
import { papki, hartii, chasha } from "../detayli/stoka";
import { sluchai } from "../osnova/teksturi";
import { letyashtList, shkafPrinter } from "./schetovodstvo";

/** Архивна кутия с етикет и дупка за пръст. */
export function arhKutia(s: Stroitel, x: number, y: number, z: number, cv: string) { s.kutiya("mat", cv, 0.27, 0.25, 0.3, x, y, z, { b: 0.006 }); s.kutiya("mat", cv, 0.28, 0.06, 0.31, x, y + 0.2, z, { b: 0.004 }); s.kutiya("mat", "#fbfaf6", 0.15, 0.08, 0.004, x, y + 0.08, z + 0.151); s.kutiya("mat", "#4a545b", 0.1, 0.012, 0.005, x, y + 0.12, z + 0.152); }

export default function dokumenti(s: Stroitel): Scena {
  const A = "#2f5f8f", r = sluchai(17), K = ["#c9a26f", "#d8c3a0", "#8fa3b3", "#b8895a"];
  const st = (n: number) => raft(s, 1.3, 2.35, 0.36, 6, { cv: "#8f999f", mat: "metal", grab: false }, (y, i) => { if ((i + n) % 3 === 1) papki(s, 16, [A, "#3c444b", "#c98a2e", "#8a3f3a"], -0.6, y, 0); else for (let k = 0; k < 4; k++) if (r() > 0.08) arhKutia(s, -0.47 + k * 0.31, y, 0, K[Math.floor(r() * 4)]); });
  staya(s, { W: 6.0, D: 4.4, H: 2.85, pod: "beton", podCv: "#c6c5c0",
    zad: { cv: "#e9ebec", perv: "#59636a", fn: () => { for (let i = 0; i < 2; i++) { s.v(0.85 + i * 1.36, 0, 0.21, 0, () => st(i)); s.risunka(tabela(["ДОГОВОРИ", "ФАКТУРИ"][i], A, "#fff", 512, 96), 0.8, 0.15, 0.85 + i * 1.36, 2.55, 0.02, {}, false); } s.v(4.55, 1.85, 0, 0, () => ekranStena(s, tablo({ akc: A, naslov: "Архивът", koloni: [{ ime: "Сканирани", karti: ["Договор", "Протокол", "Фактура"] }, { ime: "Разпознати", karti: ["Дата", "Страни"] }, { ime: "На място", karti: ["Папка"] }] }), 2.2)); } },
    lyava: { cv: "#d9dee1", perv: "#59636a", fn: () => { for (let i = 0; i < 2; i++) s.v(2.3 + i * 1.36, 0, 0.21, 0, () => st(i + 2)); } } });
  s.v(2.25, 0, -0.75, -0.3, () => shkafPrinter(s));
  s.v(0.75, 0, 0.75, 0, () => { buro(s, 1.7, 0.78, { plot: "#dfc39a", kont: 1 }); s.v(-0.25, 0.742, 0.1, Math.PI, () => monitor(s, tablo({ akc: A, naslov: "Търсене", koloni: [{ ime: "Договор", karti: ["Намерен"] }, { ime: "Срок", karti: ["Напомняне"] }] }), 0.6)); s.v(-0.25, 0.742, -0.2, Math.PI, () => klaviatura(s)); hartii(s, 22, 0.4, 0.742, 0.02); hartii(s, 9, 0.64, 0.742, 0.1); chasha(s, -0.7, 0.742, -0.1, A); s.v(-0.25, 0, -0.72, 0, () => stolOfis(s, "#3d5064")); s.v(-0.25, 0, -0.66, 0, () => chovek(s, { poza: "sednal", cv: "#d9d3c8", pan: "#39434b", kosa: "#2a1d15" })); });
  s.v(-1.55, 0, 0.3, 0.4, () => { s.kutiya("metal", "#aab1b6", 0.55, 0.03, 0.85, 0, 0.16, 0); s.kutiya("metal", "#aab1b6", 0.55, 0.03, 0.85, 0, 0.62, 0); for (const x of [-0.25, 0.25]) for (const z of [-0.4, 0.4]) { s.cil("metal", "#8d959a", 0.014, 0.014, 0.85, x, 0.09, z); s.cil("mat", "#1d2022", 0.055, 0.055, 0.035, x, 0.036, z, { rz: Math.PI / 2 }); } arhKutia(s, -0.0, 0.19, -0.2, K[0]); arhKutia(s, 0.0, 0.19, 0.18, K[2]); arhKutia(s, 0.0, 0.65, -0.18, K[3]); arhKutia(s, 0.02, 0.65, 0.17, K[1]); });
  const f = dokument({ naslov: "Договор", akc: A, podpis: true }), q = dokument({ naslov: "Фактура", akc: "#c98a2e" }), p = dokument({ naslov: "Протокол", akc: "#8a3f3a" });
  letyashtList(s, f, [2.2, 1.0, -0.6], [-2.1, 1.5, -1.8], 0.05, 0.85, 0.34); letyashtList(s, q, [2.2, 1.0, -0.6], [-0.75, 1.2, -1.8], 0.32, 0.85, 0.34); letyashtList(s, p, [2.2, 1.0, -0.6], [-2.6, 1.5, -0.3], 0.62, 0.9, 0.34); letyashtList(s, f, [2.2, 1.0, -0.6], [-0.75, 1.9, -1.8], 0.84, 0.85, 0.34);
  return { etiketi: [{ t: "Сканиране", p: [2.25, 1.0, -0.75] }, { t: "На мястото си", p: [-1.5, 2.45, -2.0] }, { t: "Намирате веднага", p: [0.5, 1.4, 0.85] }], fokus: [0.2, 1.1, -0.4] };
}

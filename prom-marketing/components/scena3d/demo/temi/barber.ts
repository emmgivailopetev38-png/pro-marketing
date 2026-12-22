/* Барбършоп: столове, огледала, рецепция и телефонът със записания час. */
import type { Scena } from "../osnova/dvigatel";
import type { Stroitel } from "../osnova/stroitel";
import { telefon, kartina, tabela, ogledalo } from "../osnova/ekrani";
import { postament, stena, oblicovka, spotove, letvi } from "../detayli/arhitektura";
import { divan, kilim, raft, masaKragla } from "../detayli/mebeli";
import { totem } from "../detayli/tehnika";
import { chovek } from "../detayli/hora";
import { butilka, kartinaRamka, chasha } from "../detayli/stoka";
import { rastenie } from "../detayli/priroda";

/** Бръснарски стол: хромирана база, стъпенка, подлакътници, подглавник. */
export function brasnarskiStol(s: Stroitel, kozha = "#7a2a22") {
  s.strug("hrom", "#dfe3e5", [[0.001, 0.05], [0.12, 0.05], [0.3, 0.03], [0.32, 0], [0.001, 0]], 0, 0, 0, { seg: 36 });
  s.strug("hrom", "#d3d7da", [[0.001, 0.5], [0.075, 0.5], [0.07, 0.2], [0.1, 0.05], [0.001, 0.05]]);
  s.kutiya("metal", "#8f959a", 0.5, 0.05, 0.5, 0, 0.47, 0);
  s.kutiya("plat", kozha, 0.56, 0.15, 0.56, 0, 0.52, 0.01, { b: 0.05 });
  s.kutiya("plat", kozha, 0.54, 0.62, 0.13, 0, 0.64, -0.29, { b: 0.05, rx: -0.2 });
  s.kutiya("hrom", "#d3d7da", 0.05, 0.16, 0.02, 0, 1.2, -0.41, { rx: -0.2 });
  s.kutiya("plat", kozha, 0.27, 0.16, 0.1, 0, 1.31, -0.44, { b: 0.04, rx: -0.2 });
  for (const x of [-0.32, 0.32]) {
    s.traba("hrom", "#dfe3e5", [[x, 0.5, -0.22], [x, 0.8, -0.24], [x, 0.84, 0.2], [x, 0.52, 0.22]], 0.017);
    s.kutiya("plat", kozha, 0.1, 0.055, 0.42, x, 0.83, -0.01, { b: 0.022 });
  }
  s.v(0, 0.5, 0.28, { rx: 0.42 }, () => {
    for (const x of [-0.16, 0.16]) s.cil("hrom", "#dfe3e5", 0.013, 0.013, 0.46, x, -0.46, 0);
    s.kutiya("hrom", "#cfd4d7", 0.4, 0.03, 0.16, 0, -0.47, 0.06);
    for (let i = 0; i < 4; i++) s.kutiya("mat", "#1f2224", 0.36, 0.006, 0.02, 0, -0.44, 0.005 + i * 0.035);
  });
}

export function ogledaloMyasto(s: Stroitel, svyat = "#ffedc9") {
  s.kutiya("svetlo", svyat, 0.92, 1.32, 0.012, 0, 0.94, 0.012, { b: 0.004 });
  s.kutiya("boya", "#17191b", 0.88, 1.28, 0.03, 0, 0.96, 0.022);
  s.risunka(ogledalo(), 0.8, 1.2, 0, 1.6, 0.038, {}, false);
  s.kutiya("darvo", "#6f4a32", 1.1, 0.05, 0.36, 0, 0.8, 0.18, { b: 0.008 });
  s.kutiya("boya", "#1f2224", 1.04, 0.2, 0.32, 0, 0.6, 0.17);
  for (const x of [-0.26, 0.26]) { s.kutiya("boya", "#2a2e31", 0.5, 0.17, 0.016, x, 0.615, 0.335); s.kutiya("metal", "#c5a66a", 0.14, 0.012, 0.02, x, 0.735, 0.35); }
  butilka(s, 0.2, "#2f5d50", -0.42, 0.85, 0.12);
  butilka(s, 0.17, "#a9743a", -0.33, 0.85, 0.16);
  butilka(s, 0.22, "#d7dde0", 0.42, 0.85, 0.12, "#a03b2e");
  s.cil("staklo", "#bfe0ee", 0.036, 0.036, 0.15, 0.3, 0.85, 0.15);
  for (const x of [0.287, 0.312]) s.kutiya("mat", "#22262a", 0.007, 0.19, 0.02, x, 0.87, 0.15, { rz: (x - 0.3) * 6 });
  s.kapsula("boya", "#22262a", 0.024, 0.11, 0.05, 0.876, 0.2, { rz: Math.PI / 2 });
}

export default function barber(s: Stroitel): Scena {
  const W = 5.8, D = 4.2, H = 2.7;
  postament(s, W, D, "plochki", "#8c9196");
  s.v(-W / 2, 0, -D / 2, 0, () => {
    stena(s, W, H, { cv: "#33383c", perv: "#202326" });
    oblicovka(s, "tukla", "#a65f49", 0.02, 4.0, 0.085, H - 0.09, 0.03);
    letvi(s, 4.12, W - 4.2, 0.09, H - 0.1, "#8a5c3c");
    for (const x of [1.05, 2.85]) s.v(x, 0, 0.03, 0, () => ogledaloMyasto(s));
    s.v(1.95, H - 0.16, 0.85, 0, () => spotove(s, 3.3, 5));
  });
  s.v(-W / 2, 0, D / 2, Math.PI / 2, () => {
    stena(s, D, H, { cv: "#e9e3d8", otvori: [{ x: 0.5, w: 1.7, h: 2.2, y: 0.16, ram: "#22262a" }] });
    kartinaRamka(s, kartina("#c5483a", "#2c3338", "#d9a45a"), 0.52, 0.66, 2.95, 1.35);
  });
  for (const [x, ry] of [[-1.85, 2.9], [-0.05, 3.3]] as const) s.v(x, 0, -0.82, ry, () => brasnarskiStol(s));
  s.v(-0.05, 0.11, -0.86, 3.3, () => chovek(s, { poza: "sednal", cv: "#23272b", pan: "#3b4249", kosa: "#2f2119" }));
  s.v(0.55, 0, -0.62, -1.9, () => chovek(s, { poza: "raboti", cv: "#a63a30", pan: "#2a2f34", kosa: "#201813" }));
  // чакалня
  s.v(-1.95, 0, 1.2, Math.PI / 2, () => divan(s, 1.55, "#5a4335", "#b8453a"));
  s.v(-0.95, 0, 1.25, 0, () => { masaKragla(s, 0.3, 0.42, "#3b2a20", "darvo"); chasha(s, 0.06, 0.42, 0.04); });
  s.v(-1.3, 0, 1.2, 0, () => kilim(s, 1.7, 1.6, "#b9ad98", "#8a3a30"));
  s.v(-2.55, 0, 0.12, 0, () => rastenie(s, 1.05, "palma", "#2a2e31", 3));
  // витрина с продукти
  s.v(2.25, 0, -1.86, 0, () => raft(s, 0.95, 1.9, 0.3, 5, { cv: "#3a2a20" }, (y, i) => { for (let k = 0; k < 7; k++) butilka(s, 0.16 + ((k + i) % 3) * 0.03, ["#2f5d50", "#a9743a", "#8b2f27", "#dcd8cd"][(k + i * 2) % 4], -0.36 + k * 0.12, y, 0.02); }));
  s.risunka(tabela("BARBER", "#1b1e20", "#f1d9a6", 512, 128), 0.95, 0.24, 2.25, 2.2, -D / 2 + 0.06, {}, false);
  // стълбчето с ивиците
  const st = s.grupa(1.42, 1.25, -1.9, (q) => { for (let i = 0; i < 9; i++) for (let k = 0; k < 24; k++) { const a = (k / 24) * 6.283; q.kutiya("boya", ["#c8322b", "#f6f4ef", "#23508f"][Math.floor(((k + i * 2.66) % 24) / 8)], 0.02, 0.062, 0.021, Math.cos(a) * 0.065, i * 0.06, Math.sin(a) * 0.065, { ry: -a, b: 0.001 }); } });
  s.dvizhi((t) => { st.rotation.y = t * 0.9; });
  for (const y of [1.18, 1.79]) s.cil("hrom", "#dfe3e5", 0.09, 0.09, 0.07, 1.42, y, -1.9);
  // системата
  s.v(1.95, 0, 1.05, 0.5, () => totem(s, telefon({ akc: "#b8322a", tamno: true, naslov: "Записване", izvestie: ["Часът е записан", "Напомнянето е пратено"], redove: ["Стилът е избран", "Майсторът е избран", "Часът е потвърден"], buton: "Виж графика" })));
  s.v(1.15, 0, 1.45, 0.95, () => chovek(s, { cv: "#d9d2c5", pan: "#50606c" }));
  return { etiketi: [{ t: "Майсторът", p: [0.3, 1.9, -0.75] }, { t: "Записан час", p: [1.95, 1.82, 1.05] }, { t: "Чакалня", p: [-1.95, 0.95, 1.2] }], fokus: [0, 1, -0.8] };
}

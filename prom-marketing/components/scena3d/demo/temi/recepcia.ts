/* Хотелска рецепция: плот от мрамор, лоби, количка за багаж, звънящ телефон. */
import type { Scena } from "../osnova/dvigatel";
import type { Stroitel } from "../osnova/stroitel";
import { kartina, tabela, telefon, tablo } from "../osnova/ekrani";
import { staya, zavesi, letvi } from "../detayli/arhitektura";
import { tezgyah, kreslo, masaKragla, kilim, lampaViseshta, lampaStoyashta } from "../detayli/mebeli";
import { monitor, telefonBuro, totem } from "../detayli/tehnika";
import { chovek } from "../detayli/hora";
import { kartinaRamka, chasha, knigi } from "../detayli/stoka";
import { rastenie } from "../detayli/priroda";

const MES = "#c6a25c";

/** Позлатена количка за багаж с два куфара. */
export function kolichka(s: Stroitel) {
  s.kutiya("plat", "#7a2f38", 1.05, 0.05, 0.6, 0, 0.16, 0); s.kutiya("metal", MES, 1.1, 0.03, 0.65, 0, 0.14, 0);
  for (const z of [-0.29, 0.29]) s.traba("metal", MES, [[-0.5, 0.17, z], [-0.5, 1.45, z], [-0.3, 1.8, z], [0.3, 1.8, z], [0.5, 1.45, z], [0.5, 0.17, z]], 0.017);
  s.cil("metal", MES, 0.016, 0.016, 0.58, 0, 1.51, 0, { rx: Math.PI / 2 });
  for (const x of [-0.45, 0.45]) for (const z of [-0.25, 0.25]) s.cil("mat", "#1d2022", 0.065, 0.065, 0.04, x, 0.045, z, { rx: Math.PI / 2 });
  kufar(s, "#2f5566", -0.2, 0.21, 0); kufar(s, "#a5623a", 0.24, 0.21, 0.02, 0.5);
}
export function kufar(s: Stroitel, cv: string, x: number, y: number, z: number, h = 0.62) {
  s.kutiya("boya", cv, 0.4, h, 0.25, x, y + 0.03, z, { b: 0.04 });
  for (let i = 0; i < 4; i++) s.kutiya("boya", cv, 0.03, h - 0.1, 0.262, x - 0.13 + i * 0.087, y + 0.08, z, { b: 0.008 });
  s.traba("metal", "#a9afb3", [[x - 0.08, y + h, z - 0.08], [x - 0.08, y + h + 0.2, z - 0.08], [x + 0.08, y + h + 0.2, z - 0.08], [x + 0.08, y + h, z - 0.08]], 0.009, { ostar: true });
}

export default function recepcia(s: Stroitel): Scena {
  staya(s, {
    W: 6.4, D: 4.6, H: 3.0, pod: "mramor", podCv: "#eae4d8",
    zad: { cv: "#22463c", perv: "#1a352d", fn: () => {
      letvi(s, 1.0, 3.4, 0.09, 2.6, "#b0855a");
      s.risunka(tabela("РЕЦЕПЦИЯ", "#22463c", "#e8c983", 1024, 160), 2.2, 0.34, 2.7, 2.25, 0.055, {}, false);
      s.kutiya("svetlo", "#ffe6b4", 3.3, 0.02, 0.02, 2.7, 2.7, 0.03);
      // ключовете
      s.kutiya("darvo", "#6f4a32", 1.15, 0.8, 0.09, 5.35, 1.25, 0.045);
      for (let i = 0; i < 5; i++) for (let k = 0; k < 3; k++) { s.kutiya("mat", "#2a1d15", 0.19, 0.21, 0.02, 4.94 + i * 0.205, 1.3 + k * 0.245, 0.085); if ((i + k * 2) % 4) { s.cil("metal", MES, 0.012, 0.012, 0.01, 4.94 + i * 0.205, 1.45 + k * 0.245, 0.1, { rx: Math.PI / 2 }); s.kutiya("metal", MES, 0.035, 0.09, 0.01, 4.94 + i * 0.205, 1.34 + k * 0.245, 0.105); } }
    } },
    lyava: { cv: "#efe8da", otvori: [{ x: 0.8, w: 1.9, y: 0.35, h: 2.15 }], fn: () => { zavesi(s, 0.8, 1.9, 2.72, "#3a6355"); kartinaRamka(s, kartina(MES, "#22463c", "#7a2f38"), 0.6, 0.76, 3.65, 1.35); } },
  });
  s.v(0.05, 0, -0.85, 0, () => {
    tezgyah(s, 3.0, 0.65, 1.08, { cv: "#7d5638", led: "#ffd993" });
    s.v(-0.7, 1.08, -0.05, Math.PI, () => monitor(s, tablo({ akc: "#22463c", naslov: "Резервации", koloni: [{ ime: "Нови", karti: ["Двойна стая"] }, { ime: "Потвърдени", karti: ["Апартамент"] }] }), 0.48));
    s.v(0.35, 1.08, 0.05, 0.15, () => telefonBuro(s, "#23272a"));
    s.strug("metal", MES, [[0.075, 0], [0.07, 0.02], [0.045, 0.055], [0.001, 0.068]], 0.95, 1.08, 0.1); s.sfera("metal", MES, 0.012, 0.95, 1.155, 0.1, 1, 10);
    s.v(1.25, 1.08, 0, 0, () => rastenie(s, 0.42, "sukulent", "#f1ede4"));
  });
  // звънът на телефона
  const zv = [0, 1, 2].map(() => s.grupa(0.4, 1.33, -0.78, (q) => q.strug("svetlo", "#f0b94a", [[0.13, -0.008], [0.15, -0.008], [0.15, 0.008], [0.13, 0.008], [0.13, -0.008]], 0, 0, 0, { rx: Math.PI / 2, seg: 40 })));
  s.dvizhi((t) => zv.forEach((g, i) => { const q = (t * 0.7 + i / 3) % 1; g.scale.setScalar(0.4 + q * 1.5); g.visible = q < 0.86; g.position.y = q * 0.12; }));
  s.v(-0.55, 0, -1.5, 0, () => chovek(s, { poza: "raboti", cv: "#22463c", pan: "#22282b", kosa: "#5a3823", dalga: true }));
  s.v(0.75, 0, 0.1, Math.PI + 0.25, () => chovek(s, { cv: "#c9b48f", pan: "#39434b", kosa: "#2f2118" }));
  kufar(s, "#8a3b34", 1.2, 0, 0.35);
  s.v(2.55, 0, -1.55, 0.25, () => kolichka(s));
  s.v(-1.9, 0, 1.15, 0, () => {
    kilim(s, 2.4, 1.9, "#d8cdb6", "#22463c");
    s.v(-0.72, 0.012, -0.1, Math.PI / 2, () => kreslo(s, "#b7793f")); s.v(0.7, 0.012, -0.2, -Math.PI / 2 - 0.2, () => kreslo(s, "#b7793f"));
    s.v(0, 0.012, 0.05, 0, () => { masaKragla(s, 0.32, 0.46); chasha(s, 0.1, 0.46, 0.05); knigi(s, 0.001, 0, 0.46, 0); });
  });
  s.v(-2.85, 0, -1.7, 0, () => rastenie(s, 1.7, "palma", "#c6a25c", 8)); s.v(-2.8, 0, 2.0, 0, () => lampaStoyashta(s, 1.6, "#efe3c8"));
  for (const x of [-0.95, 0.05, 1.05]) s.v(x, 0, -0.7, 0, () => lampaViseshta(s, 2.05, 3.0, MES, 0.15));
  s.v(2.45, 0, 1.35, 0.5, () => totem(s, telefon({ akc: "#22463c", naslov: "AI рецепция", izvestie: ["Вдигнато обаждане", "Гостът получи отговор"], redove: ["Свободни дати", "Вид стая", "Изпратено към екипа"], buton: "Виж заявката" })));
  return { etiketi: [{ t: "Обаждане", p: [0.4, 1.6, -0.8] }, { t: "AI рецепция", p: [2.45, 1.82, 1.35] }, { t: "Лоби", p: [-1.9, 1.05, 1.1] }], fokus: [0.2, 1.1, -0.8] };
}

// Стилът на 3D изгледа: как се изработват фронтовете, дръжките, вратите и
// диванът. „klasika“ е топлата класика от рендерите, които Илиян прати
// (кожен диван, тъмни врати със стъкло, рамкови фронтове, месинг). Тя е само
// 3D изглед: сметката остава за избрания вариант A/B/C. Имената тук са само
// материали, без марки (марките идват от каталога при вариантите).

import type { Vid, VariantId } from "./danni";
import type { MatKlyuch, MaterialInfo } from "./tipove";

export type StilId = "klasika" | VariantId;

export type Stil = {
  id: StilId;
  front: "ramka" | "gladak"; // рамка + плоча (фрезенка) или гладък с фаска
  drazhka: "skoba" | "relsa" | "topche";
  vrata: "staklo" | "paneli" | "gladka";
  divan: "kozha" | "tekstil";
  profili: boolean; // декоративни профили (рамки) по стените
  drazhkaIme: string;
  frontIme: string;
};

export const STILOVE: Record<StilId, Stil> = {
  klasika: { id: "klasika", front: "ramka", drazhka: "skoba", vrata: "staklo", divan: "kozha", profili: true, drazhkaIme: "скоба, месинг мат", frontIme: "рамков (с фрезенка), мат" },
  A: { id: "A", front: "gladak", drazhka: "relsa", vrata: "gladka", divan: "tekstil", profili: false, drazhkaIme: "релса, черен мат", frontIme: "гладък с фаска, мат" },
  B: { id: "B", front: "gladak", drazhka: "skoba", vrata: "paneli", divan: "tekstil", profili: false, drazhkaIme: "скоба, месинг мат", frontIme: "гладък с фаска, мат" },
  C: { id: "C", front: "ramka", drazhka: "topche", vrata: "paneli", divan: "tekstil", profili: false, drazhkaIme: "топче, тъмен бронз", frontIme: "рамков (с фрезенка), мат" },
};

// Текущият стил за строителите на геометрия (мебелите се строят наведнъж).
let TEKUSHT: Stil = STILOVE.klasika;
export const stil = () => TEKUSHT;
export function zadaiStil(id: StilId) {
  TEKUSHT = STILOVE[id];
}

// Всичко в „Топла класика“ е наше предположение по рендерите му: казва се във всеки етикет.
export const PO_RENDERITE = " (примерно, по рендерите ти)";
const m = (ime: string, vid: Vid): MaterialInfo => ({ ime: ime + PO_RENDERITE, vid });

const KLASIKA: Partial<Record<MatKlyuch, MaterialInfo>> = {
  pod: m("Под с вид на дъб, топъл кафяв, дъска 19 × 138 см", { tip: "parket", svetlo: "#8e6a48", osnova: "#735136", tamno: "#4c3422", daskaSh: 0.19, daskaD: 1.38, grub: 0.5 }),
  podBanya: m("Гранитогрес 60 × 60 см, пясъчен", { tip: "plochka", cvyat: "#cdb28e", cvyat2: "#c1a47e", fuga: "#8d7a61", sh: 0.6, v: 0.6, grub: 0.66 }),
  plochkiStena: m("Фаянс 40 × 120 см, топло сиво-бял, фуга 2 мм", { tip: "plochka", cvyat: "#e0dcd4", cvyat2: "#d6d1c8", fuga: "#9d978d", sh: 1.2, v: 0.4, grub: 0.68 }),
  boyaStena: m("Боя, топло кремаво, мат", { tip: "boya", cvyat: "#eee4d5" }),
  boyaTavan: m("Боя за таван, бяла, мат", { tip: "boya", cvyat: "#f7f3ec" }),
  akcent: m("Боя, кашмир, мат", { tip: "boya", cvyat: "#e6dac8" }),
  frontDolen: m("Фронт MDF, боядисан, крем-грейдж", { tip: "plosko", cvyat: "#d6cbb8", grub: 0.55 }),
  frontGoren: m("Фронт MDF, боядисан, крем-грейдж", { tip: "plosko", cvyat: "#dbd1bf", grub: 0.55 }),
  korpus: m("Корпус, крем", { tip: "plosko", cvyat: "#e4dccd", grub: 0.6 }),
  dekor: m("Декор дъб натурален, мат", { tip: "dekor", osnova: "#c59b66", tamno: "#9c7445", grub: 0.5 }),
  plot: m("Плот, светъл камък с фини жилки", { tip: "kamak", osnova: "#ece6da", zhilki: "#b3a794", grub: 0.35 }),
  vrata: m("Врата масив, тъмен орех, със стъклени карета", { tip: "dekor", osnova: "#4d3323", tamno: "#2c1b11", grub: 0.5 }),
  metalSmesitel: m("Матиран никел", { tip: "metal", cvyat: "#b9b6ae", grub: 0.34 }),
  metalMebeli: m("Месинг мат", { tip: "metal", cvyat: "#b48f55", grub: 0.38 }),
  uredi: m("Уреди: инокс", { tip: "metal", cvyat: "#b4b6b8", grub: 0.36 }),
  divan: m("Естествена кожа, коняк, с шев и кант", { tip: "plosko", cvyat: "#623c25", grub: 0.42 }),
  zavivka: m("Завивка, памучен сатен, слонова кост", { tip: "plosko", cvyat: "#efe6d6", grub: 0.9 }),
  vazglavnici: m("Възглавници, лен, пясък", { tip: "plosko", cvyat: "#d8c7ab", grub: 0.9 }),
  kilim: m("Килим, вълна, ниска нишка, крем", { tip: "plosko", cvyat: "#ddd1bd", grub: 0.95 }),
  zavesi: m("Плътни завеси, лен, топло сиво-бежово + тънко перде", { tip: "plosko", cvyat: "#a39483", grub: 0.9 }),
};

export function materialiZaStil(id: StilId, osnovni: Record<MatKlyuch, MaterialInfo>): Record<MatKlyuch, MaterialInfo> {
  return id === "klasika" ? { ...osnovni, ...KLASIKA } : osnovni;
}

// Как се казва ролята на материала в етикета на близкия план.
export const ROLI: Partial<Record<string, string>> = {
  frontDolen: "Фронт",
  frontGoren: "Фронт",
  korpus: "Корпус",
  dekor: "Декор",
  plot: "Плот",
  metalMebeli: "Дръжки и крачета",
  metalSmesitel: "Смесител и обков",
  keramika: "Керамика",
  staklo: "Стъкло",
  ogledalo: "Огледало",
  uredi: "Уреди",
  divan: "Тапицерия",
  zavivka: "Завивка",
  vazglavnici: "Възглавници",
  kilim: "Килим",
  zavesi: "Завеси",
  plochkiStena: "Плочки",
  podBanya: "Под",
  pod: "Под",
  vrata: "Врата",
  boyaStena: "Стена",
  akcent: "Стена",
};

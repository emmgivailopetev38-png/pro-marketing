// Примерната къща от анонимното демо (план кота ±0,00, М 1:50).
// Единственият източник на истина за плана, 3D-то, проверките и сметката.
// Размерите в чертежа са в см; тук са в метри. Оста x е надясно (на изток),
// оста y е надолу (на юг), както на чертежа. Началото (0, 0) е външният ъгъл
// на долния блок вляво (x) и външната страна на горния блок отгоре (y).
// Площите на помещенията са изписаните на чертежа; тестът проверява, че
// геометрията тук ги дава в ±3 %. Таванът 2,60 м не е на чертежа: примерен.

export const TAVAN = 2.6; // примерно: чертежът не дава височина на тавана
export const VISOCHINA_PLOCHKI = 2.4; // плочките в банята и WC стигат до 2,40 м (примерно)

export type Pravoagalnik = { x0: number; y0: number; x1: number; y1: number };

// Примерната къща е изведена от изходен план с друго разпределение на размерите:
// спалните са по-дълбоки и по-широки, дневната и западното крило са по-големи,
// банята, WC и П.пом. са със същия размер. Изкривяването е само вътре в стаите
// (стените запазват дебелината си): X и Y по-долу са монотонни, на парчета линейни.
const RAZTEG_X: [number, number, number][] = [
  [0.4, 1.5, 0.3], // западното крило на дневната
  [2.3, 4.3, 0.4], // спалня 1, коридорът, дневната
];
const RAZTEG_Y: [number, number, number][] = [
  [0.6, 3.2, 0.3], // спалните
  [7.2, 9.4, 0.4], // дневната
];
const razteg = (t: [number, number, number][]) => (v: number) => {
  let d = 0;
  for (const [a, b, dop] of t) {
    if (v >= b) d += dop;
    else if (v > a) d += (dop * (v - a)) / (b - a);
  }
  return Math.round((v + d) * 1000) / 1000;
};
export const X = razteg(RAZTEG_X);
export const Y = razteg(RAZTEG_Y);
const r2 = (v: number) => Math.round(v * 100) / 100;
const pl = (r: Pravoagalnik) => (r.x1 - r.x0) * (r.y1 - r.y0);

// от сантиметри (изходният план) в метри, после изкривено
const cm = (x0: number, y0: number, x1: number, y1: number): Pravoagalnik => ({
  x0: X(x0 / 100),
  y0: Y(y0 / 100),
  x1: X(x1 / 100),
  y1: Y(y1 / 100),
});

export type StaiaId = "dnevna" | "koridor" | "spalnya1" | "spalnya2" | "banya" | "wc" | "ppom";

export type Staia = {
  id: StaiaId;
  ime: string; // както е на чертежа
  kratko: string; // в редовете на сметката
  pod: "darvo" | "plochki";
  chasti: Pravoagalnik[]; // подът на помещението; първата част е основната
  plosht: number; // кв. м, изписаната на чертежа
};

// Помещенията, вътрешните размери (от лице до лице на стената).
// Дневната и банята са с форма на Г, затова са от по две части.
const STAI_IZHOD: Staia[] = [
  {
    id: "dnevna",
    ime: "Дневна",
    kratko: "дневна",
    pod: "darvo",
    // долу по цялата ширина, горе вляво още едно крило
    chasti: [cm(17, 665, 838, 970), cm(17, 551, 441, 665)],
    plosht: 29.9,
  },
  { id: "koridor", ime: "Коридор", kratko: "коридор", pod: "darvo", chasti: [cm(198, 383, 595, 536)], plosht: 6.02 },
  { id: "spalnya1", ime: "Спалня 1", kratko: "спалня 1", pod: "darvo", chasti: [cm(198, 17, 488, 368)], plosht: 10.18 },
  { id: "spalnya2", ime: "Спалня 2", kratko: "спалня 2", pod: "darvo", chasti: [cm(503, 17, 838, 368)], plosht: 11.76 },
  {
    id: "banya",
    ime: "Баня",
    kratko: "баня",
    pod: "plochki",
    // горе 2,28 × 1,20 и надолу част 0,93 широка
    chasti: [cm(610, 383, 838, 503), cm(745, 503, 838, 650)],
    plosht: 4.1,
  },
  { id: "wc", ime: "WC", kratko: "WC", pod: "plochki", chasti: [cm(456, 551, 595, 650)], plosht: 1.38 },
  { id: "ppom", ime: "П.пом.", kratko: "п. пом.", pod: "plochki", chasti: [cm(610, 518, 730, 650)], plosht: 1.58 },
];

// Площта на всяко помещение е сметната от геометрията му.
export const STAI: Staia[] = STAI_IZHOD.map((s) => ({ ...s, plosht: r2(s.chasti.reduce((a, c) => a + pl(c), 0)) }));

// Застроената площ и контурът с форма на Г (външните лица).
export const KONTUR: [number, number][] = (
  [
    [0, 5.34],
    [1.81, 5.34],
    [1.81, 0],
    [8.55, 0],
    [8.55, 9.87],
    [0, 9.87],
  ] as [number, number][]
).map(([x, y]) => [X(x), Y(y)]);
export const ZP_CHERTEZH = r2(
  Math.abs(KONTUR.reduce((a, [x0, y0], i) => {
    const [x1, y1] = KONTUR[(i + 1) % KONTUR.length];
    return a + x0 * y1 - x1 * y0;
  }, 0)) / 2,
);
export const KASHTA: Pravoagalnik = { x0: 0, y0: 0, x1: X(8.55), y1: Y(9.87) };

// Верандата: на чертежа, със своята площ. Не е в сметката за интериора.
const VERANDA_R = cm(-15, 987, 870, 1267);
export const VERANDA = { ime: "Веранда", r: VERANDA_R, plosht: r2(pl(VERANDA_R)) };
// Навесът за кола вляво от горния блок: само очертан, без площ.
export const NAVES = { ime: "Навес", r: cm(-69, -20, 166, 534) };

export const STENA_VANSHNA = 0.17; // 15 см + облицовка
export const STENA_VATRESHNA = 0.15;

export type StenaDef = {
  id: string;
  os: "h" | "v"; // h: стената върви по x; v: върви по y
  r: Pravoagalnik; // отпечатъкът в плана, с дебелината
  vid: "vanshna" | "vatreshna";
  minus: StaiaId | null; // помещението откъм по-малката координата (y за h, x за v)
  plus: StaiaId | null;
};

const W = (id: string, os: "h" | "v", r: Pravoagalnik, vid: StenaDef["vid"], minus: StaiaId | null, plus: StaiaId | null): StenaDef => ({
  id,
  os,
  r,
  vid,
  minus,
  plus,
});

// Стените по чертежа. Външните са 17 см, вътрешните 15 см.
// Всяка стена гледа най-много по едно помещение от всяка страна.
export const STENI: StenaDef[] = [
  // външни
  W("vn-s1-sever", "h", cm(181, 0, 495.5, 17), "vanshna", null, "spalnya1"),
  W("vn-s2-sever", "h", cm(495.5, 0, 855, 17), "vanshna", null, "spalnya2"),
  W("vn-s1-zapad", "v", cm(181, 17, 198, 375.5), "vanshna", null, "spalnya1"),
  W("vn-koridor-zapad", "v", cm(181, 375.5, 198, 551), "vanshna", null, "koridor"),
  W("vn-dnevna-sever", "h", cm(0, 534, 181, 551), "vanshna", null, "dnevna"),
  W("vn-dnevna-zapad", "v", cm(0, 551, 17, 970), "vanshna", null, "dnevna"),
  W("vn-dnevna-yug", "h", cm(0, 970, 855, 987), "vanshna", "dnevna", null),
  W("vn-dnevna-iztok", "v", cm(838, 657.5, 855, 970), "vanshna", "dnevna", null),
  W("vn-banya-iztok", "v", cm(838, 375.5, 855, 657.5), "vanshna", "banya", null),
  W("vn-s2-iztok", "v", cm(838, 17, 855, 375.5), "vanshna", "spalnya2", null),
  // вътрешни
  W("s-s1-s2", "v", cm(488, 17, 503, 368), "vatreshna", "spalnya1", "spalnya2"),
  W("s-s1-koridor", "h", cm(198, 368, 495.5, 383), "vatreshna", "spalnya1", "koridor"),
  W("s-s2-koridor", "h", cm(495.5, 368, 595, 383), "vatreshna", "spalnya2", "koridor"),
  W("s-s2-banya", "h", cm(595, 368, 838, 383), "vatreshna", "spalnya2", "banya"),
  W("s-koridor-banya", "v", cm(595, 383, 610, 518), "vatreshna", "koridor", "banya"),
  W("s-koridor-ppom", "v", cm(595, 518, 610, 536), "vatreshna", "koridor", "ppom"),
  W("s-koridor-dnevna", "h", cm(198, 536, 448.5, 551), "vatreshna", "koridor", "dnevna"),
  W("s-koridor-wc", "h", cm(448.5, 536, 610, 551), "vatreshna", "koridor", "wc"),
  W("s-wc-ppom", "v", cm(595, 551, 610, 650), "vatreshna", "wc", "ppom"),
  W("s-banya-ppom", "h", cm(610, 503, 745, 518), "vatreshna", "banya", "ppom"),
  W("s-ppom-banya", "v", cm(730, 518, 745, 650), "vatreshna", "ppom", "banya"),
  W("s-dnevna-wc", "v", cm(441, 551, 456, 650), "vatreshna", "dnevna", "wc"),
  W("s-wc-dnevna", "h", cm(441, 650, 602.5, 665), "vatreshna", "wc", "dnevna"),
  W("s-ppom-dnevna", "h", cm(602.5, 650, 737.5, 665), "vatreshna", "ppom", "dnevna"),
  W("s-banya-dnevna", "h", cm(737.5, 650, 838, 665), "vatreshna", "banya", "dnevna"),
];

// Отворите по чертежа. „h“ = хоризонтална стена (liniya = y на оста ѝ), центърът е по x.
// „v“ = вертикална стена (liniya = x на оста ѝ), центърът е по y.
// sh × v са размерите от чертежа (100/220, 80/200…). Перваза на прозорците
// чертежът не дава: 0,90 м в спалните, 1,00 м над кухненския плот, 1,50 м в банята (примерно).
export type Otvor = {
  id: string;
  vid: "vrata" | "vhodna" | "prozorec" | "balkonska";
  stena: "h" | "v";
  liniya: number;
  c: number;
  sh: number;
  v: number;
  sil: number; // височина на долния ръб
  mezhdu: [StaiaId, StaiaId | null];
  kam?: StaiaId; // накъде се отваря вратата
  panta?: "nachalo" | "krai"; // пантата при по-малката или по-голямата координата
};

const OTVORI_IZHOD: Otvor[] = [
  { id: "vhodna", vid: "vhodna", stena: "v", liniya: 1.895, c: 4.64, sh: 1.0, v: 2.2, sil: 0, mezhdu: ["koridor", null], kam: "koridor", panta: "nachalo" },
  { id: "v-spalnya1", vid: "vrata", stena: "h", liniya: 3.755, c: 4.42, sh: 0.8, v: 2.0, sil: 0, mezhdu: ["spalnya1", "koridor"], kam: "spalnya1", panta: "krai" },
  { id: "v-spalnya2", vid: "vrata", stena: "h", liniya: 3.755, c: 5.48, sh: 0.8, v: 2.0, sil: 0, mezhdu: ["spalnya2", "koridor"], kam: "spalnya2", panta: "nachalo" },
  { id: "v-banya", vid: "vrata", stena: "v", liniya: 6.025, c: 4.55, sh: 0.8, v: 2.0, sil: 0, mezhdu: ["banya", "koridor"], kam: "banya", panta: "nachalo" },
  { id: "v-dnevna", vid: "vrata", stena: "h", liniya: 5.435, c: 3.9, sh: 0.9, v: 2.0, sil: 0, mezhdu: ["dnevna", "koridor"], kam: "dnevna", panta: "krai" },
  { id: "v-wc", vid: "vrata", stena: "h", liniya: 5.435, c: 5.0, sh: 0.7, v: 2.0, sil: 0, mezhdu: ["wc", "koridor"], kam: "wc", panta: "krai" },
  { id: "v-ppom", vid: "vrata", stena: "h", liniya: 5.105, c: 6.5, sh: 0.7, v: 2.1, sil: 0, mezhdu: ["ppom", "banya"], kam: "ppom", panta: "nachalo" },
  { id: "b-veranda-1", vid: "balkonska", stena: "h", liniya: 9.785, c: 3.0, sh: 2.0, v: 2.2, sil: 0, mezhdu: ["dnevna", null] },
  { id: "b-veranda-2", vid: "balkonska", stena: "h", liniya: 9.785, c: 6.07, sh: 2.0, v: 2.2, sil: 0, mezhdu: ["dnevna", null] },
  { id: "p-dnevna-sever", vid: "prozorec", stena: "h", liniya: 5.425, c: 0.91, sh: 0.5, v: 2.2, sil: 0, mezhdu: ["dnevna", null] },
  { id: "p-dnevna-z1", vid: "prozorec", stena: "v", liniya: 0.085, c: 6.04, sh: 0.5, v: 2.2, sil: 0, mezhdu: ["dnevna", null] },
  { id: "p-dnevna-z2", vid: "prozorec", stena: "v", liniya: 0.085, c: 6.84, sh: 0.5, v: 2.2, sil: 0, mezhdu: ["dnevna", null] },
  { id: "p-dnevna-z3", vid: "prozorec", stena: "v", liniya: 0.085, c: 7.64, sh: 0.5, v: 2.2, sil: 0, mezhdu: ["dnevna", null] },
  { id: "p-kuhnya", vid: "prozorec", stena: "v", liniya: 8.465, c: 7.955, sh: 1.55, v: 1.3, sil: 1.0, mezhdu: ["dnevna", null] },
  { id: "p-spalnya1", vid: "prozorec", stena: "v", liniya: 1.895, c: 1.91, sh: 1.2, v: 1.3, sil: 0.9, mezhdu: ["spalnya1", null] },
  { id: "p-spalnya2", vid: "prozorec", stena: "v", liniya: 8.465, c: 1.91, sh: 1.2, v: 1.3, sil: 0.9, mezhdu: ["spalnya2", null] },
  { id: "p-banya", vid: "prozorec", stena: "v", liniya: 8.465, c: 4.92, sh: 0.6, v: 0.6, sil: 1.5, mezhdu: ["banya", null] },
];

// Отворите в изкривения план. Прозорецът над мивката остава на същото място
// спрямо южната стена (кухнята се реди от юг), затова той се мести с нея.
export const OTVORI: Otvor[] = OTVORI_IZHOD.map((o) => {
  const liniya = o.stena === "h" ? Y(o.liniya) : X(o.liniya);
  let c = o.stena === "h" ? X(o.c) : Y(o.c);
  if (o.id === "p-kuhnya") c = Math.round((Y(9.7) - (9.7 - o.c)) * 1000) / 1000;
  return { ...o, liniya, c };
});

const m = (v: number) => `${v.toFixed(2).replace(".", ",")} м`;
// Котите отвън (основните размери), в метри.
export const KOTI_KASHTA: { id: string; a: [number, number]; b: [number, number]; tekst: string }[] = [
  { id: "k-gore", a: [X(1.81), -0.35], b: [KASHTA.x1, -0.35], tekst: m(KASHTA.x1 - X(1.81)) },
  { id: "k-dyasno", a: [KASHTA.x1 + 0.45, 0], b: [KASHTA.x1 + 0.45, KASHTA.y1], tekst: m(KASHTA.y1) },
  { id: "k-dolu", a: [0, VERANDA_R.y1 + 0.38], b: [KASHTA.x1, VERANDA_R.y1 + 0.38], tekst: m(KASHTA.x1) },
];

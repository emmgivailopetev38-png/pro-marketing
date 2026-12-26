/* Един примерен ден на 3 обекта, 10:00–20:00. Всички числа на страницата се смятат от този масив
   (виж smetki.ts). Парите са в центове, за да излизат сборовете точно. */

export const PARVI_CHAS = 10;
export const CHASOVE = [10, 11, 12, 13, 14, 15, 16, 17, 18, 19] as const;

export type ObektId = "bazar" | "magazin" | "karavana";
export type VidKamera = "prohod" | "vhod" | "kasa" | "zala";

export interface Kamera {
  id: string;
  ime: string;
  vid: VidKamera;
}

export interface Chas {
  minali: number;
  /** Спрели пред щанда или влезли в магазина. */
  spreli: number;
  belejki: number;
  /** Оборот, центове. */
  oborot: number;
  /** От него платено в брой, центове. */
  vBroi: number;
  /** Най-дългата опашка в часа и минутата, в която е станала. */
  opashka: number;
  opashkaMin: number;
}

export interface Obekt {
  id: ObektId;
  ime: string;
  kratko: string;
  /** „спрели“ за щанд и каравана, „влезли“ за магазин. */
  spreliDuma: string;
  kameri: Kamera[];
  chasove: Chas[];
  /** Преброеното в брой от човека след затваряне, центове. */
  prebroeno: number;
}

type Red = [minali: number, spreli: number, belejki: number, oborot: number, vBroi: number, opashka: number, opashkaMin: number];
const chasove = (r: Red[]): Chas[] =>
  r.map(([minali, spreli, belejki, oborot, vBroi, opashka, opashkaMin]) => ({ minali, spreli, belejki, oborot, vBroi, opashka, opashkaMin }));

export const OBEKTI: readonly Obekt[] = [
  {
    id: "bazar",
    ime: "Щанд на коледния базар",
    kratko: "Базарът",
    spreliDuma: "спрели",
    kameri: [
      { id: "bazar-shtand", ime: "Пред щанда", vid: "prohod" },
      { id: "bazar-kasa", ime: "Каса", vid: "kasa" },
    ],
    chasove: chasove([
      [64, 11, 5, 4130, 2380, 1, 41],
      [88, 17, 8, 6875, 4115, 2, 26],
      [121, 26, 13, 11720, 6640, 3, 47],
      [143, 34, 18, 17140, 9285, 3, 12],
      [137, 31, 15, 13985, 8120, 3, 33],
      [158, 37, 19, 17610, 9945, 3, 38],
      [196, 52, 28, 26845, 14370, 4, 52],
      [243, 71, 39, 39130, 20815, 5, 34],
      [261, 78, 43, 43860, 23490, 6, 21],
      [187, 49, 26, 25415, 13760, 4, 8],
    ]),
    prebroeno: 112920,
  },
  {
    id: "magazin",
    ime: "Магазин в центъра",
    kratko: "Магазинът",
    spreliDuma: "влезли",
    kameri: [
      { id: "magazin-vhod", ime: "Вход", vid: "vhod" },
      { id: "magazin-zala", ime: "Зала", vid: "zala" },
      { id: "magazin-kasa", ime: "Каса", vid: "kasa" },
    ],
    chasove: chasove([
      [83, 9, 4, 6180, 1845, 1, 37],
      [97, 13, 7, 11290, 3560, 1, 22],
      [112, 17, 9, 15435, 4715, 2, 44],
      [126, 22, 12, 21860, 6390, 3, 16],
      [104, 16, 8, 13325, 3870, 2, 29],
      [118, 19, 10, 17940, 5225, 2, 51],
      [139, 27, 15, 26475, 7980, 3, 40],
      [162, 34, 19, 34710, 9635, 4, 27],
      [148, 31, 18, 31245, 8860, 4, 13],
      [91, 18, 9, 15190, 4105, 3, 5],
    ]),
    prebroeno: 54945,
  },
  {
    id: "karavana",
    ime: "Каравана",
    kratko: "Караваната",
    spreliDuma: "спрели",
    kameri: [
      { id: "karavana-opashka", ime: "Опашка", vid: "prohod" },
      { id: "karavana-kasa", ime: "Каса", vid: "kasa" },
    ],
    chasove: chasove([
      [22, 3, 3, 1740, 1160, 1, 48],
      [41, 9, 8, 4935, 2870, 2, 53],
      [96, 31, 27, 17855, 9940, 5, 39],
      [118, 42, 38, 25390, 13725, 7, 18],
      [63, 17, 15, 9680, 5415, 3, 6],
      [48, 11, 10, 6125, 3390, 2, 31],
      [57, 15, 13, 8470, 4650, 3, 44],
      [74, 21, 18, 12215, 6780, 3, 36],
      [69, 19, 17, 11360, 6235, 4, 25],
      [38, 8, 7, 4315, 2490, 2, 11],
    ]),
    prebroeno: 56655,
  },
];

export const PRAG_NACHALO = 6;
export const PRAG_MIN = 3;
export const PRAG_MAX = 7;

/** Какво има на рисувания кадър към събитие или запис от касата. */
export interface KadarOpis {
  kamera: string;
  opashka: number;
  minavat?: number;
  rabotnik?: boolean;
  chekmedje?: boolean;
  raft?: "pulen" | "prazen";
  bezVrazka?: boolean;
  maneken?: "sgreshen" | "popraven";
}

export type VidZapis = "belejka" | "chekmedje" | "storno";
export interface Zapis {
  id: string;
  obekt: ObektId;
  chas: string;
  vid: VidZapis;
  /** Центове; за чекмедже без бележка няма сума. */
  suma: number | null;
  chovek: boolean;
  /** Ако за записа има и събитие в „Какво стана“. */
  sabitie?: string;
}

/** Извадка от записите на касовия апарат, сложени до кадъра от камерата в същата секунда. */
export const ZAPISI: readonly Zapis[] = [
  { id: "b1", obekt: "bazar", chas: "18:03", vid: "belejka", suma: 1240, chovek: true },
  { id: "b2", obekt: "bazar", chas: "18:05", vid: "belejka", suma: 785, chovek: true },
  { id: "b3", obekt: "bazar", chas: "18:06", vid: "belejka", suma: 2310, chovek: true },
  { id: "b4", obekt: "bazar", chas: "18:08", vid: "belejka", suma: 460, chovek: true },
  { id: "b5", obekt: "bazar", chas: "18:09", vid: "belejka", suma: 1595, chovek: true },
  { id: "m1", obekt: "magazin", chas: "14:11", vid: "belejka", suma: 1890, chovek: true },
  { id: "m2", obekt: "magazin", chas: "14:19", vid: "belejka", suma: 745, chovek: true },
  { id: "m3", obekt: "magazin", chas: "14:26", vid: "belejka", suma: 2635, chovek: true },
  { id: "m4", obekt: "magazin", chas: "14:32", vid: "chekmedje", suma: null, chovek: false, sabitie: "chekmedje" },
  { id: "m5", obekt: "magazin", chas: "14:41", vid: "belejka", suma: 1120, chovek: true },
  { id: "k1", obekt: "karavana", chas: "16:38", vid: "belejka", suma: 590, chovek: true },
  { id: "k2", obekt: "karavana", chas: "16:42", vid: "belejka", suma: 680, chovek: true },
  { id: "k3", obekt: "karavana", chas: "16:47", vid: "storno", suma: -680, chovek: false, sabitie: "storno" },
  { id: "k4", obekt: "karavana", chas: "16:51", vid: "belejka", suma: 915, chovek: true },
  { id: "k5", obekt: "karavana", chas: "16:56", vid: "belejka", suma: 430, chovek: true },
];

export interface Sabitie {
  id: string;
  chas: string;
  obekt: ObektId;
  zaglavie: string;
  tekst: string;
  /** „proveri“ чака човек, „nared“ е приключено, „greshka“ е сбъркано от AI. */
  vid: "proveri" | "nared" | "greshka";
  kadar: KadarOpis;
}

/** Опашките не са тук: те се вадят от масива според прага, който човекът е избрал. */
export const SABITIA: readonly Sabitie[] = [
  {
    id: "maneken",
    chas: "10:24",
    obekt: "magazin",
    zaglavie: "AI преброи манекена за човек",
    tekst: "До рафта стои манекен с яке. Натисни веднъж и системата го запомня.",
    vid: "greshka",
    kadar: { kamera: "magazin-zala", opashka: 0, minavat: 2, maneken: "sgreshen" },
  },
  {
    id: "vrazka",
    chas: "11:15",
    obekt: "bazar",
    zaglavie: "Обектът беше без интернет 3 минути",
    tekst: "Броенето продължи на място. В 11:18 интернетът се върна и числата се догониха.",
    vid: "nared",
    kadar: { kamera: "bazar-shtand", opashka: 1, minavat: 3, bezVrazka: true },
  },
  {
    id: "raft",
    chas: "12:40",
    obekt: "magazin",
    zaglavie: "Средният рафт е празен",
    tekst: "Празен е от 12:31. Съобщението отиде до магазина.",
    vid: "nared",
    kadar: { kamera: "magazin-zala", opashka: 0, minavat: 2, raft: "prazen", maneken: "popraven" },
  },
  {
    id: "zareden",
    chas: "13:02",
    obekt: "magazin",
    zaglavie: "Рафтът пак е пълен",
    tekst: "Заредиха го 22 минути след съобщението.",
    vid: "nared",
    kadar: { kamera: "magazin-zala", opashka: 0, minavat: 3, raft: "pulen", maneken: "popraven" },
  },
  {
    id: "chekmedje",
    chas: "14:32",
    obekt: "magazin",
    zaglavie: "Чекмеджето е отворено без бележка",
    tekst: "Пред касата няма клиент. Може да е развалена банкнота, затова питай на място.",
    vid: "proveri",
    kadar: { kamera: "magazin-kasa", opashka: 0, chekmedje: true },
  },
  {
    id: "nikoi",
    chas: "15:50",
    obekt: "bazar",
    zaglavie: "Зад щанда няма никой от 6 минути",
    tekst: "През това време пред щанда са спрели 2 души. В 15:52 имаше човек на място.",
    vid: "nared",
    kadar: { kamera: "bazar-shtand", opashka: 2, minavat: 3, rabotnik: false },
  },
  {
    id: "storno",
    chas: "16:47",
    obekt: "karavana",
    zaglavie: "Сторно, след като клиентът си е тръгнал",
    tekst: "Бележката от 16:42 за 6,80 € е сторнирана 5 минути по-късно. Виж кадъра и питай каква е причината.",
    vid: "proveri",
    kadar: { kamera: "karavana-kasa", opashka: 0 },
  },
];

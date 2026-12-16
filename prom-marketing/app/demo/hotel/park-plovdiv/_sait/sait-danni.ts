/* Данните на демото на новия сайт. Всичко е от сегашния сайт на хотела (parkhotelplovdiv.com,
   прочетен 16.12.2026). Цените на менюто и масажите са истинските; цени на нощувка и зали няма
   на сайта им, затова тук ги няма. Сумите са в евроцентове, за да не се губи стотинка. */

export const SNIMKA = (ime: string) => `/demo/park-plovdiv/${ime}.jpg`;

/* ── Ресторант „Лаута“: обедното меню (пон–пет, 12:00–15:00, до изчерпване) ── */
export type GrupaMenu = "supi" | "salati" | "osnovni" | "deserti" | "hlyab";

export type Yastie = { id: string; ime: string; kolichestvo: string; centa: number; grupa: GrupaMenu };

export const GRUPI: { key: GrupaMenu; ime: string }[] = [
  { key: "supi", ime: "Супи" },
  { key: "salati", ime: "Салати" },
  { key: "osnovni", ime: "Основни" },
  { key: "deserti", ime: "Десерти" },
  { key: "hlyab", ime: "Хляб" },
];

export const MENU: Yastie[] = [
  { id: "tarator", ime: "Таратор", kolichestvo: "300 мл", centa: 230, grupa: "supi" },
  { id: "tarator-halba", ime: "Таратор в халба", kolichestvo: "500 мл", centa: 280, grupa: "supi" },
  { id: "tikvichki", ime: "Крем супа от тиквички", kolichestvo: "300 г", centa: 299, grupa: "supi" },
  { id: "topcheta", ime: "Супа топчета", kolichestvo: "300 г", centa: 350, grupa: "supi" },
  { id: "gracka", ime: "Гръцка салата", kolichestvo: "250 г", centa: 390, grupa: "salati" },
  { id: "rozov-domat", ime: "Салата с розов домат, печен патладжан и овче сирене", kolichestvo: "250 г", centa: 490, grupa: "salati" },
  { id: "musaka", ime: "Мусака", kolichestvo: "350 г", centa: 550, grupa: "osnovni" },
  { id: "pile-arabski", ime: "Пиле по арабски", kolichestvo: "350 г", centa: 590, grupa: "osnovni" },
  { id: "arabiata", ime: "Спагети арабиата", kolichestvo: "350 г", centa: 490, grupa: "osnovni" },
  { id: "kartofi-sirena", ime: "Картофи с 4 вида сирена", kolichestvo: "350 г", centa: 490, grupa: "osnovni" },
  { id: "kambala", ime: "Жълтопера камбала пане с картофена салата", kolichestvo: "350 г", centa: 690, grupa: "osnovni" },
  { id: "shishcheta", ime: "Пилешки шишчета с ориз", kolichestvo: "300 г", centa: 590, grupa: "osnovni" },
  { id: "pastarva", ime: "Пъстърва със зеленолистен микс", kolichestvo: "300 г", centa: 750, grupa: "osnovni" },
  { id: "selska-torta", ime: "Френска селска торта", kolichestvo: "250 г", centa: 350, grupa: "deserti" },
  { id: "palachinka", ime: "Палачинка със сладко или шоколад", kolichestvo: "200 г", centa: 350, grupa: "deserti" },
  { id: "nutela", ime: "Торта Нутела", kolichestvo: "250 г", centa: 490, grupa: "deserti" },
  { id: "hlyab", ime: "Домашен хляб", kolichestvo: "порция", centa: 150, grupa: "hlyab" },
];

/** Часовете за обедното меню: 12:00–14:45 през 15 минути (менюто е до 15:00). */
export const CHASOVE_OBYAD = ["12:00", "12:15", "12:30", "12:45", "13:00", "13:15", "13:30", "13:45", "14:00", "14:15", "14:30", "14:45"];

/* ── Релакс клуб: масажите (истинските цени от сайта) ── */
export type Masazh = { id: string; ime: string; minuti: number; centa: number };

export const MASAZHI: Masazh[] = [
  { id: "butikov", ime: "Бутиков масаж", minuti: 75, centa: 5800 },
  { id: "klasicheski", ime: "Класически масаж", minuti: 50, centa: 3800 },
  { id: "chastichen", ime: "Частичен масаж", minuti: 30, centa: 2200 },
  { id: "baliiski", ime: "Балийски масаж", minuti: 50, centa: 4200 },
  { id: "dalbokotakanen", ime: "Дълбокотъканен масаж", minuti: 45, centa: 4800 },
  { id: "aromaterapia", ime: "Ароматерапия", minuti: 50, centa: 4500 },
  { id: "med-zlato", ime: "„Мед и злато“", minuti: 60, centa: 6200 },
  { id: "hamam", ime: "Хамам масаж", minuti: 45, centa: 5000 },
];

/** Примерни свободни часове за масаж (в истинската система идват от графика на клуба). */
export const CHASOVE_MASAZH = ["10:00", "11:30", "14:00", "16:30", "18:00"];

/* ── Стаите (без цени на нощувка: на сайта им няма) ── */
export type Staya = { id: string; ime: string; snimka: string; kapacitet: string; maks: number; opisanie: string; udobstva: string[] };

export const STAI: Staya[] = [
  {
    id: "standart",
    ime: "Стандартна стая",
    snimka: SNIMKA("staya-standart"),
    kapacitet: "2 възрастни, най-много 3",
    maks: 3,
    opisanie: "Бароков стил и ортопедични матраци. Част от стаите са с тераса.",
    udobstva: ["кът с мека мебел и работно бюро", "Smart телевизор", "минибар и кана за топли напитки", "СПА турмалинов душ"],
  },
  {
    id: "deluks",
    ime: "Делукс стая",
    snimka: SNIMKA("staya-deluks"),
    kapacitet: "2 възрастни, най-много 3",
    maks: 3,
    opisanie: "Изцяло нов дизайн в сива гама. Част от стаите са с тераса.",
    udobstva: ["кът с мека мебел и работно бюро", "Smart телевизор", "личен сейф и климатик", "СПА турмалинов душ"],
  },
  {
    id: "junior",
    ime: "Джуниър суит",
    snimka: SNIMKA("staya-junior"),
    kapacitet: "2 възрастни, най-много 4",
    maks: 4,
    opisanie: "До 50 кв.м, всички с тераса. Удобен за семейства.",
    udobstva: ["слънчева дневна с мека мебел", "два LCD телевизора", "висок клас козметика", "разтегателен диван"],
  },
];

export const NOVA_GODINA = {
  dati: "29.12.2026 – 03.01.2027",
  vatre: [
    "вечеря на 31.12 в ресторант „Лаута“ с DJ парти и томбола",
    "закуска на блок маса и брънч на 01.01",
    "термалната зона на Релакс клуба и паркинг",
    "освобождаване на 01.01 до 15:00",
  ],
  ceni: [
    { staya: "Двойна стандартна, 3 дни", centa: 69600 },
    { staya: "Двойна делукс, 3 дни", centa: 71700 },
  ],
  belezhka: "С ДДС и туристически данък.",
};

export const ADRES = "Пловдив 4000, бул. „Санкт Петербург“ 38";

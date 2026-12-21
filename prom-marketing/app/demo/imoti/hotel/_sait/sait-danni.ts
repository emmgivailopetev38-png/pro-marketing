/* Данните на демото на новия сайт. Хотелът е измислен: менюто, масажите, стаите и цените са примерни.
   Сумите са в евроцентове, за да не се губи стотинка. */

export const SNIMKA = (ime: string) => `/demo/imoti-hotel/${ime}.jpg`;

/* ── Ресторант „Липите“: обедното меню (пон–пет, 12:00–15:00, до изчерпване) ── */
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
  { id: "tarator", ime: "Таратор", kolichestvo: "300 мл", centa: 250, grupa: "supi" },
    { id: "tikvichki", ime: "Крем супа от тиквички", kolichestvo: "300 г", centa: 320, grupa: "supi" },
  { id: "topcheta", ime: "Супа топчета", kolichestvo: "300 г", centa: 360, grupa: "supi" },
  { id: "gracka", ime: "Гръцка салата", kolichestvo: "250 г", centa: 420, grupa: "salati" },
  { id: "rozov-domat", ime: "Салата с домати и сирене", kolichestvo: "250 г", centa: 450, grupa: "salati" },
  { id: "musaka", ime: "Мусака", kolichestvo: "350 г", centa: 590, grupa: "osnovni" },
  { id: "pile-arabski", ime: "Пиле с ориз и зеленчуци", kolichestvo: "350 г", centa: 620, grupa: "osnovni" },
    { id: "kartofi-sirena", ime: "Печени картофи със сирене", kolichestvo: "350 г", centa: 480, grupa: "osnovni" },
  { id: "kambala", ime: "Риба на скара с картофена салата", kolichestvo: "350 г", centa: 720, grupa: "osnovni" },
  { id: "shishcheta", ime: "Пилешки шишчета", kolichestvo: "300 г", centa: 610, grupa: "osnovni" },
    { id: "selska-torta", ime: "Домашна торта", kolichestvo: "250 г", centa: 380, grupa: "deserti" },
  { id: "palachinka", ime: "Палачинка със сладко или шоколад", kolichestvo: "200 г", centa: 340, grupa: "deserti" },
  { id: "nutela", ime: "Шоколадова торта", kolichestvo: "250 г", centa: 450, grupa: "deserti" },
  { id: "hlyab", ime: "Домашен хляб", kolichestvo: "порция", centa: 160, grupa: "hlyab" },
];

/** Часовете за обедното меню: 12:00–14:45 през 15 минути (менюто е до 15:00). */
export const CHASOVE_OBYAD = ["12:00", "12:15", "12:30", "12:45", "13:00", "13:15", "13:30", "13:45", "14:00", "14:15", "14:30", "14:45"];

/* ── СПА зона: масажите (примерни цени) ── */
export type Masazh = { id: string; ime: string; minuti: number; centa: number };

export const MASAZHI: Masazh[] = [
  { id: "klasicheski", ime: "Класически масаж", minuti: 50, centa: 4000 },
  { id: "chastichen", ime: "Масаж на гръб", minuti: 30, centa: 2500 },
  { id: "aromaterapia", ime: "Ароматерапия", minuti: 50, centa: 4500 },
  { id: "dalbokotakanen", ime: "Дълбокотъканен масаж", minuti: 45, centa: 4800 },
  { id: "kamani", ime: "Масаж с топли камъни", minuti: 60, centa: 5500 },
  { id: "dvoen", ime: "Масаж за двама", minuti: 50, centa: 7800 },
];

/** Примерни свободни часове за масаж (в истинската система идват от графика на клуба). */
export const CHASOVE_MASAZH = ["10:00", "11:30", "14:00", "16:30", "18:00"];

/* ── Стаите (без цени на нощувка) ── */
export type Staya = { id: string; ime: string; snimka: string; kapacitet: string; maks: number; opisanie: string; udobstva: string[] };

export const STAI: Staya[] = [
  {
    id: "standart",
    ime: "Стандартна стая",
    snimka: SNIMKA("staya-standart"),
    kapacitet: "2 възрастни, най-много 3",
    maks: 3,
    opisanie: "Светла стая с ортопедичен матрак. Част от стаите са с тераса.",
    udobstva: ["кът с мека мебел и работно бюро", "Smart телевизор", "минибар и кана за топли напитки", "душ кабина"],
  },
  {
    id: "deluks",
    ime: "Делукс стая",
    snimka: SNIMKA("staya-deluks"),
    kapacitet: "2 възрастни, най-много 3",
    maks: 3,
    opisanie: "По-голяма стая с изглед към планината. Част от стаите са с тераса.",
    udobstva: ["кът с мека мебел и работно бюро", "Smart телевизор", "личен сейф и климатик", "вана или душ"],
  },
  {
    id: "junior",
    ime: "Джуниър суит",
    snimka: SNIMKA("staya-junior"),
    kapacitet: "2 възрастни, най-много 4",
    maks: 4,
    opisanie: "До 45 кв.м, всички с тераса. Удобен за семейства.",
    udobstva: ["дневна с мека мебел", "два телевизора", "козметика в банята", "разтегателен диван"],
  },
];

export const NOVA_GODINA = {
  dati: "29.12.2026 – 03.01.2027",
  vatre: [
    "вечеря на 31.12 в ресторанта с DJ парти",
    "закуска на блок маса и брънч на 01.01",
    "СПА зоната и паркинг",
    "освобождаване на 01.01 до 15:00",
  ],
  ceni: [
    { staya: "Двойна стандартна, 3 дни", centa: 64000 },
    { staya: "Двойна делукс, 3 дни", centa: 69000 },
  ],
  belezhka: "Примерни цени, с ДДС и туристически данък.",
};

export const ADRES = "ул. „Примерна“ 1 · адресът е примерен";

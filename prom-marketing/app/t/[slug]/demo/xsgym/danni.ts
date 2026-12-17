/* Демото за XS GYM (Русе). Всичко тук е примерно.
   SEDMICA е ЕДИНСТВЕНИЯТ масив, от който се смятат календарът, броячите и отчетът в понеделник:
   седмицата 04–10.01.2027 онлайн (рийлите от трите клипа и въпросите към асистента).
   KLIPOVE и RAZGOVOR са съдържанието на екраните (какво пише в клипа, какво пита човекът). */

export const ZALA = {
  ime: "XS GYM",
  adres: "ул. „Николаевска“ 12",
  grad: "Русе",
  chasove: "всеки ден от 06:30 до 23:00",
  moto: "TRAIN HARD. STAY STRONG.",
  ig: "@xsgym.ruse",
} as const;

export type KlipId = "sutrin" | "trenirovka" | "ured";
export type Kanal = "messenger" | "instagram" | "komentar";
export type Tema = "chas" | "multisport" | "cena" | "proba" | "trenior" | "parking" | "drugo";
export type KogaVika = "personalni" | "cena";
export type Ton = "energichno" | "spokoino";

export type Klip = {
  id: KlipId;
  ime: string;
  opisanie: string;
  korica: string;
  nadpisi: string[];
  tekst: string;
  heshtagove: string;
  den: number;
  chas: string;
};

/** Трите примерни клипа, които „пращате“ във Viber. Без истински видеа: CSS картинки. */
export const KLIPOVE: Klip[] = [
  {
    id: "sutrin",
    ime: "Сутрин в 06:30",
    opisanie: "Залата се отваря, първите загряват",
    korica: "ОТВОРЕНО ОТ 06:30",
    nadpisi: ["Русе, 06:30 сутринта", "Първите вече загряват", "Отворено всеки ден до 23:00"],
    tekst: "Русе още спи, а в XS GYM вече се тренира. Отворено е всеки ден от 06:30 до 23:00, на „Николаевска“ 12. Сутрин залата е твоя. 💪",
    heshtagove: "#Русе #РусеФитнес #XSGYM #сутрешнатренировка",
    den: 1,
    chas: "07:00",
  },
  {
    id: "trenirovka",
    ime: "Тренировка с щанга",
    opisanie: "Клек, серии, пот",
    korica: "ДЕН ЗА КРАКА",
    nadpisi: ["Клек с щанга", "4 серии по 8", "TRAIN HARD. STAY STRONG."],
    tekst: "Днес е ден за крака. 4 серии клек и после заслужена почивка. Кой идва довечера? 🔥 Отворено до 23:00, „Николаевска“ 12.",
    heshtagove: "#Русе #XSGYM #дензакрака #фитнес",
    den: 3,
    chas: "18:30",
  },
  {
    id: "ured",
    ime: "Новият уред",
    opisanie: "Първи поглед отблизо",
    korica: "НОВ УРЕД В ЗАЛАТА",
    nadpisi: ["Нов уред в XS GYM", "За гръб и рамене", "Пробвай го тази седмица"],
    tekst: "В залата има нов уред за гръб и рамене. Ела да го пробваш тази седмица. Работим и с MultiSport.",
    heshtagove: "#Русе #XSGYM #MultiSport #фитнесРусе",
    den: 5,
    chas: "10:00",
  },
];
export const klip = (id: KlipId) => KLIPOVE.find((k) => k.id === id)!;

/** Какво става с клипа, по 3 секунди на стъпка. */
export const ETAPI = ["Надписи на български", "Корица с едър текст", "Текст под поста и хаштагове", "В календара: Facebook + Instagram"];

export const DNI = ["Пн 04.01", "Вт 05.01", "Ср 06.01", "Чт 07.01", "Пт 08.01", "Сб 09.01", "Нд 10.01"];

export type Sabitie =
  | { tip: "reel"; id: string; den: number; chas: string; klip: KlipId; vidyali: number }
  | { tip: "vapros"; id: string; den: number; chas: string; kanal: Kanal; tema: Tema; proba?: boolean; nepoznat?: boolean };

const v = (id: string, den: number, chas: string, kanal: Kanal, tema: Tema, x: { proba?: boolean; nepoznat?: boolean } = {}): Sabitie => ({
  tip: "vapros",
  id,
  den,
  chas,
  kanal,
  tema,
  ...x,
});

/** Седмицата 04–10.01.2027 онлайн. Рийлите влизат в отчета само ако клипът им е пратен и одобрен в демото. */
export const SEDMICA: Sabitie[] = [
  { tip: "reel", id: "r1", den: 1, chas: "07:00", klip: "sutrin", vidyali: 1840 },
  { tip: "reel", id: "r2", den: 3, chas: "18:30", klip: "trenirovka", vidyali: 2310 },
  { tip: "reel", id: "r3", den: 5, chas: "10:00", klip: "ured", vidyali: 1560 },
  v("q1", 0, "07:12", "messenger", "chas"),
  v("q2", 0, "09:40", "instagram", "multisport"),
  v("q3", 0, "12:05", "komentar", "cena"),
  v("q4", 0, "19:22", "messenger", "parking", { nepoznat: true }),
  v("q5", 0, "23:41", "messenger", "proba", { proba: true }),
  v("q6", 1, "07:30", "komentar", "chas"),
  v("q7", 1, "08:15", "instagram", "cena"),
  v("q8", 1, "10:02", "messenger", "multisport"),
  v("q9", 1, "13:48", "instagram", "trenior"),
  v("q10", 1, "21:10", "messenger", "cena"),
  v("q11", 2, "06:50", "messenger", "chas"),
  v("q12", 2, "11:30", "komentar", "multisport"),
  v("q13", 2, "16:45", "instagram", "proba", { proba: true }),
  v("q14", 2, "20:05", "messenger", "cena"),
  v("q15", 2, "23:58", "instagram", "chas"),
  v("q16", 3, "08:20", "komentar", "cena"),
  v("q17", 3, "12:40", "messenger", "parking"),
  v("q18", 3, "18:55", "komentar", "chas"),
  v("q19", 3, "19:30", "instagram", "multisport"),
  v("q20", 3, "20:12", "messenger", "proba", { proba: true }),
  v("q21", 4, "07:05", "instagram", "cena"),
  v("q22", 4, "10:30", "messenger", "trenior"),
  v("q23", 4, "14:15", "komentar", "chas"),
  v("q24", 4, "17:50", "messenger", "drugo"),
  v("q25", 4, "22:47", "instagram", "cena"),
  v("q26", 5, "08:40", "messenger", "chas"),
  v("q27", 5, "10:35", "komentar", "multisport"),
  v("q28", 5, "11:20", "instagram", "proba", { proba: true }),
  v("q29", 5, "13:00", "komentar", "cena"),
  v("q30", 5, "15:42", "messenger", "proba"),
  v("q31", 6, "09:15", "instagram", "chas"),
  v("q32", 6, "10:50", "messenger", "multisport"),
  v("q33", 6, "12:30", "komentar", "cena"),
  v("q34", 6, "17:05", "instagram", "trenior"),
  v("q35", 6, "19:40", "messenger", "proba", { proba: true }),
  v("q36", 6, "23:20", "messenger", "chas"),
];

export const KANAL_IME: Record<Kanal, string> = { messenger: "Messenger", instagram: "Instagram", komentar: "Коментар във Facebook" };

/* Разговорите на екрана „Отговаря вместо Вас“: едно по едно, по 3–5 s. Отговорите са в двата тона. */
export type Replika = { koi: "klient" | "ai"; t: string | Record<Ton, string> };
export type Razgovor = {
  id: string;
  kanal: Kanal;
  chas: string;
  tema: Tema;
  repliki: Replika[];
  /** Отговорът, когато въпросът отива при Вас. */
  predava?: Record<Ton, string>;
  /** Асистентът не знае: картата за Вас, после отговорът му с Вашите думи ({otgovor}). */
  nepoznat?: Record<Ton, string>;
  /** Показва се само след като сте отговорили веднъж: вече знае. */
  posleNauchi?: boolean;
};

const PREDAVAM: Record<Ton, string> = {
  energichno: "Добър въпрос! Предавам го на собственика, той ще Ви пише лично.",
  spokoino: "Благодаря за въпроса. Предавам го на собственика на залата и той ще Ви отговори лично.",
};

export const RAZGOVOR: Razgovor[] = [
  {
    id: "a1",
    kanal: "messenger",
    chas: "07:12",
    tema: "chas",
    repliki: [
      { koi: "klient", t: "До колко сте отворени?" },
      {
        koi: "ai",
        t: {
          energichno: "Здравейте! Аз съм AI асистентът на XS GYM. Отворени сме всеки ден от 06:30 до 23:00. Чакаме Ви на „Николаевска“ 12! 💪",
          spokoino: "Здравейте! Аз съм AI асистентът на XS GYM. Залата работи всеки ден, и в събота и неделя, от 06:30 до 23:00. Намираме се на ул. „Николаевска“ 12, в центъра.",
        },
      },
    ],
  },
  {
    id: "a2",
    kanal: "instagram",
    chas: "09:40",
    tema: "multisport",
    repliki: [
      { koi: "klient", t: "Работите ли с MultiSport?" },
      {
        koi: "ai",
        t: {
          energichno: "Да! Работим с MultiSport. Носете картата и идвайте, отворено е до 23:00.",
          spokoino: "Да, работим с MultiSport. Носете картата и тренирате както обикновено. Отворено е всеки ден от 06:30 до 23:00.",
        },
      },
    ],
  },
  {
    id: "a3",
    kanal: "komentar",
    chas: "12:05",
    tema: "cena",
    repliki: [
      { koi: "klient", t: "Колко е месечната карта?" },
      {
        koi: "ai",
        t: {
          energichno: "Месечната карта е 60 €. Искате ли първо пробна тренировка? Пишете ни в съобщение!",
          spokoino: "Месечната карта е 60 €. Ако искате, елате първо на пробна тренировка. Пишете ни в съобщение и ще Ви запишем.",
        },
      },
    ],
    predava: PREDAVAM,
  },
  {
    id: "a4",
    kanal: "messenger",
    chas: "16:30",
    tema: "proba",
    repliki: [
      { koi: "klient", t: "Може ли пробна тренировка?" },
      {
        koi: "ai",
        t: {
          energichno: "Може, разбира се! Кога Ви е удобно: утре в 18:00 или в събота в 10:00?",
          spokoino: "Може. Кое Ви е по-удобно: утре в 18:00 или в събота в 10:00?",
        },
      },
      { koi: "klient", t: "Утре в 18:00." },
      {
        koi: "ai",
        t: {
          energichno: "Записах Ви за утре в 18:00 ✓ Носете удобни обувки, вода и кърпа. До утре!",
          spokoino: "Записах Ви за утре в 18:00. Носете удобни обувки, вода и кърпа. Сутринта ще Ви напомня.",
        },
      },
    ],
  },
  {
    id: "a5",
    kanal: "instagram",
    chas: "17:48",
    tema: "trenior",
    repliki: [{ koi: "klient", t: "Имате ли персонален треньор?" }],
    predava: PREDAVAM,
  },
  {
    id: "a6",
    kanal: "messenger",
    chas: "19:22",
    tema: "parking",
    repliki: [
      { koi: "klient", t: "Има ли паркинг наблизо?" },
      {
        koi: "ai",
        t: {
          energichno: "Не искам да Ви подведа. Питам собственика и Ви пиша веднага!",
          spokoino: "Не искам да Ви кажа нещо грешно. Питам собственика и Ви пиша веднага щом отговори.",
        },
      },
    ],
    nepoznat: {
      energichno: "Благодаря, че изчакахте! {otgovor}",
      spokoino: "Благодаря, че изчакахте. Собственикът казва: {otgovor}",
    },
  },
  {
    id: "a7",
    kanal: "instagram",
    chas: "21:05",
    tema: "parking",
    posleNauchi: true,
    repliki: [
      { koi: "klient", t: "Къде да паркирам, като дойда?" },
      {
        koi: "ai",
        t: {
          energichno: "Здравейте, тук е AI асистентът на XS GYM! {otgovor} Чакаме Ви! 💪",
          spokoino: "Здравейте, тук е AI асистентът на XS GYM. {otgovor} Ще се радваме да Ви видим.",
        },
      },
    ],
  },
];

/** Примерният отговор на собственика за паркинга (той го сменя в полето). */
export const PARKING_PRIMER = "Има платен паркинг на 2 минути от залата.";

/** Минути на собственика (примерно): одобрението на седмицата и всеки предаден въпрос. */
export const MIN_ODOBRENIE = 3;
export const MIN_PREDADEN = 2;

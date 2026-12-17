/* Всички данни на демото за Милен на едно място. Клиентите, имената, адресите и
   числата са ПРИМЕРНИ (написани от нас по думите от срещата). Истинските факти
   са само в „Това чухме от теб“. Всяко число в маршрутите, кухнята, сутрешното
   съобщение и отчета се смята от KLIENTI + промените от SABITIA и „Опитай сам“
   (функциите са в smetki.ts). */

export type Shofyor = "angel" | "hristo" | "dimo";
export type Dieta = "obshto" | "diabet" | "yazva" | "hipertonia";
export type Prichina = "pochinal" | "bolnica" | "gosti" | "premestil" | "kachestvo" | "drugo";
export type PredavaPri = "oplakvane" | "pochinal" | "alergia" | "nesiguren" | "chovek";

export const SHOFYORI: { id: Shofyor; ime: string; rayon: string }[] = [
  { id: "angel", ime: "Ангел", rayon: "Три чучура, Железник, Зора" },
  { id: "hristo", ime: "Христо", rayon: "центъра, Казански, бул. „Руски“" },
  { id: "dimo", ime: "Димо", rayon: "Самара, Аязмото, Опълченски" },
];
export const imeShofyor = (s: Shofyor) => SHOFYORI.find((x) => x.id === s)?.ime ?? "";

export const DIETI: { id: Dieta; ime: string }[] = [
  { id: "obshto", ime: "общо" },
  { id: "diabet", ime: "диабет" },
  { id: "yazva", ime: "язва/гастрит" },
  { id: "hipertonia", ime: "хипертония" },
];
export const imeDieta = (d: Dieta) => DIETI.find((x) => x.id === d)?.ime ?? "";

export type Klient = {
  id: string;
  ime: string;
  adres: string;
  shofyor: Shofyor;
  dieta: Dieta;
  belezhka?: string;
  /** Час на доставката днес, ако шофьорът вече я е отбелязал (моментът е 11:45). */
  dostaveno?: string;
};

/** Видимите клиенти (34 от 300). Останалите се броят в SKRITI (smetki.ts). */
export const KLIENTI: Klient[] = [
  { id: "penka", ime: "Пенка Д.", adres: "кв. Три чучура-север, бл. 14", shofyor: "angel", dieta: "obshto", belezhka: "без лук" },
  { id: "stoyan", ime: "Стоян К.", adres: "кв. Три чучура-юг, бл. 52", shofyor: "angel", dieta: "diabet" },
  { id: "vasilka", ime: "Василка М.", adres: "кв. Три чучура-юг, бл. 61", shofyor: "angel", dieta: "yazva" },
  { id: "ivanka", ime: "Иванка Б.", adres: "кв. Железник, бл. 3", shofyor: "angel", dieta: "hipertonia" },
  { id: "kolyo", ime: "Кольо Т.", adres: "кв. Железник, бл. 19", shofyor: "angel", dieta: "obshto", belezhka: "ключът е при съседката" },
  { id: "radka", ime: "Радка С.", adres: "кв. Зора, бл. 9", shofyor: "angel", dieta: "diabet" },
  { id: "zhelyazko", ime: "Желязко П.", adres: "кв. Железник, бл. 22", shofyor: "angel", dieta: "obshto", dostaveno: "11:31" },
  { id: "mara", ime: "Мара Ц.", adres: "кв. Железник, бл. 27", shofyor: "angel", dieta: "obshto", dostaveno: "11:44" },
  { id: "hristina", ime: "Христина Л.", adres: "кв. Зора, бл. 15", shofyor: "angel", dieta: "yazva" },
  { id: "dobri", ime: "Добри Ж.", adres: "кв. Зора, бл. 2", shofyor: "angel", dieta: "obshto" },
  { id: "ginka", ime: "Гинка А.", adres: "кв. Три чучура-север, бл. 30", shofyor: "angel", dieta: "diabet" },

  { id: "todor", ime: "Тодор Г.", adres: "ул. „Цар Симеон Велики“ 112", shofyor: "hristo", dieta: "hipertonia" },
  { id: "rayna", ime: "Райна П.", adres: "бул. „Руски“ 41", shofyor: "hristo", dieta: "obshto" },
  { id: "donka", ime: "Донка Х.", adres: "бул. „Руски“ 9", shofyor: "hristo", dieta: "diabet" },
  { id: "metodi", ime: "Методи В.", adres: "кв. Казански, бл. 6", shofyor: "hristo", dieta: "yazva", belezhka: "мелено" },
  { id: "zorka", ime: "Зорка Н.", adres: "ул. „Цар Симеон Велики“ 64", shofyor: "hristo", dieta: "obshto", belezhka: "без риба" },
  { id: "petko", ime: "Петко Р.", adres: "кв. Казански, бл. 11", shofyor: "hristo", dieta: "obshto" },
  { id: "slavka", ime: "Славка Ю.", adres: "ул. „Генерал Столетов“ 23", shofyor: "hristo", dieta: "diabet" },
  { id: "neno", ime: "Нено Д.", adres: "бул. „Руски“ 77", shofyor: "hristo", dieta: "obshto" },
  { id: "tsveta", ime: "Цвета К.", adres: "кв. Казански, бл. 2", shofyor: "hristo", dieta: "hipertonia" },
  { id: "yordan", ime: "Йордан Ш.", adres: "ул. „Цар Симеон Велики“ 38", shofyor: "hristo", dieta: "obshto" },
  { id: "ruzha", ime: "Ружа М.", adres: "ул. „Митрополит Методий Кусевич“ 17", shofyor: "hristo", dieta: "yazva", dostaveno: "11:40" },

  { id: "stefan", ime: "Стефан Н.", adres: "кв. Самара 3, бл. 31", shofyor: "dimo", dieta: "diabet", dostaveno: "11:42" },
  { id: "todorka", ime: "Тодорка В.", adres: "кв. Самара 2, бл. 8", shofyor: "dimo", dieta: "obshto", belezhka: "звънецът не работи, почукай" },
  { id: "mincho", ime: "Минчо Г.", adres: "кв. Аязмото, бл. 4", shofyor: "dimo", dieta: "obshto" },
  { id: "stanka", ime: "Станка Е.", adres: "кв. Опълченски, бл. 12", shofyor: "dimo", dieta: "yazva" },
  { id: "gocho", ime: "Гочо П.", adres: "кв. Самара 1, бл. 5", shofyor: "dimo", dieta: "hipertonia" },
  { id: "velika", ime: "Велика Р.", adres: "кв. Аязмото, бл. 10", shofyor: "dimo", dieta: "obshto", belezhka: "мелено" },
  { id: "iliya", ime: "Илия К.", adres: "кв. Опълченски, бл. 25", shofyor: "dimo", dieta: "diabet" },
  { id: "nedyalka", ime: "Недялка Т.", adres: "кв. Самара 3, бл. 40", shofyor: "dimo", dieta: "obshto" },
  { id: "atanas", ime: "Атанас Ц.", adres: "кв. Самара 3, бл. 27", shofyor: "dimo", dieta: "obshto", dostaveno: "11:35" },
  { id: "zdravka", ime: "Здравка Л.", adres: "кв. Опълченски, бл. 3", shofyor: "dimo", dieta: "yazva" },
  { id: "dimitrina", ime: "Димитрина Б.", adres: "кв. Аязмото, бл. 17", shofyor: "dimo", dieta: "diabet" },
];

/** Колко клиента кара всеки шофьор по диети в началото на деня (300 общо, неговото число). */
export const CEL: Record<Shofyor, Record<Dieta, number>> = {
  angel: { obshto: 65, diabet: 15, yazva: 12, hipertonia: 9 },
  hristo: { obshto: 62, diabet: 16, yazva: 11, hipertonia: 10 },
  dimo: { obshto: 65, diabet: 15, yazva: 11, hipertonia: 9 },
};

/** Бележките на невидимите клиенти. */
export const BELEZHKI_SKRITI: Record<string, number> = { "без лук": 1, "без риба": 1, мелено: 2 };

/** Днес е понеделник, 21.12 (денят на симулацията); утре е 22.12. */
export const DNES = 21;
export const UTRE = 22;

export type Promyana =
  | { vid: "otpisan"; klient: string; ot: number; prichina: Prichina }
  | { vid: "spira"; klient: string; ot: number; do: number; prichina: Prichina }
  | { vid: "nov"; klient: Klient; ot: number }
  | { vid: "premestvane"; klient: string; kam: Shofyor; adres: string; ot: number; do: number }
  | { vid: "belezhka"; klient: string; belezhka: string }
  | { vid: "adres"; klient: string; adres: string };

export type Replika = { ot: "ai" | "chovek"; t: string };

export type Sabitie = {
  id: string;
  chas: string;
  koi: string;
  replika: Replika[];
  promeni: Promyana[];
  /** Какво се смени, накратко (видимо до разговора). */
  rezultat: string[];
  predadeno?: { pri: PredavaPri; tekst: string };
  /** Връзка с друг екран (напр. часът от телефона на шофьора). */
  vrazka?: string;
  /** Грешката и как е хваната. */
  popravka?: string[];
  /** Ред в лентата „Какво стана“. */
  lenta: string;
};

/** Деветте обаждания от симулацията (част от 136-те за деня). */
export const SABITIA: Sabitie[] = [
  {
    id: "s1",
    chas: "06:40",
    koi: "дъщеря, от София",
    replika: [
      { ot: "chovek", t: "Обаждам се за баща ми, Тодор Г. Почина снощи." },
      { ot: "ai", t: "Много съжалявам. Спирам храната от днес, шофьорът няма да идва." },
      { ot: "chovek", t: "Добре. Благодаря ви." },
    ],
    promeni: [{ vid: "otpisan", klient: "todor", ot: DNES, prichina: "pochinal" }],
    rezultat: ["Тодор Г. отписан", "Христо −1, преди да тръгне", "Кухнята −1"],
    predadeno: { pri: "pochinal", tekst: "Предадено на теб: за сведение" },
    lenta: "Тодор Г. е отписан (починал). Маршрутът на Христо е с 1 по-малко още преди тръгване.",
  },
  {
    id: "s2",
    chas: "07:12",
    koi: "син",
    replika: [
      { ot: "chovek", t: "Мама утре влиза в болница. Три дни няма да е вкъщи." },
      { ot: "ai", t: "Разбрах. Спирам храната на Василка М. от 22 до 24 декември. От петък пак ли да идва?" },
      { ot: "chovek", t: "Да, от петък." },
    ],
    promeni: [{ vid: "spira", klient: "vasilka", ot: 22, do: 24, prichina: "bolnica" }],
    rezultat: ["Василка М. спира 22–24.12", "Ангел −1 за тези дни", "Кухнята −1"],
    lenta: "Василка М. спира 22–24.12 (болница), пак от петък.",
  },
  {
    id: "s3",
    chas: "07:55",
    koi: "снаха, нов клиент",
    replika: [
      { ot: "chovek", t: "Искам да запиша свекър ми. На 81 е, диабетик." },
      { ot: "ai", t: "Записвам го. Има ли алергии?" },
      { ot: "chovek", t: "Няма. Само риба не яде." },
      { ot: "ai", t: "Има ли ТЕЛК решение?" },
      { ot: "chovek", t: "Има, да." },
      { ot: "ai", t: "Готово. От утре храната е при него, шофьорът е Димо." },
    ],
    promeni: [
      {
        vid: "nov",
        ot: UTRE,
        klient: { id: "grudi", ime: "Груди С.", adres: "кв. Опълченски, бл. 8", shofyor: "dimo", dieta: "diabet", belezhka: "без риба" },
      },
    ],
    rezultat: ["Картон: диабет · без алергии · без риба · 81 г. · ТЕЛК", "Отстъпка: възраст и ТЕЛК", "Димо +1 от утре", "Кухнята: диабет +1"],
    lenta: "Нов клиент Груди С., 81 г., диабет. Влиза при Димо от утре.",
  },
  {
    id: "s4",
    chas: "08:30",
    koi: "дъщеря",
    replika: [
      { ot: "chovek", t: "Мама идва при мен в Железник до края на месеца. Може ли храната да е тук?" },
      { ot: "ai", t: "Може. Кажете ми адреса." },
      { ot: "chovek", t: "Железник, блок 41, вход Б." },
      { ot: "ai", t: "Записах. От утре до 31 декември храната на Райна П. е там." },
    ],
    promeni: [{ vid: "premestvane", klient: "rayna", kam: "angel", adres: "кв. Железник, бл. 41, вх. Б", ot: UTRE, do: 31 }],
    rezultat: ["Райна П.: от маршрута на Христо в този на Ангел", "До 31.12"],
    lenta: "Райна П. се мести в Железник до 31.12. Минава от Христо при Ангел.",
  },
  {
    id: "s5",
    chas: "10:05",
    koi: "клиентка",
    replika: [
      { ot: "chovek", t: "Може ли без лук? Не ми понася." },
      { ot: "ai", t: "Може. От утре храната ви е без лук." },
    ],
    promeni: [{ vid: "belezhka", klient: "slavka", belezhka: "без лук" }],
    rezultat: ["Бележка в картона на Славка Ю.", "Етикет в листа за кухнята: без лук"],
    lenta: "Славка Ю.: без лук. Бележката е и в листа за кухнята.",
  },
  {
    id: "s6",
    chas: "11:50",
    koi: "внук, от Варна",
    replika: [
      { ot: "chovek", t: "Доставихте ли на дядо днес? Не си вдига телефона." },
      { ot: "ai", t: "Да. Димо го остави в 11:42." },
      { ot: "chovek", t: "А, добре. Мерси." },
    ],
    promeni: [],
    rezultat: ["Часът е от телефона на Димо"],
    vrazka: "✓ Доставено · 11:42 · от телефона на Димо",
    lenta: "Внукът на Стефан Н. пита за доставката. Отговорът е часът от телефона на Димо.",
  },
  {
    id: "s7",
    chas: "12:30",
    koi: "клиентка",
    replika: [
      { ot: "chovek", t: "Вчерашната супа беше много солена." },
      { ot: "ai", t: "Съжалявам. Записах го и го предавам на Милен още сега." },
    ],
    promeni: [],
    rezultat: ["Сигнал за качеството в отчета"],
    predadeno: { pri: "oplakvane", tekst: "Предадено на теб: солена супа, Цвета К., маршрут на Христо" },
    lenta: "Оплакване: солена супа (Цвета К., хипертония). Влиза в отчета като сигнал.",
  },
  {
    id: "s8",
    chas: "13:20",
    koi: "шумна линия",
    replika: [
      { ot: "chovek", t: "…за Донка… новият адрес е Ботев… (шум)" },
      { ot: "ai", t: "Линията е лоша. Ботев 5 или 15?" },
      { ot: "chovek", t: "Пе… (шум) …сет!" },
      { ot: "ai", t: "Не чух номера. Милен ще ви върне обаждане." },
    ],
    promeni: [{ vid: "adres", klient: "donka", adres: "ул. „Христо Ботев“ 15" }],
    rezultat: ["Нищо не е записано наслуки"],
    predadeno: { pri: "nesiguren", tekst: "Предадено на теб: не разбрах номера" },
    popravka: ["Ти: поправи на 15", "Асистентът вече пита номера два пъти, когато линията е лоша."],
    lenta: "Донка Х., нов адрес: номерът не се чу. Предаден на теб, ти поправи на 15.",
  },
  {
    id: "s9",
    chas: "14:10",
    koi: "дъщеря, от Бургас",
    replika: [
      { ot: "chovek", t: "Идваме си за Коледа. Спрете на мама храната до края на месеца." },
      { ot: "ai", t: "Спирам я от 23 до 31 декември. От 1 януари пак ли?" },
      { ot: "chovek", t: "Да, да." },
    ],
    promeni: [{ vid: "spira", klient: "nedyalka", ot: 23, do: 31, prichina: "gosti" }],
    rezultat: ["Недялка Т. спира 23–31.12", "Кухнята −1 за тези дни", "Утре не се сменя"],
    lenta: "Недялка Т. спира 23–31.12 (гости за празниците).",
  },
];

export const OBAZHDANIA_DEN = 136;
/** Предадени на Милен днес извън показаните 9 (поискали човек). */
export const PREDADENI_DRUGI = 2;

/** „Опитай сам“: клиентите и къде отиват при „нов адрес“. */
export const OPITAI: { id: string; kam: Shofyor; adres: string }[] = [
  { id: "penka", kam: "dimo", adres: "кв. Самара 2, бл. 7" },
  { id: "metodi", kam: "angel", adres: "кв. Зора, бл. 3" },
  { id: "todorka", kam: "hristo", adres: "ул. „Цар Симеон Велики“ 60" },
  { id: "zorka", kam: "dimo", adres: "кв. Аязмото, бл. 12" },
];

export type OpitVid = "bolnica" | "adres" | "spira";
export const OPIT_VIDOVE: { id: OpitVid; ime: string }[] = [
  { id: "bolnica", ime: "в болница 3 дни" },
  { id: "adres", ime: "нов адрес" },
  { id: "spira", ime: "спира до края на месеца" },
];

/** Докъде са шофьорите в 11:45 (примерен момент), преди твоите натискания. */
export const DOSTAVENI_BAZA: Record<Shofyor, { broi: number; chas: string; kade: string }> = {
  angel: { broi: 52, chas: "11:44", kade: "кв. Железник, бл. 27" },
  hristo: { broi: 49, chas: "11:40", kade: "ул. „Митрополит Методий Кусевич“ 17" },
  dimo: { broi: 58, chas: "11:42", kade: "кв. Самара 3, бл. 31" },
};

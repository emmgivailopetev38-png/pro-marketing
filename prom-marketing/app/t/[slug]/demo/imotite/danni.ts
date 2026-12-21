/* Демото за „Всичко за имотите“ (Русе). Всичко тук е примерно.
   OBYAVI е ЕДИНСТВЕНИЯТ списък с обявите: от него се пълнят сайтът, постовете, запитванията и отчетът.
   SEDMICA е седмицата 04–10.01.2027: запитванията по обявите. Отчетът се смята само от тези два масива. */

export const FIRMA = {
  ime: "Всичко за имотите",
  grad: "Русе",
  sait: "vsichkozaimotite.bg",
} as const;

export type Sdelka = "prodazhba" | "naem";
export type Tip = "apartament" | "kashta" | "ofis" | "parcel";
export type ObyavaId = "o1" | "o2" | "o3" | "o4" | "o5" | "o6" | "o7" | "o8";

export type Obyava = {
  id: ObyavaId;
  zaglavie: string;
  tip: Tip;
  sdelka: Sdelka;
  kvartal: string;
  kvm: number;
  /** Примерна цена в евро (при наем: на месец). */
  cena: number;
  etaj?: string;
  /** Три неща, които сайтът и постът изваждат отпред. */
  plyusove: string[];
  /** Корицата на поста. */
  korica: string;
  /** Текстът под поста (с AI, одобрен от Вас). */
  post: string;
  /** Колко души видяха поста за седмицата (примерно). */
  vidyali: number;
  /** Нова обява, която „пращате“ в демото. Старите вече са в сайта. */
  nova: boolean;
  /** Цветът на рисунката. */
  ris: "grad" | "dvor" | "svetlo" | "ofis" | "pole";
};

export const OBYAVI: Obyava[] = [
  {
    id: "o1",
    zaglavie: "Двустаен в Центъра",
    tip: "apartament",
    sdelka: "prodazhba",
    kvartal: "Център",
    kvm: 68,
    cena: 98500,
    etaj: "4 от 6",
    plyusove: ["2 минути до „Александровска“", "Южно изложение", "Ремонтиран"],
    korica: "ДВУСТАЕН В ЦЕНТЪРА",
    post: "Двустаен в Центъра на Русе, 68 кв.м, ремонтиран, с южно изложение. На 2 минути от „Александровска“. Пишете ни за оглед.",
    vidyali: 2140,
    nova: true,
    ris: "grad",
  },
  {
    id: "o2",
    zaglavie: "Къща с двор",
    tip: "kashta",
    sdelka: "prodazhba",
    kvartal: "Средна кула",
    kvm: 140,
    cena: 165000,
    plyusove: ["Двор 450 кв.м", "Гараж", "Тихо място"],
    korica: "КЪЩА С ДВОР",
    post: "Къща с двор в Средна кула: 140 кв.м, двор 450 кв.м и гараж. Тихо място, на 10 минути от центъра. Пишете ни за оглед.",
    vidyali: 1780,
    nova: true,
    ris: "dvor",
  },
  {
    id: "o3",
    zaglavie: "Тристаен под наем",
    tip: "apartament",
    sdelka: "naem",
    kvartal: "Възраждане",
    kvm: 92,
    cena: 550,
    etaj: "2 от 8",
    plyusove: ["Обзаведен", "2 тераси", "До училище"],
    korica: "ТРИСТАЕН ПОД НАЕМ",
    post: "Тристаен под наем във „Възраждане“: 92 кв.м, обзаведен, с 2 тераси. До училище и спирка. Пишете ни за оглед.",
    vidyali: 1320,
    nova: true,
    ris: "svetlo",
  },
  {
    id: "o4",
    zaglavie: "Едностаен в Дружба 3",
    tip: "apartament",
    sdelka: "prodazhba",
    kvartal: "Дружба 3",
    kvm: 44,
    cena: 62000,
    etaj: "3 от 8",
    plyusove: ["Добър за инвестиция", "Нова дограма"],
    korica: "ЕДНОСТАЕН",
    post: "",
    vidyali: 0,
    nova: false,
    ris: "svetlo",
  },
  {
    id: "o5",
    zaglavie: "Офис в Центъра",
    tip: "ofis",
    sdelka: "naem",
    kvartal: "Център",
    kvm: 55,
    cena: 480,
    etaj: "1",
    plyusove: ["Витрина към улицата", "2 помещения"],
    korica: "ОФИС",
    post: "",
    vidyali: 0,
    nova: false,
    ris: "ofis",
  },
  {
    id: "o6",
    zaglavie: "Парцел в Николово",
    tip: "parcel",
    sdelka: "prodazhba",
    kvartal: "Николово",
    kvm: 900,
    cena: 38000,
    plyusove: ["Ток и вода до парцела", "Равен терен"],
    korica: "ПАРЦЕЛ",
    post: "",
    vidyali: 0,
    nova: false,
    ris: "pole",
  },
  {
    id: "o7",
    zaglavie: "Двустаен в Здравец",
    tip: "apartament",
    sdelka: "prodazhba",
    kvartal: "Здравец",
    kvm: 63,
    cena: 84900,
    etaj: "5 от 8",
    plyusove: ["Асансьор", "Изба"],
    korica: "ДВУСТАЕН",
    post: "",
    vidyali: 0,
    nova: false,
    ris: "grad",
  },
  {
    id: "o8",
    zaglavie: "Четиристаен в Чародейка",
    tip: "apartament",
    sdelka: "prodazhba",
    kvartal: "Чародейка",
    kvm: 118,
    cena: 139000,
    etaj: "6 от 6",
    plyusove: ["Гледка", "Паркомясто"],
    korica: "ЧЕТИРИСТАЕН",
    post: "",
    vidyali: 0,
    nova: false,
    ris: "dvor",
  },
];
export const obyava = (id: ObyavaId) => OBYAVI.find((o) => o.id === id)!;
export const NOVI = OBYAVI.filter((o) => o.nova);

export const TIP_IME: Record<Tip, string> = { apartament: "Апартамент", kashta: "Къща", ofis: "Офис", parcel: "Парцел" };

const chislo = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
export const cenaTekst = (o: Obyava) => (o.sdelka === "naem" ? `${chislo(o.cena)} €/мес.` : `${chislo(o.cena)} €`);
export { chislo };

/** Какво става с обявата, по 2,5 секунди на стъпка. */
export const ETAPI = [
  "Снимките подредени, най-хубавата отпред",
  "Текст на човешки език",
  "Своя страница в сайта Ви",
  "Пост във Facebook и Instagram",
  "В групите за имоти в Русе",
];

export type Kanal = "sait" | "messenger" | "instagram";
export type Ishod = "oglad" | "otgovor" | "predadeno";

export type Zapitvane = { id: string; den: number; chas: string; obyava: ObyavaId; kanal: Kanal; ishod: Ishod; nosht?: boolean };

const z = (id: string, den: number, chas: string, ob: ObyavaId, kanal: Kanal, ishod: Ishod, nosht = false): Zapitvane => ({ id, den, chas, obyava: ob, kanal, ishod, nosht });

/** Седмицата 04–10.01.2027. Запитванията за новите обяви влизат в отчета само ако обявата е пратена в демото. */
export const SEDMICA: Zapitvane[] = [
  z("z1", 0, "08:40", "o1", "messenger", "oglad"),
  z("z2", 0, "12:15", "o4", "sait", "otgovor"),
  z("z3", 0, "21:50", "o1", "sait", "otgovor", true),
  z("z4", 1, "09:05", "o2", "instagram", "oglad"),
  z("z5", 1, "13:30", "o3", "messenger", "oglad"),
  z("z6", 1, "22:40", "o2", "messenger", "predadeno", true),
  z("z7", 2, "10:10", "o7", "sait", "oglad"),
  z("z8", 2, "17:25", "o1", "instagram", "otgovor"),
  z("z9", 2, "19:45", "o3", "sait", "otgovor"),
  z("z10", 3, "08:55", "o5", "messenger", "predadeno"),
  z("z11", 3, "11:40", "o2", "sait", "oglad"),
  z("z12", 3, "23:15", "o3", "instagram", "oglad", true),
  z("z13", 4, "09:30", "o8", "sait", "otgovor"),
  z("z14", 4, "14:05", "o1", "messenger", "predadeno"),
  z("z15", 4, "18:20", "o6", "sait", "otgovor"),
  z("z16", 5, "10:45", "o3", "messenger", "oglad"),
  z("z17", 5, "12:30", "o2", "sait", "otgovor"),
  z("z18", 5, "16:50", "o1", "sait", "oglad"),
  z("z19", 6, "11:10", "o7", "instagram", "otgovor"),
  z("z20", 6, "20:35", "o2", "messenger", "oglad"),
];

export const KANAL_IME: Record<Kanal, string> = { sait: "От сайта", messenger: "Messenger", instagram: "Instagram" };

/** Кой записва огледите. Вие го сменяте в „Настройки“. */
export type Ogledi = "asistent" | "broker";

/* Разговорите на екрана „Купувачите“: един по един. */
export type Replika = { koi: "klient" | "ai"; t: string | Record<Ogledi, string> };
export type Razgovor = {
  id: string;
  kanal: Kanal;
  chas: string;
  obyava: ObyavaId;
  repliki: Replika[];
  /** Въпросът отива при брокера (цена, пазарлък). */
  predava?: boolean;
  /** Асистентът не знае: картата за Вас, после отговорът с Вашите думи ({otgovor}). */
  nepoznat?: boolean;
  /** Показва се само след като сте отговорили веднъж: вече знае. */
  posleNauchi?: boolean;
};

export const RAZGOVOR: Razgovor[] = [
  {
    id: "a1",
    kanal: "sait",
    chas: "21:50",
    obyava: "o1",
    repliki: [
      { koi: "klient", t: "Здравейте, двустайният в Центъра още ли е свободен?" },
      { koi: "ai", t: "Здравейте! Аз съм AI асистентът на „Всичко за имотите“. Да, свободен е. 68 кв.м на 4-ти етаж, ремонтиран, с южно изложение. Искате ли да го видите?" },
      { koi: "klient", t: "Да, може ли в събота?" },
      {
        koi: "ai",
        t: {
          asistent: "Може. В събота имаме свободно в 10:30 и в 14:00. Кое Ви е удобно?",
          broker: "Разбира се. Предавам на брокера и той ще Ви се обади утре сутринта за точния час.",
        },
      },
      {
        koi: "klient",
        t: { asistent: "В 10:30.", broker: "Добре, благодаря." },
      },
      {
        koi: "ai",
        t: {
          asistent: "Записах Ви за оглед в събота в 10:30 ✓ В петък вечерта ще Ви напомня с адреса.",
          broker: "Благодаря Ви! Брокерът вече има Вашия номер и въпроса Ви.",
        },
      },
    ],
  },
  {
    id: "a2",
    kanal: "messenger",
    chas: "22:40",
    obyava: "o2",
    repliki: [{ koi: "klient", t: "Колко е последната цена на къщата? Ако платя в брой?" }],
    predava: true,
  },
  {
    id: "a3",
    kanal: "instagram",
    chas: "23:15",
    obyava: "o1",
    repliki: [
      { koi: "klient", t: "Има ли паркомясто към апартамента в Центъра?" },
      { koi: "ai", t: "Не искам да Ви кажа нещо грешно. Питам брокера и Ви пиша веднага щом отговори." },
    ],
    nepoznat: true,
  },
  {
    id: "a4",
    kanal: "sait",
    chas: "09:05",
    obyava: "o3",
    repliki: [
      { koi: "klient", t: "Тристайният под наем позволява ли домашни любимци?" },
      { koi: "ai", t: "Здравейте! Аз съм AI асистентът на „Всичко за имотите“. Да, собственикът приема малко домашно животно. Искате ли да го видите тази седмица?" },
    ],
  },
  {
    id: "a5",
    kanal: "messenger",
    chas: "10:20",
    obyava: "o1",
    posleNauchi: true,
    repliki: [
      { koi: "klient", t: "Къде се паркира, ако взема двустайния в Центъра?" },
      { koi: "ai", t: "Здравейте, тук е AI асистентът на „Всичко за имотите“. {otgovor} Искате ли да го видите?" },
    ],
  },
];

/** Примерният отговор на брокера за паркомястото (Вие го сменяте в полето). */
export const PARKING_PRIMER = "Има място в двора на блока, само за живеещите.";

export const PREDAVAM = "Добър въпрос. Цената я обсъжда брокерът лично. Предавам му и той ще Ви се обади утре до обяд.";

/** Минути на брокера (примерно): одобрение на обява и всеки предаден въпрос. */
export const MIN_OBYAVA = 2;
export const MIN_PREDADEN = 3;
export const DNI = ["Пн 04.01", "Вт 05.01", "Ср 06.01", "Чт 07.01", "Пт 08.01", "Сб 09.01", "Нд 10.01"];

/** Адресът на страницата на всяка нова обява в сайта (латиница, за линка във Viber). */
export const PUT: Partial<Record<ObyavaId, string>> = { o1: "dvustaen-centar", o2: "kashta-sredna-kula", o3: "tristaen-naem-vazrazhdane" };

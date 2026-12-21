import type { Faza } from "./danni";

/* Рекламите, коментарите и отчетът. Всичко е примерно, по фаза.
   Целта е действие: регистриран обект (хотелите) или резервация (пътниците). */

export type StatusReklama = "aktivna" | "spryana" | "uchi";

export interface Reklama {
  id: string;
  ime: string;
  vid: "Видео" | "Пост" | "Карусел";
  auditoria: string;
  /** € за един резултат · примерно; null = още учи */
  evro: number | null;
  rezultat: number;
  status: StatusReklama;
  nai?: boolean;
  prichina?: string;
}

export const REKLAMI: Record<Faza, Reklama[]> = {
  b2b: [
    { id: "r1", ime: "Хотелът ти в планината", vid: "Видео", auditoria: "Хотели · B2B", evro: 9.85, rezultat: 14, status: "aktivna", nai: true },
    { id: "r2", ime: "Къща за гости до морето", vid: "Пост", auditoria: "Хотели · B2B", evro: 12.4, rezultat: 9, status: "aktivna" },
    { id: "r3", ime: "6 града, едно място", vid: "Карусел", auditoria: "Комбинирана", evro: 17.3, rezultat: 5, status: "aktivna" },
    {
      id: "r4",
      ime: "Вила с камина",
      vid: "Видео",
      auditoria: "Хотели · B2B",
      evro: 31.6,
      rezultat: 2,
      status: "spryana",
      prichina: "31,60 € за обект, 3 пъти над „Хотелът ти в планината“",
    },
    { id: "r5", ime: "Малките обекти", vid: "Пост", auditoria: "Комбинирана", evro: null, rezultat: 0, status: "uchi" },
  ],
  b2c: [
    { id: "r1", ime: "Уикенд в Банско", vid: "Видео", auditoria: "Пътници · B2C", evro: 4.85, rezultat: 31, status: "aktivna", nai: true },
    { id: "r2", ime: "Къща на 5 минути от плажа", vid: "Пост", auditoria: "Комбинирана", evro: 6.2, rezultat: 18, status: "aktivna" },
    { id: "r3", ime: "Нощувка в Стария град", vid: "Карусел", auditoria: "Пътници · B2C", evro: 8.9, rezultat: 9, status: "aktivna" },
    {
      id: "r4",
      ime: "Вила с камина",
      vid: "Видео",
      auditoria: "Пътници · B2C",
      evro: 19.4,
      rezultat: 2,
      status: "spryana",
      prichina: "19,40 € за резервация, 4 пъти над „Уикенд в Банско“",
    },
    { id: "r5", ime: "Изглед към Царевец", vid: "Пост", auditoria: "Комбинирана", evro: null, rezultat: 0, status: "uchi" },
  ],
};

/** Хванатата грешка: реклама, спряна преди пускане и пренаписана. */
export const HVANATA: Record<Faza, { staro: string; novo: string }> = {
  b2b: { staro: "Най-ниските цени в България. Регистрирай се сега!", novo: "Хотелите в твоя град, на едно място. Добави и своя обект." },
  b2c: { staro: "Най-ниските цени в България. Резервирай сега!", novo: "Места за нощувка в 6 града, на едно място. Избери по дата." },
};

export const HVANATA_PRICHINA =
  "„Най-ниските цени“ е обещание, което не можем да докажем. Правилата на Meta за реклами не го позволяват, а и хората не му вярват.";

export type Kak = "agent" | "ti";
export interface Sabitie {
  chas: string;
  kak: Kak;
  tekst: string;
  chaka?: boolean;
}

/** Лентата „Какво стана“: зависи от настройката за бюджета и от одобрението. */
export function kakvoStana(f: Faza, sam: boolean, odobreno: boolean): Sabitie[] {
  const r = REKLAMI[f];
  const nai = r.find((x) => x.nai)?.ime ?? "";
  const spryana = r.find((x) => x.status === "spryana");
  const mesti: Sabitie = sam
    ? { chas: "Чт 08:31", kak: "agent", tekst: `Премести 20 % от бюджета към „${nai}“. В рамките, които си му дал.` }
    : odobreno
      ? { chas: "Чт 08:31", kak: "agent", tekst: `Премести 20 % от бюджета към „${nai}“, след твоето „Одобри“.` }
      : { chas: "Чт 08:31", kak: "agent", tekst: `Предлага да премести 20 % от бюджета към „${nai}“.`, chaka: true };
  return [
    { chas: "Пн 09:12", kak: "agent", tekst: f === "b2b" ? "Пусна 5 реклами: 3 към хотелите и 2 комбинирани." : "Пусна 5 реклами: 3 към пътниците и 2 комбинирани." },
    { chas: "Пн 09:14", kak: "agent", tekst: "Спря „Най-ниските цени в България“ преди пускане и я пренаписа." },
    { chas: "Чт 08:30", kak: "agent", tekst: `Преглед на 3-ия ден. „${spryana?.ime ?? ""}“ е на пауза: ${spryana?.prichina ?? ""}.` },
    mesti,
    { chas: "Нд 08:30", kak: "agent", tekst: "Следващ преглед. Слабите спират, бюджетът отива към работещите." },
  ];
}

export interface Komentar {
  id: string;
  koi: string;
  kade: string;
  tekst: string;
  /** Езикът на чуждия коментар и на отговора */
  ezik?: "ro" | "el";
  prevod?: string;
  otgovor?: string;
  otgovorPrevod?: string;
  predadeno?: string;
}

export const KOMENTARI: Record<Faza, Komentar[]> = {
  b2b: [
    {
      id: "k1",
      koi: "Мария · къща за гости, Созопол",
      kade: "под поста за Созопол",
      tekst: "Как се добавят снимки на стаите?",
      otgovor: "Здравей, Мария! След регистрацията натискаш „Снимки“ и ги качваш от телефона. Всяка стая има свой албум.",
    },
    {
      id: "k2",
      koi: "Andrei · pensiune",
      kade: "под видеото за Банско",
      ezik: "ro",
      tekst: "Cum îmi adaug pensiunea pe platformă?",
      prevod: "Как да добавя пансиона си в платформата?",
      otgovor: "Bună, Andrei! Apasă „Înregistrează-ți proprietatea”, completează datele și adaugă pozele. Durează câteva minute.",
      otgovorPrevod: "Здравей, Андрей! Натисни „Регистрирай обекта си“, попълни данните и добави снимките. Отнема няколко минути.",
    },
    {
      id: "k3",
      koi: "Петър · хотел, Банско",
      kade: "под видеото за Банско",
      tekst: "Каква е комисионната ви?",
      otgovor: "Здравей, Петър! Благодаря за въпроса. Ще ти пишем лично.",
      predadeno: "Предадено на теб · въпрос за пари и условия",
    },
    {
      id: "k4",
      koi: "Галя · 3 апартамента, Пловдив",
      kade: "под поста за Пловдив",
      tekst: "Може ли среща? Искам да видя как работи, преди да ги кача.",
      otgovor: "Здравей, Галя! Предадох на екипа, ще се свържем с теб за час.",
      predadeno: "Предадено на теб · искане за среща",
    },
  ],
  b2c: [
    {
      id: "k1",
      koi: "Ивана",
      kade: "под поста за Созопол",
      tekst: "Има ли паркинг до къщата?",
      otgovor: "Здравей, Ивана! По данните на обекта има 2 места в двора. Виж всичко на страницата му.",
    },
    {
      id: "k2",
      koi: "Νίκος",
      kade: "под видеото за Банско",
      ezik: "el",
      tekst: "Υπάρχει ξενοδοχείο στο Μπάνσκο με πισίνα;",
      prevod: "Има ли хотел в Банско с басейн?",
      otgovor: "Γεια σου, Νίκο! Ναι, στο Μπάνσκο υπάρχουν 4 ξενοδοχεία με πισίνα. Δες τα στη σελίδα της πόλης.",
      otgovorPrevod: "Здравей, Никос! Да, в Банско има 4 хотела с басейн. Виж ги на страницата на града.",
    },
    {
      id: "k3",
      koi: "Стефан",
      kade: "под видеото за Боровец",
      tekst: "Платих, но още нямам потвърждение.",
      otgovor: "Здравей, Стефан! Ще ти пишем лично веднага.",
      predadeno: "Предадено на теб · резервация без потвърждение",
    },
    {
      id: "k4",
      koi: "Даниела · хотел, Несебър",
      kade: "под поста за Велико Търново",
      tekst: "Аз имам хотел. Как да вляза при вас?",
      otgovor: "Здравей, Даниела! Предадох на екипа, ще ти пишем лично.",
      predadeno: "Предадено на теб · собственик на хотел",
    },
  ],
};

/** Отчетът в понеделник. Сборът НЕ се пише на ръка: смята се от рекламите + органичното,
    а последният град взима остатъка, за да се събират градовете точно. */
interface OtchetDanni {
  glavno: string;
  /** резултати без реклама (постове и видеа) */
  organichno: number;
  /** най-силният пост без реклама и колко е донесъл (част от organichno) */
  post: string;
  postBroi: number;
  /** всички градове без последния; последният е остатъкът */
  gradove: { grad: string; n: number }[];
  posledenGrad: string;
  sledvashta: string;
}

const OTCHET_DANNI: Record<Faza, OtchetDanni> = {
  b2b: {
    glavno: "Нови регистрирани обекти",
    organichno: 7,
    post: "видеото „Така гостите намират хотела ти в планината“",
    postBroi: 6,
    gradove: [
      { grad: "Банско", n: 9 },
      { grad: "Созопол", n: 8 },
      { grad: "Пловдив", n: 7 },
      { grad: "Несебър", n: 6 },
      { grad: "Велико Търново", n: 4 },
    ],
    posledenGrad: "Боровец",
    sledvashta: "3 поста и 2 видеа за малките обекти в Несебър и Велико Търново. Нова реклама за вилите.",
  },
  b2c: {
    glavno: "Нови резервации",
    organichno: 4,
    post: "видеото „Уикенд в Банско“",
    postBroi: 3,
    gradove: [
      { grad: "Банско", n: 21 },
      { grad: "Созопол", n: 15 },
      { grad: "Пловдив", n: 11 },
      { grad: "Несебър", n: 8 },
      { grad: "Велико Търново", n: 6 },
    ],
    posledenGrad: "Боровец",
    sledvashta: "3 поста и 2 видеа за уикенди в планината. Нова реклама за Несебър.",
  },
};

export interface Otchet {
  glavno: string;
  broi: number;
  otReklami: number;
  organichno: number;
  post: string;
  gradove: { grad: string; n: number }[];
  sledvashta: string;
  nai: Reklama;
}

export function otchet(f: Faza): Otchet {
  const d = OTCHET_DANNI[f];
  const otReklami = REKLAMI[f].reduce((s, r) => s + r.rezultat, 0);
  const broi = otReklami + d.organichno;
  const dosega = d.gradove.reduce((s, g) => s + g.n, 0);
  const edinica = f === "b2b" ? (d.postBroi === 1 ? "регистрация" : "регистрации") : d.postBroi === 1 ? "резервация" : "резервации";
  const nai = REKLAMI[f].find((r) => r.nai) ?? REKLAMI[f][0];
  return {
    glavno: d.glavno,
    broi,
    otReklami,
    organichno: d.organichno,
    post: `${d.post} · ${d.postBroi} ${edinica} без реклама`,
    gradove: [...d.gradove, { grad: d.posledenGrad, n: Math.max(0, broi - dosega) }],
    sledvashta: d.sledvashta,
    nai,
  };
}

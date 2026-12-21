/* Всички ПРИМЕРНИ данни на страницата за Свилен (Езера и градини – СЕД) на едно място.
   Клиентите (Иван, Георги, Мария, Николай, Петър), цените и сроковете са измислени и страницата
   го казва до всяко число („примерно“). Истинските неща са само в „Това чухме от теб“ и в отзивите.
   Цените са в евро, без ДДС. Офертите взимат единичните цени от ЕДИН каталог (CENI), за да
   съвпадат с отчета за цените. */

export type Dejnost = "ezera" | "steni";

export const DEJNOSTI: Dejnost[] = ["ezera", "steni"];

/** Една услуга от отчета „Цените тази седмица“. */
export type Usluga = {
  id: string;
  ime: string;
  /** „м²“, „л. м“, „час“… */
  edinica: string;
  /** цената при Свилен, € без ДДС (примерна) */
  priTeb: number;
  /** средно при другите фирми, € без ДДС (примерна) */
  drugite: number;
  /** как са мръднали цените при другите за седмицата, в % */
  promyana: number;
};

export const CENI: Record<Dejnost, Usluga[]> = {
  ezera: [
    { id: "ezero", ime: "Изграждане на езеро", edinica: "м²", priTeb: 62, drugite: 58.4, promyana: 3 },
    { id: "ozelenyavane", ime: "Озеленяване", edinica: "м²", priTeb: 18.5, drugite: 21.2, promyana: 5 },
    { id: "polivane", ime: "Поливна система", edinica: "м²", priTeb: 12.5, drugite: 11.8, promyana: -2 },
    { id: "trava", ime: "Рулонна трева с полагане", edinica: "м²", priTeb: 9.8, drugite: 10.4, promyana: 1 },
    { id: "poddruzhka", ime: "Поддръжка на двор", edinica: "час", priTeb: 22, drugite: 24.5, promyana: 4 },
  ],
  steni: [
    { id: "stena", ime: "Подвижна стъклена стена", edinica: "м²", priTeb: 196, drugite: 214.5, promyana: 6 },
    { id: "relsa", ime: "Двойна алуминиева релса", edinica: "л. м", priTeb: 73.1, drugite: 69.9, promyana: -3 },
    { id: "staklo", ime: "Закалено стъкло 10 мм", edinica: "м²", priTeb: 58, drugite: 61.3, promyana: 2 },
    { id: "montazh", ime: "Монтаж", edinica: "л. м", priTeb: 90, drugite: 84, promyana: -1 },
    { id: "servis", ime: "Сервиз и смяна на уплътнения", edinica: "посещение", priTeb: 65, drugite: 72, promyana: 2 },
  ],
};

function cenaOtKatalog(d: Dejnost, id: string): number {
  const u = CENI[d].find((x) => x.id === id);
  if (!u) throw new Error(`Няма услуга ${id}`);
  return u.priTeb;
}

/** Ред от примерната оферта. */
export type RedOferta = {
  ime: string;
  kolichestvo: number;
  edinica: string;
  /** единична цена, € без ДДС */
  cena: number;
};

export type Oferta = {
  /** етикетът на превключвателя над офертата */
  prevk: string;
  /** името на клиента в бутона „Прати на … във Viber“ */
  klient: string;
  /** „Оферта за Иван · Русе“ */
  za: string;
  /** какво казва Свилен в гласовото */
  glas: string;
  /** колко е дълго гласовото */
  dalzhina: string;
  redove: RedOferta[];
  /** срокът за изпълнение в примерната оферта */
  srok: string;
  /** името на PDF файла в примера */
  pdf: string;
};

export const OFERTI: Record<Dejnost, Oferta> = {
  ezera: {
    prevk: "🌿 Езеро и градина",
    klient: "Иван",
    za: "Оферта за Иван · Русе",
    glas: "Оферта за Иван от Русе: езеро 20 квадрата с филтър и осветление, плюс поливна система за тревата отпред.",
    dalzhina: "0:09",
    redove: [
      { ime: "Изкоп и изграждане на езеро", kolichestvo: 20, edinica: "м²", cena: cenaOtKatalog("ezera", "ezero") },
      { ime: "EPDM фолио 1 мм с геотекстил", kolichestvo: 42, edinica: "м²", cena: 17 },
      { ime: "Филтър и помпа до 15 000 л", kolichestvo: 1, edinica: "бр.", cena: 685.5 },
      { ime: "LED осветление за езеро, 4 лампи", kolichestvo: 1, edinica: "к-т", cena: 248.4 },
      { ime: "Камъни за брега с подреждане", kolichestvo: 3.5, edinica: "т", cena: 112 },
      { ime: "Поливна система за тревата отпред", kolichestvo: 85, edinica: "м²", cena: cenaOtKatalog("ezera", "polivane") },
    ],
    srok: "12 работни дни",
    pdf: "Оферта-Иван-Русе.pdf",
  },
  steni: {
    prevk: "🧱 Подвижна стена",
    klient: "Георги",
    za: "Оферта за Георги · ресторант · Русе",
    glas: "Оферта за Георги, ресторанта в Русе: подвижна стена за терасата, 6 метра, стъклени панели.",
    dalzhina: "0:07",
    redove: [
      { ime: "Подвижна стъклена стена, 6 × 2,4 м", kolichestvo: 14.4, edinica: "м²", cena: cenaOtKatalog("steni", "stena") },
      { ime: "Двойна алуминиева релса", kolichestvo: 6, edinica: "л. м", cena: cenaOtKatalog("steni", "relsa") },
      { ime: "Уплътнения и четки против вятър", kolichestvo: 1, edinica: "к-т", cena: 164.8 },
      { ime: "Дръжки и заключване", kolichestvo: 1, edinica: "к-т", cena: 126.5 },
      { ime: "Монтаж на място", kolichestvo: 6, edinica: "л. м", cena: cenaOtKatalog("steni", "montazh") },
    ],
    srok: "15 работни дни",
    pdf: "Оферта-Георги-Русе.pdf",
  },
};

export function sumaRed(r: RedOferta): number {
  return Math.round(r.kolichestvo * r.cena * 100) / 100;
}

export function obshto(o: Oferta): number {
  return Math.round(o.redove.reduce((s, r) => s + sumaRed(r) * 100, 0)) / 100;
}

const NBSP = " ";

/** 1240 → „1 240,00 €“ (с неразделящ интервал, еднакво на сървъра и в браузъра). */
export function evro(n: number): string {
  const [cqlo, drob] = (Math.round(n * 100) / 100).toFixed(2).split(".");
  const grupi = cqlo.replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);
  return `${grupi},${drob}${NBSP}€`;
}

/** 3.5 → „3,5“; 20 → „20“. */
export function chislo(n: number): string {
  return String(n).replace(".", ",");
}

/* ───────── сайтът с двата входа ───────── */

export type StranicaSait = {
  vhod: string;
  vhodPod: string;
  zaglavie: string;
  uslugi: { ime: string; pod: string }[];
};

export const SAIT: Record<Dejnost, StranicaSait> = {
  ezera: {
    vhod: "🌿 Езера, градини, поливни системи",
    vhodPod: "Езеро в двора, нова градина, поливане и поддръжка",
    zaglavie: "Езера и градини",
    uslugi: [
      { ime: "Езера и водни площи", pod: "с филтър и осветление" },
      { ime: "Градини и озеленяване", pod: "тревни площи и дървета" },
      { ime: "Поливни системи и поддръжка", pod: "автоматично поливане, грижа през сезона" },
    ],
  },
  steni: {
    vhod: "🧱 Подвижни стени",
    vhodPod: "Стъклени стени за тераси на заведения и къщи",
    zaglavie: "Подвижни стени",
    uslugi: [
      { ime: "Подвижни стени за тераси", pod: "за заведения и къщи" },
      { ime: "Плъзгащи стъклени панели", pod: "закалено стъкло, алуминиеви релси" },
      { ime: "Монтаж и сервиз", pod: "мерим на място и монтираме" },
    ],
  },
};

/* ───────── постът от снимката ───────── */

export const POST = {
  varianti: [
    "Ново езеро в двор в Русе: 14 квадрата, с филтър и лампи за вечерите. Камъните по брега са подредени един по един, а около тях вече растат папур и ириси. Пиши ни за оглед.",
    "Езеро от 14 квадрата в двор в Русе, с камъни по брега и вечерно осветление. Пиши ни за оглед.",
  ],
  /** какво е казал Свилен с гласово, за да се поправи */
  popravka: "по-кратко",
} as const;

/* ───────── коментарите и съобщенията ───────── */

export type Balon =
  | { ot: "klient"; ime: string; chas: string; tekst: string }
  | { ot: "ai"; chas: string; tekst: string };

export const MARIA: Balon[] = [
  { ot: "klient", ime: "Мария", chas: "10:13", tekst: "Колко струва малко езеро в двора?" },
  {
    ot: "ai",
    chas: "10:14",
    tekst: "Здравейте, тук е AI асистентът на „Езера и градини – СЕД“. Цената зависи от размера и мястото. Колко квадрата горе-долу искате и в кой град сте?",
  },
  { ot: "klient", ime: "Мария", chas: "10:16", tekst: "Около 10 квадрата, в Русе." },
  {
    ot: "ai",
    chas: "10:16",
    tekst: "Най-точно ще стане с оглед на място. Оставете телефон и Свилен ще ви се обади.",
  },
  { ot: "klient", ime: "Мария", chas: "10:17", tekst: "08X XXX XXXX" },
];

export const NIKOLAY: Balon[] = [
  { ot: "klient", ime: "Николай", chas: "15:41", tekst: "Правите ли басейни?" },
  {
    ot: "ai",
    chas: "15:41",
    tekst: "Здравейте, тук е AI асистентът на „Езера и градини – СЕД“. За басейните ще ви отговори Свилен, предадох му въпроса.",
  },
];

/* ───────── рекламите ───────── */

export const REKLAMI: { d: Dejnost; zaglavie: string; tekst: string; buton: string; zapitvane: string }[] = [
  {
    d: "ezera",
    zaglavie: "Езеро в двора до пролетта",
    tekst: "Езера и градини с поливна система, в Русе и района. Идваме на оглед.",
    buton: "📞 Обади се",
    zapitvane: "Иван, Русе · 08X XXX XXXX · иска езеро в двора",
  },
  {
    d: "steni",
    zaglavie: "Подвижна стена за терасата",
    tekst: "Стъклени подвижни стени за тераси на заведения и къщи. Идваме и мерим на място.",
    buton: "Поискай оферта",
    zapitvane: "Георги, ресторант в Русе · 08X XXX XXXX · стена за терасата",
  },
];

/* ───────── AI-ят на компютъра ───────── */

export const DEN: { chas: string; zadacha: string }[] = [
  { chas: "08:00", zadacha: "Отчетът за цените" },
  { chas: "10:00", zadacha: "Отговорите на съобщенията" },
  { chas: "12:00", zadacha: "Пост от вчерашния обект" },
  { chas: "17:00", zadacha: "Офертите за деня" },
];

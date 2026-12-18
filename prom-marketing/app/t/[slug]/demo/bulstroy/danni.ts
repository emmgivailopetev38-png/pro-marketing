/* Демото за „РУС БУЛСТРОЙ“ (Русе). Всичко тук е примерно: клиентите, цените, сградата, числата.
   USLUGI са цените, от които се смята всяка оферта. SEDMICA е седмицата 04–10.01.2027.
   APARTAMENTI е единственият списък на жилищата в новата сграда. Отчетът се смята само от тези масиви. */

export const FIRMA = {
  ime: "РУС БУЛСТРОЙ",
  grad: "Русе",
} as const;

export type UslugaId = "keremidi" | "nov" | "ploask";

export type RedCena = { ime: string; edinica: "кв.м" | "бр." | "курс"; cena: number; kolko: "plosht" | number };

export type Usluga = {
  id: UslugaId;
  ime: string;
  kratko: string;
  /** Примерна цена на кв.м, само за ориентира в сайта. */
  otKvm: number;
  doKvm: number;
  redove: RedCena[];
};

export const USLUGI: Usluga[] = [
  {
    id: "keremidi",
    ime: "Подмяна на керемиди",
    kratko: "Нови керемиди и фолио върху здравата конструкция",
    otKvm: 28,
    doKvm: 36,
    redove: [
      { ime: "Демонтаж на старите керемиди", edinica: "кв.м", cena: 4, kolko: "plosht" },
      { ime: "Хидроизолационно фолио", edinica: "кв.м", cena: 5, kolko: "plosht" },
      { ime: "Нови керемиди с монтаж", edinica: "кв.м", cena: 21, kolko: "plosht" },
      { ime: "Извозване на отпадъците", edinica: "курс", cena: 120, kolko: 1 },
    ],
  },
  {
    id: "nov",
    ime: "Нов покрив",
    kratko: "Конструкция, изолация и покритие наново",
    otKvm: 60,
    doKvm: 75,
    redove: [
      { ime: "Демонтаж на стария покрив", edinica: "кв.м", cena: 8, kolko: "plosht" },
      { ime: "Дървена конструкция", edinica: "кв.м", cena: 26, kolko: "plosht" },
      { ime: "Изолация и фолио", edinica: "кв.м", cena: 9, kolko: "plosht" },
      { ime: "Керемиди с монтаж", edinica: "кв.м", cena: 21, kolko: "plosht" },
      { ime: "Извозване на отпадъците", edinica: "курс", cena: 120, kolko: 2 },
    ],
  },
  {
    id: "ploask",
    ime: "Плосък покрив",
    kratko: "Хидроизолация на тераса или блок",
    otKvm: 18,
    doKvm: 24,
    redove: [
      { ime: "Почистване и грунд", edinica: "кв.м", cena: 4, kolko: "plosht" },
      { ime: "Хидроизолация на 2 пласта", edinica: "кв.м", cena: 15, kolko: "plosht" },
      { ime: "Извозване на отпадъците", edinica: "курс", cena: 120, kolko: 1 },
    ],
  },
];

/** Хванатата грешка: на снимката има 2 комина, а в запитването не са споменати. */
export const KOMINI: RedCena = { ime: "Обшивка на 2 комина (от снимката)", edinica: "бр.", cena: 90, kolko: 2 };

export const KLIENT = { ime: "Стефан", kvartal: "кв. Здравец", kashta: "къща на 2 етажа" } as const;
export const PLOSHT_NACHALO = 120;

export const usluga = (id: UslugaId) => USLUGI.find((u) => u.id === id)!;

/** Редовете на офертата: от цените на услугата, площта и хванатите комини. */
export function redoveOferta(id: UslugaId, plosht: number) {
  const u = usluga(id);
  const r = id === "ploask" ? u.redove : [...u.redove.slice(0, -1), KOMINI, u.redove[u.redove.length - 1]];
  return r.map((x) => {
    const kolichestvo = x.kolko === "plosht" ? plosht : x.kolko;
    return { ime: x.ime, edinica: x.edinica, kolichestvo, suma: kolichestvo * x.cena };
  });
}

export const obshto = (r: { suma: number }[]) => r.reduce((a, x) => a + x.suma, 0);

/* Поръчките в офиса: етапите и примерните поръчки отпреди. */
export const ETAPI_PORACHKA = ["Запитване", "Оглед", "Оферта", "Приета", "В работа", "Готово"] as const;
export type EtapPorachka = (typeof ETAPI_PORACHKA)[number];

export const SMS_ETAP: Record<EtapPorachka, string> = {
  Запитване: "Благодарим за запитването! Ще Ви се обадим днес.",
  Оглед: "Огледът е в четвъртък в 10:00. Идва майсторът.",
  Оферта: "Офертата Ви е готова, ето линка.",
  Приета: "Благодарим! Започваме в понеделник в 8:00.",
  "В работа": "Екипът е на обекта. Днес: демонтаж и фолио.",
  Готово: "Покривът е готов. Гаранционната карта е на имейла Ви.",
};

export type Porachka = { id: string; klient: string; kakvo: string; etap: EtapPorachka };

export const PORACHKI: Porachka[] = [
  { id: "p1", klient: "Мария · Дружба 3", kakvo: "Плосък покрив, 85 кв.м", etap: "В работа" },
  { id: "p2", klient: "Николай · Средна кула", kakvo: "Нов покрив, 140 кв.м", etap: "Оглед" },
  { id: "p3", klient: "Етажна собственост · Възраждане", kakvo: "Хидроизолация на блок", etap: "Оферта" },
  { id: "p4", klient: "Галя · Ялта", kakvo: "Подмяна на керемиди, 95 кв.м", etap: "Запитване" },
];

/* Новата сграда. Името, мястото и плановете са примерни. */
export type Status = "svoboden" | "rezerviran" | "prodaden";
export type Apartament = { id: string; etaj: number; nomer: number; stai: 1 | 2 | 3; kvm: number; izlozhenie: string; status: Status };

const PLAN: { stai: 1 | 2 | 3; kvm: number; izlozhenie: string }[] = [
  { stai: 1, kvm: 48, izlozhenie: "изток" },
  { stai: 2, kvm: 71, izlozhenie: "юг" },
  { stai: 3, kvm: 96, izlozhenie: "юг и запад" },
  { stai: 2, kvm: 68, izlozhenie: "север и изток" },
];

const ZAETI: Record<string, Status> = { "1-2": "prodaden", "1-3": "prodaden", "2-2": "rezerviran", "3-3": "prodaden", "4-1": "rezerviran", "2-1": "prodaden" };

export const APARTAMENTI: Apartament[] = [1, 2, 3, 4, 5].flatMap((etaj) =>
  PLAN.map((p, i) => ({ id: `${etaj}-${i + 1}`, etaj, nomer: (etaj - 1) * 4 + i + 1, ...p, status: ZAETI[`${etaj}-${i + 1}`] ?? "svoboden" })),
);

/** Примерна цена на кв.м, по-висока на горните етажи. */
export const cenaAp = (a: Apartament) => Math.round((a.kvm * (1290 + a.etaj * 30)) / 100) * 100;

/* Седмицата 04–10.01.2027: запитванията от сайта. Отчетът се смята оттук. */
export type Zapitvane = { id: string; kakvo: "pokriv" | "kompleks"; oferta: boolean; prieta: boolean; nosht: boolean };

export const SEDMICA: Zapitvane[] = [
  { id: "z1", kakvo: "pokriv", oferta: true, prieta: true, nosht: false },
  { id: "z2", kakvo: "pokriv", oferta: true, prieta: false, nosht: true },
  { id: "z3", kakvo: "pokriv", oferta: true, prieta: false, nosht: false },
  { id: "z4", kakvo: "pokriv", oferta: false, prieta: false, nosht: true },
  { id: "z5", kakvo: "pokriv", oferta: true, prieta: true, nosht: false },
  { id: "z6", kakvo: "kompleks", oferta: false, prieta: false, nosht: true },
  { id: "z7", kakvo: "kompleks", oferta: false, prieta: false, nosht: false },
  { id: "z8", kakvo: "kompleks", oferta: false, prieta: false, nosht: false },
];

/** Минути на Вас: одобрение на оферта и обаждане на купувач. */
export const MIN_ODOBRENIE = 2;
export const MIN_KUPUVACH = 10;

export const chislo = (n: number) => n.toLocaleString("bg-BG").replace(/ /g, " ");
export const evro = (n: number) => `${chislo(n)} €`;

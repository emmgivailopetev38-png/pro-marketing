/* Демото за детския център: ЕДИН масив ZAPISI (всички часове за седмицата 11–16.01.2027)
   и събитията на деня, които го пълнят. Броячите, графикът, „Сега опитайте Вие“,
   настройките и отчетът се смятат от него (smetki.ts). Всичко е примерно. */

export type SpecId = "ped1" | "ped2" | "psih" | "logo" | "karm" | "masazh" | "pluv";
export type UslugaId = "pediatar" | "psiholog" | "logoped" | "karmene" | "masazh" | "pluvane";
export type Iztochnik = "facebook" | "google" | "sait" | "viber" | "telefon" | "vie";

export type Zapis = {
  id: string;
  spec: SpecId;
  usluga: UslugaId;
  /** 0 = пн 11.01 … 5 = сб 16.01; 8 = вт 19.01 (следващата седмица). */
  den: number;
  chas: string;
  dalzh: number;
  dete: string;
  iztochnik: Iztochnik;
  status: "potvarden" | "chaka";
  novo?: boolean;
  belezhka?: string;
  otChakashti?: boolean;
  /** Отменен преди деня на симулацията. */
  otmenen?: boolean;
  /** Отменен по време на събитие с този номер. */
  otmenenPri?: number;
  /** Записан днес, в този час на симулацията. */
  zapisanoV?: string;
  /** Записан от събитие с този номер (вижда се, щом събитието свърши). */
  sabitie?: number;
  /** Записан от Вас в „Сега опитайте Вие“. */
  opit?: boolean;
};

export const DNI = [
  { i: 0, kratko: "пн 11.01", dalgo: "понеделник, 11.01" },
  { i: 1, kratko: "вт 12.01", dalgo: "вторник, 12.01" },
  { i: 2, kratko: "ср 13.01", dalgo: "сряда, 13.01" },
  { i: 3, kratko: "чт 14.01", dalgo: "четвъртък, 14.01" },
  { i: 4, kratko: "пт 15.01", dalgo: "петък, 15.01" },
  { i: 5, kratko: "сб 16.01", dalgo: "събота, 16.01" },
  { i: 8, kratko: "вт 19.01", dalgo: "вторник, 19.01" },
];
export const SEDMICA = [0, 1, 2, 3, 4, 5];
export const denKratko = (i: number) => DNI.find((d) => d.i === i)?.kratko ?? "";
export const denDalgo = (i: number) => DNI.find((d) => d.i === i)?.dalgo ?? "";

export type Specialist = { id: SpecId; ime: string; usluga: UslugaId; cvyat: string; rabota: Partial<Record<number, [string, string]>> };

const PN_PT = (ot: string, ido: string): Partial<Record<number, [string, string]>> => ({ 0: [ot, ido], 1: [ot, ido], 2: [ot, ido], 3: [ot, ido], 4: [ot, ido] });

export const SPECIALISTI: Specialist[] = [
  { id: "ped1", ime: "Педиатър · каб. 1", usluga: "pediatar", cvyat: "#3f6fc9", rabota: PN_PT("08:30", "12:30") },
  { id: "ped2", ime: "Педиатър · каб. 2", usluga: "pediatar", cvyat: "#2a5a9e", rabota: PN_PT("09:00", "13:00") },
  { id: "psih", ime: "Психолог", usluga: "psiholog", cvyat: "#8a4fa8", rabota: { 0: ["13:00", "18:00"], 2: ["13:00", "18:00"], 4: ["13:00", "18:00"] } },
  { id: "logo", ime: "Логопед", usluga: "logoped", cvyat: "#c0661c", rabota: { 0: ["12:00", "18:00"], 1: ["12:00", "18:00"], 3: ["12:00", "18:00"] } },
  { id: "karm", ime: "Кърмене и захранване", usluga: "karmene", cvyat: "#c2456f", rabota: PN_PT("08:30", "18:30") },
  { id: "masazh", ime: "Масаж и гимнастика", usluga: "masazh", cvyat: "#23866a", rabota: { 1: ["14:00", "18:30"], 3: ["14:00", "18:30"], 4: ["09:00", "12:30"] } },
  { id: "pluv", ime: "Плуване за бебета", usluga: "pluvane", cvyat: "#1b7ea6", rabota: { 2: ["16:00", "18:00"], 3: ["16:00", "18:00"], 4: ["16:00", "18:00"], 5: ["09:00", "12:00"] } },
];
export const spec = (id: SpecId) => SPECIALISTI.find((s) => s.id === id)!;

export const USLUGI: { id: UslugaId; ime: string; kratko: string; dalzh: number; specove: SpecId[] }[] = [
  { id: "pediatar", ime: "Преглед при педиатър", kratko: "Педиатър", dalzh: 30, specove: ["ped1", "ped2"] },
  { id: "karmene", ime: "Консултация за кърмене", kratko: "Кърмене", dalzh: 60, specove: ["karm"] },
  { id: "masazh", ime: "Масаж и гимнастика", kratko: "Масаж", dalzh: 30, specove: ["masazh"] },
  { id: "pluvane", ime: "Плуване за бебета", kratko: "Плуване", dalzh: 30, specove: ["pluv"] },
  { id: "logoped", ime: "Час при логопед", kratko: "Логопед", dalzh: 45, specove: ["logo"] },
  { id: "psiholog", ime: "Час при психолог", kratko: "Психолог", dalzh: 60, specove: ["psih"] },
];
export const usluga = (id: UslugaId) => USLUGI.find((u) => u.id === id)!;

/* Часовете, записани преди днешния ден. Знаци: c чака потвърждение · n ново семейство ·
   f от Facebook · x отменен · r отменен и запълнен от чакащите · e отменя се днес (събитие 3). */
const BAZA: Record<SpecId, Partial<Record<number, string>>> = {
  ped1: {
    0: "0830 0900 0930 1000 1030 1100 1130 1200",
    1: "0830 0900 0930c 1030 1100 1130 1200",
    2: "0830 0900 1000 1030n 1130 1200",
    3: "0830 0930 1000 1030 1100r 1200",
    4: "0900 0930 1000 1100 1130",
  },
  ped2: {
    0: "0900 1000 1030 1130 1200",
    1: "0900 0930 1000 1030c 1100 1130 1200 1230",
    2: "0900 0930 1030 1100 1200 1230",
    3: "0900 1000 1030x 1100 1130 1230",
    4: "0900 0930 1000 1030 1200",
  },
  psih: { 0: "1300 1400 1500n 1600 1700", 2: "1300 1500 1600 1700c", 4: "1300 1400 1600 1700" },
  logo: {
    0: "1200 1245 1330 1415 1500e 1545 1630",
    1: "1200 1245 1330r 1415 1500 1545c 1630 1715",
    3: "1200 1330 1415 1500 1545f 1630",
  },
  karm: {
    0: "0830 0930 1030 1130n 1330 1430",
    1: "0930 1030 1230 1430f",
    2: "0830 1030 1130r 1330 1530",
    3: "0930 1130 1430 1530n",
    4: "0830 1030 1230",
  },
  masazh: {
    1: "1400 1430 1500 1530 1600 1630 1730 1800",
    3: "1400 1430 1500f 1530 1600 1630 1700 1730c 1800",
    4: "0900 0930 1000 1030 1100 1130",
  },
  pluv: { 2: "1600 1630f 1730", 3: "1600 1700 1730", 4: "1630 1700 1730r", 5: "0900 0930f 1100 1130" },
};

const IMENA = ["Алекс", "Борис", "Яна", "Калоян", "Сара", "Мая", "Виктор", "Катя", "Стоян", "Даная", "Петра", "Крум", "Ралица", "Божидар", "Лили", "Йоана", "Огнян", "Симона", "Радо", "Зоя", "Самуил", "Кая", "Добри", "Аня", "Филип", "Елица", "Пламена", "Деян", "Ива", "Бояна", "Валя", "Тома", "Нора", "Велин", "Анелия", "Емилия", "Христо", "Весела", "Деница", "Здравко", "Марин", "Явор", "Таня", "Дамян", "Вяра", "Кирил", "Йоан", "Никол", "Стела", "Чавдар", "Цвета", "Боряна", "Камен", "Невена", "Пламен", "Румяна"];
const VAZRAST: Record<UslugaId, string[]> = {
  karmene: ["2 седм.", "5 седм.", "2 мес.", "3 седм.", "4 мес.", "6 седм.", "3 мес."],
  masazh: ["3 мес.", "5 мес.", "2 мес.", "7 мес.", "4 мес.", "6 мес."],
  pluvane: ["6 мес.", "8 мес.", "4 мес.", "10 мес.", "5 мес.", "7 мес."],
  pediatar: ["9 мес.", "2 г.", "1 г.", "5 г.", "6 мес.", "3 г.", "7 г.", "1 г. 6 мес."],
  psiholog: ["5 г.", "4 г.", "7 г.", "6 г.", "3 г."],
  logoped: ["4 г.", "5 г.", "6 г.", "3 г.", "7 г."],
};
const IZTOCHNICI: Iztochnik[] = ["sait", "telefon", "google", "viber", "sait", "facebook", "telefon"];

function razgarni(): Zapis[] {
  const out: Zapis[] = [];
  let g = 0;
  SPECIALISTI.forEach((s, si) => {
    const u = usluga(s.usluga);
    let n = 0;
    for (const [denS, red] of Object.entries(BAZA[s.id])) {
      const den = Number(denS);
      for (const tok of (red ?? "").split(" ")) {
        const chas = `${tok.slice(0, 2)}:${tok.slice(2, 4)}`;
        const z = tok.slice(4);
        const dete = (k: number) => {
          const i = g++;
          return `${IMENA[i % IMENA.length]}, ${VAZRAST[u.id][(i + k + Math.floor(i / IMENA.length)) % VAZRAST[u.id].length]}`;
        };
        const iztochnik: Iztochnik = z.includes("f") ? "facebook" : IZTOCHNICI[(n + si) % IZTOCHNICI.length];
        const id = `${s.id}-${den}-${tok.slice(0, 4)}`;
        const obsht = { spec: s.id, usluga: u.id, den, chas, dalzh: u.dalzh };
        if (z.includes("r") || z.includes("x")) {
          out.push({ ...obsht, id: `${id}-o`, dete: dete(n++), iztochnik, status: "potvarden", otmenen: true });
          if (z.includes("r")) out.push({ ...obsht, id, dete: dete(n++), iztochnik: "viber", status: "potvarden", otChakashti: true });
          continue;
        }
        out.push({
          ...obsht,
          id,
          dete: z.includes("e") ? "Ники, 5 г." : dete(n++),
          iztochnik,
          status: z.includes("c") ? "chaka" : "potvarden",
          novo: z.includes("n") || undefined,
          otmenenPri: z.includes("e") ? 2 : undefined,
        });
      }
    }
  });
  return out;
}

/* Записаните днес (пн 11.01): 8 от събитията и 15 между тях. */
const DNES: Zapis[] = [
  { id: "s1", sabitie: 0, zapisanoV: "07:10", spec: "pluv", usluga: "pluvane", den: 5, chas: "10:00", dalzh: 30, dete: "Вики, 5 мес.", iztochnik: "facebook", status: "potvarden" },
  { id: "s2", sabitie: 1, zapisanoV: "08:05", spec: "ped2", usluga: "pediatar", den: 0, chas: "09:30", dalzh: 30, dete: "Ема, 12 мес.", iztochnik: "google", status: "potvarden", belezhka: "Профилактичен преглед" },
  { id: "s3", sabitie: 2, zapisanoV: "09:44", spec: "logo", usluga: "logoped", den: 0, chas: "15:00", dalzh: 45, dete: "Мартин, 4 г.", iztochnik: "viber", status: "potvarden", otChakashti: true },
  { id: "s4", sabitie: 3, zapisanoV: "11:20", spec: "karm", usluga: "karmene", den: 0, chas: "16:30", dalzh: 60, dete: "Калина, 9 дни", iztochnik: "sait", status: "potvarden", novo: true, belezhka: "Детето е на 9 дни." },
  { id: "s5", sabitie: 4, zapisanoV: "13:00", spec: "ped1", usluga: "pediatar", den: 1, chas: "10:00", dalzh: 30, dete: "Боби, 2 г.", iztochnik: "telefon", status: "potvarden" },
  { id: "s6", sabitie: 5, zapisanoV: "18:45", spec: "masazh", usluga: "masazh", den: 1, chas: "17:00", dalzh: 30, dete: "Дара, 3 мес.", iztochnik: "facebook", status: "potvarden" },
  { id: "s7", sabitie: 6, zapisanoV: "18:46", spec: "masazh", usluga: "masazh", den: 8, chas: "17:00", dalzh: 30, dete: "Ясен, 4 мес.", iztochnik: "sait", status: "potvarden" },
  { id: "s8", sabitie: 7, zapisanoV: "21:40", spec: "psih", usluga: "psiholog", den: 2, chas: "14:00", dalzh: 60, dete: "Митко, 3 г.", iztochnik: "viber", status: "potvarden", novo: true, belezhka: "Адаптация в детската градина" },
  { id: "h1", zapisanoV: "07:42", spec: "ped2", usluga: "pediatar", den: 0, chas: "11:00", dalzh: 30, dete: "Ния, 2 г.", iztochnik: "google", status: "potvarden" },
  { id: "h2", zapisanoV: "08:31", spec: "karm", usluga: "karmene", den: 1, chas: "08:30", dalzh: 60, dete: "Ели, 6 седм.", iztochnik: "viber", status: "potvarden" },
  { id: "h3", zapisanoV: "09:12", spec: "logo", usluga: "logoped", den: 3, chas: "12:45", dalzh: 45, dete: "Дани, 5 г.", iztochnik: "sait", status: "potvarden" },
  { id: "h4", zapisanoV: "10:05", spec: "pluv", usluga: "pluvane", den: 2, chas: "17:00", dalzh: 30, dete: "Бела, 8 мес.", iztochnik: "facebook", status: "potvarden" },
  { id: "h5", zapisanoV: "10:48", spec: "ped1", usluga: "pediatar", den: 2, chas: "09:30", dalzh: 30, dete: "Крис, 3 г.", iztochnik: "google", status: "potvarden" },
  { id: "h6", zapisanoV: "12:15", spec: "psih", usluga: "psiholog", den: 4, chas: "15:00", dalzh: 60, dete: "Ясмина, 6 г.", iztochnik: "sait", status: "potvarden" },
  { id: "h7", zapisanoV: "14:30", spec: "karm", usluga: "karmene", den: 2, chas: "09:30", dalzh: 60, dete: "Лия, 4 седм.", iztochnik: "viber", status: "potvarden", novo: true },
  { id: "h8", zapisanoV: "15:55", spec: "ped2", usluga: "pediatar", den: 4, chas: "11:00", dalzh: 30, dete: "Сами, 9 мес.", iztochnik: "telefon", status: "potvarden" },
  { id: "h9", zapisanoV: "17:20", spec: "ped1", usluga: "pediatar", den: 4, chas: "08:30", dalzh: 30, dete: "Емил, 1 г.", iztochnik: "sait", status: "potvarden" },
  { id: "h10", zapisanoV: "18:58", spec: "pluv", usluga: "pluvane", den: 5, chas: "10:30", dalzh: 30, dete: "Мира, 6 мес.", iztochnik: "facebook", status: "potvarden" },
  { id: "h11", zapisanoV: "19:24", spec: "karm", usluga: "karmene", den: 3, chas: "08:30", dalzh: 60, dete: "Роси, 2 мес.", iztochnik: "sait", status: "potvarden" },
  { id: "h12", zapisanoV: "20:10", spec: "ped2", usluga: "pediatar", den: 2, chas: "10:00", dalzh: 30, dete: "Тони, 4 г.", iztochnik: "google", status: "potvarden" },
  { id: "h13", zapisanoV: "20:41", spec: "logo", usluga: "logoped", den: 3, chas: "17:15", dalzh: 45, dete: "Влади, 6 г.", iztochnik: "viber", status: "potvarden" },
  { id: "h14", zapisanoV: "21:05", spec: "ped1", usluga: "pediatar", den: 3, chas: "09:00", dalzh: 30, dete: "Ади, 1 г. 6 мес.", iztochnik: "sait", status: "potvarden" },
  { id: "h15", zapisanoV: "21:22", spec: "karm", usluga: "karmene", den: 4, chas: "09:30", dalzh: 60, dete: "Сиси, 5 седм.", iztochnik: "facebook", status: "potvarden", novo: true },
];

/** ЕДИНИЯТ масив: всичко, от което се смятат броячите, графикът и отчетът. */
export const ZAPISI: Zapis[] = [...razgarni(), ...DNES];

export const IZTOCHNIK_IME: Record<Iztochnik, string> = {
  facebook: "от Facebook",
  google: "от Google",
  sait: "от сайта",
  viber: "от Viber",
  telefon: "по телефона",
  vie: "Вашият опит",
};

/* Събитията на деня (уау-то). Редовете излизат един по един на телефона на родителя. */
export type RedTel = { vid: "izbor" | "sistema" | "roditel" | "greshka" | "info" | "butoni"; t: string };
export type Sabitie = {
  id: string;
  chas: string;
  /** Часът, в който събитието свършва (за записите между събитията). */
  do: string;
  tel: string;
  izt: string;
  redove: RedTel[];
  zapis?: string;
  /** Накрая на телефона идва потвърждението като съобщение. */
  potvarzhdenie?: boolean;
  red: string;
  etiket?: string;
};

export const SABITIA: Sabitie[] = [
  {
    id: "e1", chas: "07:10", do: "07:12", tel: "Facebook · Център „Ниш“", izt: "📣 Facebook пост „Плуване за бебета“", zapis: "s1", potvarzhdenie: true,
    redove: [
      { vid: "info", t: "Деси вижда поста и натиска „📅 Запишете час“." },
      { vid: "izbor", t: "Плуване за бебета" },
      { vid: "izbor", t: "събота, 16.01 · 10:00" },
      { vid: "izbor", t: "Вики, 5 мес." },
    ],
    red: "Деси записа Вики за плуване, сб 16.01 · 10:00. Дойде от поста във Facebook.",
  },
  {
    id: "e2", chas: "08:05", do: "08:07", tel: "Google · Център „Ниш“", izt: "🔎 от Google", zapis: "s2", potvarzhdenie: true,
    redove: [
      { vid: "izbor", t: "Преглед при педиатър" },
      { vid: "info", t: "Първият свободен час: днес 09:30, каб. 2" },
      { vid: "izbor", t: "Ема, 12 мес. · профилактичен преглед" },
    ],
    red: "Петър записа Ема за профилактичен преглед днес в 09:30. Системата му даде първия свободен час при педиатрите.",
  },
  {
    id: "e3", chas: "09:40", do: "09:44", tel: "Viber · Център „Ниш“", izt: "↩ отказ от напомнянето", zapis: "s3",
    redove: [
      { vid: "roditel", t: "Ина: Отменям часа днес в 15:00 при логопеда. Ники е с температура." },
      { vid: "sistema", t: "Часът в 15:00 се освободи. Пращам на първата от чакащите." },
      { vid: "sistema", t: "До Габи: „Освободи се час днес в 15:00 при логопеда. Искате ли го?“" },
      { vid: "roditel", t: "Габи: Даа, идваме! Благодаря 🙏" },
      { vid: "sistema", t: "Часът е зает пак ✓ Мартин, 4 г." },
    ],
    red: "Отменен час, запълнен за 4 минути. Никой не звъня.",
  },
  {
    id: "e4", chas: "11:20", do: "11:22", tel: "Сайтът · Център „Ниш“", izt: "🌐 от сайта", zapis: "s4", potvarzhdenie: true, etiket: "ново семейство",
    redove: [
      { vid: "izbor", t: "Консултация за кърмене" },
      { vid: "izbor", t: "днес · 16:30" },
      { vid: "izbor", t: "Калина, 9 дни" },
      { vid: "roditel", t: "Бележка от Лора: Детето е на 9 дни." },
    ],
    red: "Лора записа консултация за кърмене днес в 16:30. Бележката стои на часа и специалистът я вижда.",
  },
  {
    id: "e5", chas: "13:00", do: "13:03", tel: "Рецепцията · общ график", izt: "📞 по телефона", zapis: "s5",
    redove: [
      { vid: "info", t: "Баба Сийка звъни. Тя не ползва интернет." },
      { vid: "izbor", t: "Рецепцията: Преглед при педиатър · вт 12.01 · 10:00" },
      { vid: "izbor", t: "Боби, 2 г. · по телефона" },
      { vid: "sistema", t: "Записано в общия график ✓" },
    ],
    red: "Рецепцията записа Боби по телефона. Часът е в същия график, с етикет „по телефона“.",
  },
  {
    id: "e6", chas: "18:45", do: "18:45", tel: "Facebook · Център „Ниш“", izt: "📣 от Facebook", zapis: "s6", potvarzhdenie: true,
    redove: [
      { vid: "info", t: "Центърът е затворен от 18:30." },
      { vid: "izbor", t: "Масаж и гимнастика" },
      { vid: "izbor", t: "вторник, 12.01 · 17:00" },
      { vid: "izbor", t: "Дара, 3 мес." },
    ],
    red: "Центърът е затворен. Часът е записан: Мила записа масаж за Дара, вт 12.01 · 17:00.",
  },
  {
    id: "e7", chas: "18:45:02", do: "18:46", tel: "Сайтът · Център „Ниш“", izt: "🌐 от сайта, 2 секунди по-късно", zapis: "s7", potvarzhdenie: true,
    redove: [
      { vid: "izbor", t: "Николай натиска: Масаж и гимнастика · вт 12.01 · 17:00" },
      { vid: "greshka", t: "Този час току-що се зае. Ето следващите 3 свободни:" },
      { vid: "butoni", t: "пт 15.01 · 12:00|вт 19.01 · 16:30|вт 19.01 · 17:00" },
      { vid: "izbor", t: "Избира: вт 19.01 · 17:00 · Ясен, 4 мес." },
    ],
    red: "Двама натиснаха един и същи час за 2 секунди. Получи го първият, а вторият си избра друг. Двойно записване няма.",
  },
  {
    id: "e8", chas: "21:40", do: "21:41", tel: "Viber · Център „Ниш“", izt: "💬 от Viber", zapis: "s8", potvarzhdenie: true, etiket: "ново семейство",
    redove: [
      { vid: "info", t: "Рая и мъжът ѝ идват за пръв път." },
      { vid: "izbor", t: "Час при психолог · ср 13.01 · 14:00" },
      { vid: "izbor", t: "Митко, 3 г." },
      { vid: "roditel", t: "Бележка: Тръгна на градина и плаче всяка сутрин." },
    ],
    red: "Ново семейство: Рая записа Митко при психолога, ср 13.01 · 14:00.",
  },
  {
    id: "e9", chas: "20:00", do: "21:41", tel: "Viber · напомняне", izt: "⏰ напомнянията за утре",
    redove: [
      { vid: "sistema", t: "Утре в 10:00 Боби има час при педиатъра. Ще дойдете ли?" },
      { vid: "butoni", t: "✓ Потвърждавам|↻ Сменям" },
      { vid: "roditel", t: "Потвърждавам ✓" },
    ],
    red: "{napomnyania}",
  },
];

/** Въпрос, на който системата не отговаря: отива при рецепцията (ред в лентата). */
export const PRI_RECEPCIATA = {
  chas: "19:30",
  t: "Цвети пита във Viber: „Може ли да дойдем и с по-голямото дете?“ Системата не знае отговора и го остави при рецепцията за сутринта.",
};

export const CHAKASHTI = [
  { id: "w1", roditel: "Габи", dete: "Мартин, 4 г.", usluga: "logoped" as UslugaId, kakvo: "всеки следобед" },
  { id: "w2", roditel: "Вяра", dete: "Стефи, 7 мес.", usluga: "pluvane" as UslugaId, kakvo: "събота сутрин" },
  { id: "w3", roditel: "Христина", dete: "Иван, 5 г.", usluga: "psiholog" as UslugaId, kakvo: "след 16:00" },
  { id: "w4", roditel: "Поли", dete: "Лъчезар, 2 мес.", usluga: "masazh" as UslugaId, kakvo: "вторник или четвъртък" },
];

export type Post = { id: string; data: string; usluga: UslugaId; ikona: string; zaglavie: string; tekst: string; fon: string };

/** Януари: 2 поста седмично, вторник и четвъртък. Без медицински обещания. */
export const POSTOVE: Post[] = [
  { id: "p1", data: "вт 05.01", usluga: "pluvane", ikona: "🌊", fon: "#d8eef6", zaglavie: "Как изглежда часът по плуване", tekst: "Първия път повечето бебета гледат с огромни очи и пляскат по водата. Мама или татко са до тях през цялото време." },
  { id: "p2", data: "чт 07.01", usluga: "karmene", ikona: "🤱", fon: "#f8dfe7", zaglavie: "Как минава консултацията за кърмене", tekst: "Сядаме спокойно, с бебето. Гледаме как суче, питаме как минават нощите и заедно търсим удобна поза. Можете да дойдете и в първите дни." },
  { id: "p3", data: "вт 12.01", usluga: "psiholog", ikona: "🎒", fon: "#fdf0c4", zaglavie: "Готови за детската градина", tekst: "Първите седмици в градината са трудни и за детето, и за мама. Ако искате да поговорите, психологът ни ще Ви изслуша." },
  { id: "p4", data: "чт 14.01", usluga: "psiholog", ikona: "👶", fon: "#ece1f3", zaglavie: "Още едно дете в семейството", tekst: "Разговаряме с родителите как да подготвят батко или кака за бебето и как да минат първите седмици с две деца вкъщи." },
  { id: "p5", data: "вт 19.01", usluga: "masazh", ikona: "🤸", fon: "#dcefe6", zaglavie: "Масаж и гимнастика за бебета", tekst: "Топли ръце, бавни движения и много усмивки. Така изглежда един час при нашия кинезитерапевт." },
  { id: "p6", data: "чт 21.01", usluga: "logoped", ikona: "🗣", fon: "#fbe3cf", zaglavie: "Запознайте се с екипа: логопедът", tekst: "Първата среща е с игри и картинки. Детето играе, а мама или татко разказват." },
  { id: "p7", data: "вт 26.01", usluga: "karmene", ikona: "☕", fon: "#f8dfe7", zaglavie: "Среща за кърмещи майки в центъра", tekst: "Чай, бебета в скута и разговор с други майки. Елате с бебето, мястото е спокойно." },
  { id: "p8", data: "чт 28.01", usluga: "psiholog", ikona: "🎨", fon: "#ece1f3", zaglavie: "Първият час при психолога", tekst: "Детето рисува и играе, а Вие разказвате какво Ви тревожи. Първият час е за запознаване." },
];

/** Примерният телефон на рецепцията (истинският не се показва). */
export const RECEPCIA_TEL = "0882 000 000";

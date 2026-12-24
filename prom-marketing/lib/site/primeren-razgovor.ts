/* ---------------------------------------------------------------------------
   Сценариите за „Виж го с името на твоята фирма“ на началната (24.12.2026).

   Разговорите са ПРИМЕРНИ и така пише в рамката на телефона. Показват само
   неща, които агентите ни правят: вдигат, отговарят, записват час, отварят
   картон, пращат напомняне, известяват собственика. Клиентът е без фамилия.
   Агентът говори на „Вие“, плочките говорят на собственика на „ти“.
   {firma} се сменя с името, което посетителят е написал.
--------------------------------------------------------------------------- */

import type { DemoBransh } from "./priziv";

export type PlochkaVid = "karton" | "zapis" | "napomnyane" | "izvestie";

export type Replika = { koi: "agent" | "klient"; tekst: string };

export type Plochka = {
  vid: PlochkaVid;
  /** Какво е свършил агентът. */
  zaglavie: string;
  glavno: string;
  red: string;
  /** Коя реплика (от 0) я задейства. */
  ot: number;
};

export type Scenarii = {
  kanal: "obazhdane" | "chat";
  klient: string;
  /** „на салона“: влиза в поздрава, когато няма написано име. */
  bezImeNa: string;
  /** „Твоят салон“: стои горе в телефона, когато няма написано име. */
  bezIme: string;
  /** Примерът в полето. */
  primer: string;
  repliki: Replika[];
  plochki: Plochka[];
};

export const PRIMEREN_NADPIS = "Примерен разговор с AI. Имената и часовете са измислени.";
export const CHAS_NA_RAZGOVORA = "21:14";
export const IME_MAX = 30;

const POZDRAV: Replika = {
  koi: "agent",
  tekst: "Здравейте, тук е AI асистентът на {firma}. С какво да помогна?",
};

export const SCENARII: Record<DemoBransh, Scenarii> = {
  salon: {
    kanal: "obazhdane",
    klient: "Мария",
    bezImeNa: "салона",
    bezIme: "Твоят салон",
    primer: "Студио Ема",
    repliki: [
      POZDRAV,
      { koi: "klient", tekst: "Здравейте, Мария съм. Искам час за боядисване в четвъртък." },
      { koi: "agent", tekst: "В четвъртък има свободно в 17:30 и в 18:45. Кой час да Ви запиша?" },
      { koi: "klient", tekst: "18:45 ме устройва." },
      { koi: "agent", tekst: "Записах Ви за четвъртък, 18:45. В сряда ще Ви пратя напомняне." },
    ],
    plochki: [
      { vid: "karton", zaglavie: "Отвори картон", glavno: "Мария", red: "Иска боядисване", ot: 1 },
      { vid: "zapis", zaglavie: "Записа часа", glavno: "Четвъртък, 18:45", red: "Боядисване", ot: 3 },
      { vid: "napomnyane", zaglavie: "Насрочи напомняне", glavno: "Сряда, 18:45", red: "До Мария", ot: 4 },
      { vid: "izvestie", zaglavie: "Писа на теб", glavno: "Нов час: Мария", red: "Четвъртък, 18:45", ot: 4 },
    ],
  },
  klinika: {
    kanal: "obazhdane",
    klient: "Димитър",
    bezImeNa: "клиниката",
    bezIme: "Твоята клиника",
    primer: "Дентал Център",
    repliki: [
      POZDRAV,
      { koi: "klient", tekst: "Здравейте, Димитър съм. Трябва ми час за преглед утре." },
      { koi: "agent", tekst: "Утре има свободно в 10:30 и в 16:00. Кой час Ви е удобен?" },
      { koi: "klient", tekst: "В 16:00 мога." },
      { koi: "agent", tekst: "Записах Ви за утре, 16:00. Сутринта ще Ви пратя напомняне." },
    ],
    plochki: [
      { vid: "karton", zaglavie: "Отвори картон", glavno: "Димитър", red: "Иска преглед", ot: 1 },
      { vid: "zapis", zaglavie: "Записа часа", glavno: "Утре, 16:00", red: "Преглед", ot: 3 },
      { vid: "napomnyane", zaglavie: "Насрочи напомняне", glavno: "Утре, 09:00", red: "До Димитър", ot: 4 },
      { vid: "izvestie", zaglavie: "Писа на теб", glavno: "Нов час: Димитър", red: "Утре, 16:00", ot: 4 },
    ],
  },
  serviz: {
    kanal: "obazhdane",
    klient: "Николай",
    bezImeNa: "сервиза",
    bezIme: "Твоят сервиз",
    primer: "Авто Макс",
    repliki: [
      POZDRAV,
      { koi: "klient", tekst: "Николай се обажда. Свети ми лампата за масло, кога да докарам колата?" },
      { koi: "agent", tekst: "Има място в сряда, в 09:00 или в 14:30. Кое Ви е удобно?" },
      { koi: "klient", tekst: "В сряда в 09:00." },
      { koi: "agent", tekst: "Записах Ви за сряда, 09:00. Във вторник ще Ви пратя напомняне." },
    ],
    plochki: [
      { vid: "karton", zaglavie: "Отвори картон", glavno: "Николай", red: "Лампа за масло", ot: 1 },
      { vid: "zapis", zaglavie: "Записа часа", glavno: "Сряда, 09:00", red: "Проверка на колата", ot: 3 },
      { vid: "napomnyane", zaglavie: "Насрочи напомняне", glavno: "Вторник, 09:00", red: "До Николай", ot: 4 },
      { vid: "izvestie", zaglavie: "Писа на теб", glavno: "Нов час: Николай", red: "Сряда, 09:00", ot: 4 },
    ],
  },
  hotel: {
    kanal: "chat",
    klient: "Елена",
    bezImeNa: "хотела",
    bezIme: "Твоят хотел",
    primer: "Хотел Панорама",
    repliki: [
      POZDRAV,
      { koi: "klient", tekst: "Здравейте, казвам се Елена. Търсим стая за двама от петък до неделя." },
      { koi: "agent", tekst: "Има свободна двойна стая, закуската е включена. Да я запиша ли на Ваше име?" },
      { koi: "klient", tekst: "Да, запишете я." },
      { koi: "agent", tekst: "Записах Ви от петък до неделя. В четвъртък ще Ви пратя напомняне." },
    ],
    plochki: [
      { vid: "karton", zaglavie: "Отвори картон", glavno: "Елена", red: "Стая за двама", ot: 1 },
      { vid: "zapis", zaglavie: "Записа стаята", glavno: "Петък до неделя", red: "Двойна стая", ot: 3 },
      { vid: "napomnyane", zaglavie: "Насрочи напомняне", glavno: "Четвъртък, 10:00", red: "До Елена", ot: 4 },
      { vid: "izvestie", zaglavie: "Писа на теб", glavno: "Нова резервация", red: "Елена, от петък", ot: 4 },
    ],
  },
  imoti: {
    kanal: "chat",
    klient: "Петър",
    bezImeNa: "агенцията",
    bezIme: "Твоята агенция",
    primer: "Имоти Център",
    repliki: [
      POZDRAV,
      { koi: "klient", tekst: "Здравейте, Петър съм. Двустайният в центъра свободен ли е още?" },
      { koi: "agent", tekst: "Да, свободен е. Оглед може утре в 17:30 или в събота в 11:00. Кога да Ви запиша?" },
      { koi: "klient", tekst: "В събота в 11:00." },
      { koi: "agent", tekst: "Записах огледа за събота, 11:00. В петък ще Ви пратя напомняне." },
    ],
    plochki: [
      { vid: "karton", zaglavie: "Отвори картон", glavno: "Петър", red: "Двустаен, център", ot: 1 },
      { vid: "zapis", zaglavie: "Записа огледа", glavno: "Събота, 11:00", red: "Двустаен, център", ot: 3 },
      { vid: "napomnyane", zaglavie: "Насрочи напомняне", glavno: "Петък, 11:00", red: "До Петър", ot: 4 },
      { vid: "izvestie", zaglavie: "Писа на теб", glavno: "Нов оглед: Петър", red: "Събота, 11:00", ot: 4 },
    ],
  },
  magazin: {
    kanal: "chat",
    klient: "Ивана",
    bezImeNa: "магазина",
    bezIme: "Твоят магазин",
    primer: "Бутик Лора",
    repliki: [
      POZDRAV,
      { koi: "klient", tekst: "Здравейте, Ивана съм. Имате ли черното яке в размер M?" },
      { koi: "agent", tekst: "Да, има го в M. Да Ви запиша ли поръчка?" },
      { koi: "klient", tekst: "Да, искам го." },
      { koi: "agent", tekst: "Записах поръчката. Утре в 10:00 колега ще Ви се обади за адреса." },
    ],
    plochki: [
      { vid: "karton", zaglavie: "Отвори картон", glavno: "Ивана", red: "Пита за яке, M", ot: 1 },
      { vid: "zapis", zaglavie: "Записа поръчка", glavno: "Черно яке, M", red: "1 брой", ot: 3 },
      { vid: "napomnyane", zaglavie: "Насрочи напомняне", glavno: "Утре, 10:00", red: "Обаждане за адреса", ot: 4 },
      { vid: "izvestie", zaglavie: "Писа на теб", glavno: "Нова поръчка", red: "Ивана, черно яке", ot: 4 },
    ],
  },
};

/** Какво вижда човекът във всеки момент. Тайм кодът е един за всички браншове. */
export type Stapka = {
  zvani?: boolean;
  /** Колко реплики са излезли. */
  repliki: number;
  /** Следващата реплика се пише в момента. */
  pishe?: boolean;
  /** Колко плочки светят. */
  plochki: number;
  ms: number;
};

export const STAPKI: Stapka[] = [
  { zvani: true, repliki: 0, plochki: 0, ms: 1900 },
  { repliki: 0, pishe: true, plochki: 0, ms: 900 },
  { repliki: 1, plochki: 0, ms: 2100 },
  { repliki: 1, pishe: true, plochki: 0, ms: 800 },
  { repliki: 2, plochki: 1, ms: 2300 },
  { repliki: 2, pishe: true, plochki: 1, ms: 900 },
  { repliki: 3, plochki: 1, ms: 2200 },
  { repliki: 3, pishe: true, plochki: 1, ms: 700 },
  { repliki: 4, plochki: 2, ms: 1900 },
  { repliki: 4, pishe: true, plochki: 2, ms: 900 },
  { repliki: 5, plochki: 3, ms: 1300 },
  { repliki: 5, plochki: 4, ms: 0 },
];

export const KRAI = STAPKI.length - 1;

/** Чисти написаното име: един ред, до 30 знака, без кавички отстрани. */
export function chistoIme(v: string): string {
  return v
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^[„“”"'«»]+|[„“”"'«»]+$/g, "")
    .trim()
    .slice(0, IME_MAX)
    .trim();
}

/** Реже репликата около името, за да се рисува като текст, без HTML. */
export function chastiNaReplika(r: Replika, s: Scenarii, ime: string): [string, string, string] {
  const [predi, sled] = r.tekst.split("{firma}");
  return sled === undefined ? [predi, "", ""] : [predi, ime || s.bezImeNa, sled];
}

/* Един източник на истина за демото: нощта на двата апартамента, настройките и отчетът.
   Гостите, часовете, датите и текстовете са примерни. Броячите в лентата, на телефона
   и в отчета се смятат само оттук. */

export type Ezik = "de" | "ro" | "uk" | "en";
export type KogaTarsi = "spesno" | "vsichko";
export type Lyubimci = "ne" | "malko" | "da";

export type Sastoyanie = {
  stapka: number;
  vidyani: number[];
  potok: number; // колко събития от нощта са показани
  pauza: boolean;
  bg: boolean; // показва превода на български под всяко съобщение
  kogaTarsi: KogaTarsi;
  nastanyavane: string;
  napuskane: string;
  lyubimci: Lyubimci;
  vapros: number; // кой въпрос на гост е избран в „Какво знае“
  dzhakuzi: string | null; // отговорът ѝ сутринта
};

export const NASTANYAVANE = ["14:00", "15:00", "16:00"];
export const NAPUSKANE = ["10:00", "11:00", "12:00"];

export const NACHALO: Sastoyanie = {
  stapka: 0,
  vidyani: [0],
  potok: 1,
  pauza: false,
  bg: true,
  kogaTarsi: "spesno",
  nastanyavane: "14:00",
  napuskane: "11:00",
  lyubimci: "ne",
  vapros: 0,
  dzhakuzi: null,
};

export const FLAG: Record<Ezik, string> = { de: "🇩🇪", ro: "🇷🇴", uk: "🇺🇦", en: "🇬🇧" };
export const EZIK_IME: Record<Ezik, string> = { de: "немски", ro: "румънски", uk: "украински", en: "английски" };

export const GLAVI = [
  { id: "nosht", ime: "Нощта", zaKogo: "гостите, денонощно" },
  { id: "rezervacia", ime: "Нова резервация", zaKogo: "гостите, след като резервират" },
  { id: "znae", ime: "Какво знае", zaKogo: "ти, веднъж" },
  { id: "sutrin", ime: "Сутринта", zaKogo: "ти, в 8:00" },
] as const;
export type GlavaId = (typeof GLAVI)[number]["id"];

export const STAPKI: { id: string; glava: GlavaId; zaglavie: string; tekst: string }[] = [
  { id: "potok", glava: "nosht", zaglavie: "Гостите пишат, асистентът отговаря", tekst: "Една примерна нощ на двата апартамента. Всеки въпрос получава отговор на езика на госта." },
  { id: "kotlon", glava: "nosht", zaglavie: "Котлонът се оправя за 6 минути", tekst: "Гостът пише на немски. Асистентът отговаря със стъпките за точния котлон в апартамента." },
  { id: "predava", glava: "nosht", zaglavie: "Каквото не реши сам, идва при теб", tekst: "Ти избираш кога да те търси. Натисни двата варианта и виж телефона си в 23:27." },
  { id: "privetstvie", glava: "rezervacia", zaglavie: "Нова резервация: приветствието тръгва само", tekst: "Адресът, ключът за паркомястото и часът за настаняване стигат до госта веднага." },
  { id: "znanie", glava: "znae", zaglavie: "Сменяш правило, отговорът се сменя", tekst: "Смени час или правило и виж как асистентът отговаря на госта." },
  { id: "otchet", glava: "sutrin", zaglavie: "В 8:00: какво стана през нощта", tekst: "Един отчет на телефона. Отговаряш с едно натискане и асистентът го запомня." },
];

export type Red = { koi: "gost" | "asistent" | "sistema"; chas: string; tekst: string; bg?: string };

export type Sabitie = {
  id: string;
  chas: string;
  ap: 1 | 2;
  kanal: "Airbnb" | "Booking";
  gost: string;
  ezik: Ezik;
  vid: "vapros" | "rezervacia" | "napomnyane";
  zaglavie: string; // на български, за лентата
  izhod: "resheno" | "predadeno" | "izprateno";
};

export const GOSTI = {
  yonas: { ime: "Йонас", ezik: "de" as Ezik, ap: 1 as const },
  andreea: { ime: "Андрея", ezik: "ro" as Ezik, ap: 2 as const },
  olena: { ime: "Олена", ezik: "uk" as Ezik, ap: 1 as const },
  maykal: { ime: "Майкъл", ezik: "en" as Ezik, ap: 2 as const },
};

export const NOSHT: Sabitie[] = [
  { id: "kotlon", chas: "21:52", ap: 1, kanal: "Airbnb", gost: "Йонас", ezik: "de", vid: "vapros", zaglavie: "Котлонът не се включва", izhod: "resheno" },
  { id: "rezervacia", chas: "22:30", ap: 2, kanal: "Booking", gost: "Андрея", ezik: "ro", vid: "rezervacia", zaglavie: "Нова резервация за 19–20.12, 2 гости", izhod: "izprateno" },
  { id: "parking", chas: "22:45", ap: 1, kanal: "Booking", gost: "Олена", ezik: "uk", vid: "vapros", zaglavie: "Пристига утре: къде е ключът за паркомястото", izhod: "resheno" },
  { id: "internet", chas: "23:20", ap: 1, kanal: "Airbnb", gost: "Йонас", ezik: "de", vid: "vapros", zaglavie: "Интернетът не работи", izhod: "predadeno" },
  { id: "dzhakuzi", chas: "00:15", ap: 2, kanal: "Airbnb", gost: "Майкъл", ezik: "en", vid: "vapros", zaglavie: "До колко може джакузито", izhod: "predadeno" },
  { id: "napuskane", chas: "07:30", ap: 1, kanal: "Airbnb", gost: "Йонас", ezik: "de", vid: "napomnyane", zaglavie: "Напомняне за напускане", izhod: "izprateno" },
];

/* Кратките редове в лентата на нощта, по ред на часовете: въпрос → отговор → предаване. */
export function rodoveZa(e: Sabitie, s: Sastoyanie): Red[] {
  switch (e.id) {
    case "kotlon":
      return [
        { koi: "gost", chas: "21:52", tekst: "Die Kochplatte geht nicht an. Was können wir tun?", bg: "Котлонът не се включва. Какво да направим?" },
        { koi: "asistent", chas: "21:52", tekst: "Отговор след 8 секунди, със стъпките за котлона в Ап. 1." },
        { koi: "gost", chas: "21:58", tekst: "Funktioniert, danke!", bg: "Работи, благодаря!" },
      ];
    case "rezervacia":
      return [
        { koi: "sistema", chas: "22:30", tekst: "Booking: Ап. 2, 19–20.12, 2 гости." },
        { koi: "asistent", chas: "22:30", tekst: "Приветствието е пратено на румънски: адрес, паркомясто, настаняване от " + s.nastanyavane + "." },
      ];
    case "parking":
      return [
        { koi: "gost", chas: "22:45", tekst: "Ми приїжджаємо завтра. Де взяти ключ від паркомісця?", bg: "Пристигаме утре. Откъде да взема ключа за паркомястото?" },
        { koi: "asistent", chas: "22:45", tekst: "Отговор след 6 секунди: къде е ключът, по твоето описание." },
      ];
    case "internet":
      return [
        { koi: "gost", chas: "23:20", tekst: "Das WLAN funktioniert nicht.", bg: "Интернетът не работи." },
        { koi: "asistent", chas: "23:20", tekst: "Изпрати стъпките за рестарт на рутера." },
        { koi: "gost", chas: "23:27", tekst: "Immer noch nicht.", bg: "Пак не работи." },
        s.kogaTarsi === "vsichko"
          ? { koi: "sistema", chas: "23:27", tekst: "🔔 Предадено на теб веднага, с едно известие." }
          : { koi: "sistema", chas: "23:27", tekst: "🌙 Не е спешно: отива в отчета ти в 8:00. Гостът знае, че ще го видиш сутринта." },
      ];
    case "dzhakuzi":
      return [
        { koi: "gost", chas: "00:15", tekst: "Can we use the jacuzzi after midnight?", bg: "Може ли да ползваме джакузито след полунощ?" },
        { koi: "asistent", chas: "00:15", tekst: "Не знае правилото. Казва на госта, че ще попита домакинята." },
        { koi: "sistema", chas: "00:15", tekst: "Въпросът чака теб в отчета в 8:00." },
      ];
    case "napuskane":
      return [{ koi: "asistent", chas: "07:30", tekst: "Напомни на Йонас: напускане до " + s.napuskane + ", ключовете в кутията." }];
  }
  return [];
}

/* Броячите за отчета: смятат се от същите събития и настройки. */
export function otchet(s: Sastoyanie) {
  const vaprosi = NOSHT.filter((e) => e.vid === "vapros");
  const sami = vaprosi.filter((e) => e.izhod === "resheno").length;
  const zaTeb = vaprosi.filter((e) => e.izhod === "predadeno").length;
  const ezici = Array.from(new Set(NOSHT.map((e) => e.ezik)));
  const otvoreni = zaTeb - (s.dzhakuzi ? 1 : 0) - (s.kogaTarsi === "vsichko" ? 1 : 0);
  return { vaprosi: vaprosi.length, sami, zaTeb, ezici, rezervacii: NOSHT.filter((e) => e.vid === "rezervacia").length, otvoreni };
}

/* Съобщенията в демото: оригиналът на езика на госта и преводът на български.
   Всичко е примерно. Уредите, мястото на ключа и правилата в системата са нейните. */

import type { Ezik, Lyubimci, Sastoyanie } from "./danni";

export type Balonche = { koi: "gost" | "asistent"; chas: string; tekst: string; bg: string };

export function kotlonRazgovor(): Balonche[] {
  return [
    { koi: "gost", chas: "21:52", tekst: "Hallo, die Kochplatte geht nicht an. Was können wir tun?", bg: "Здравейте, котлонът не се включва. Какво да направим?" },
    {
      koi: "asistent",
      chas: "21:52",
      tekst:
        "Hallo Jonas, hier ist der KI-Assistent der Apartments in Kabakum. Das Kochfeld hat eine Kindersicherung: Halten Sie das Schlüssel-Symbol 3 Sekunden gedrückt, bis es piept. Dann ⏻ drücken und mit „+“ die Stufe wählen.",
      bg: "Здравейте, Йонас, тук е AI асистентът на апартаментите в Кабакум. Котлонът има защита за деца: задръжте знака с ключе 3 секунди, докато изпиука. После натиснете ⏻ и изберете степен с „+“.",
    },
    { koi: "gost", chas: "21:58", tekst: "Funktioniert, danke! 👍", bg: "Работи, благодаря! 👍" },
  ];
}

export function internetOtgovor(s: Sastoyanie): Balonche {
  return s.kogaTarsi === "vsichko"
    ? { koi: "asistent", chas: "23:27", tekst: "Danke, Jonas. Ich habe die Gastgeberin gerade benachrichtigt.", bg: "Благодаря, Йонас. Току-що известих домакинята." }
    : {
        koi: "asistent",
        chas: "23:27",
        tekst: "Danke, Jonas. Ich habe es an die Gastgeberin weitergegeben. Sie meldet sich morgen früh bei Ihnen.",
        bg: "Благодаря, Йонас. Предадох го на домакинята. Тя ще ви пише сутринта.",
      };
}

export function privetstvie(s: Sastoyanie): Balonche {
  return {
    koi: "asistent",
    chas: "22:30",
    tekst: [
      "Bună, Andreea! Sunt asistentul AI al apartamentelor din Kabakum. Vă mulțumim pentru rezervare: Ap. 2, 19–20.12, 2 oaspeți.",
      `🕑 Check-in de la ${s.nastanyavane}, check-out până la ${s.napuskane}.`,
      "📍 Adresa și pinul pe hartă: (linkul tău din Google Maps)",
      "🅿️ Cheia de la parcare este în cutia cu cifru de lângă intrare. Codul vi-l trimit în ziua sosirii.",
      "Scrieți-mi aici oricând, vă răspund în română.",
    ].join("\n"),
    bg: [
      "Здравейте, Андрея! Аз съм AI асистентът на апартаментите в Кабакум. Благодарим за резервацията: Ап. 2, 19–20.12, 2 гости.",
      `🕑 Настаняване от ${s.nastanyavane}, напускане до ${s.napuskane}.`,
      "📍 Адресът и пинът на картата: (твоят линк от Google Maps)",
      "🅿️ Ключът за паркомястото е в кутията с код до входа. Кода ще ви пратя в деня на пристигане.",
      "Пишете ми тук по всяко време, отговарям на румънски.",
    ].join("\n"),
  };
}

/* Всеки разговор започва с това, че пише AI асистент (и на езика на госта). */
const EN_AI = "Hi Michael, I'm the AI assistant of the Kabakum apartments. ";
const BG_AI_MAYKAL = "Здравейте, Майкъл, аз съм AI асистентът на апартаментите в Кабакум. ";

const LYUBIMCI: Record<Lyubimci, { tekst: string; bg: string }> = {
  ne: { tekst: EN_AI + "Sorry, pets are not allowed in the apartments.", bg: BG_AI_MAYKAL + "Съжаляваме, домашни любимци в апартаментите не се допускат." },
  malko: { tekst: EN_AI + "A small dog is welcome. Please keep it off the beds and the sofa.", bg: BG_AI_MAYKAL + "Малко куче е добре дошло. Моля, не го качвайте на леглата и дивана." },
  da: { tekst: EN_AI + "Yes, pets are welcome. Bring its bowl, we have a towel for it.", bg: BG_AI_MAYKAL + "Да, домашните любимци са добре дошли. Вземете му купичката, кърпа за него имаме." },
};

export type VaprosGost = { ezik: Ezik; gost: string; vapros: string; vaprosBg: string; otgovor: (s: Sastoyanie) => { tekst: string; bg: string }; zavisiOt: string };

export const VAPROSI_GOSTI: VaprosGost[] = [
  {
    ezik: "de",
    gost: "Лукас",
    vapros: "Können wir schon um 12 Uhr einchecken?",
    vaprosBg: "Може ли да се настаним още в 12 часа?",
    otgovor: (s) => ({ tekst: `Hallo Lukas, hier ist der KI-Assistent der Apartments in Kabakum. Leider erst ab ${s.nastanyavane}. Dann ist die Wohnung frisch gereinigt.`, bg: `Здравейте, Лукас, тук е AI асистентът на апартаментите в Кабакум. За съжаление, чак от ${s.nastanyavane}. Тогава апартаментът е почистен.` }),
    zavisiOt: "Настаняване от",
  },
  {
    ezik: "en",
    gost: "Майкъл",
    vapros: "Can we bring our dog?",
    vaprosBg: "Може ли да доведем кучето си?",
    otgovor: (s) => LYUBIMCI[s.lyubimci],
    zavisiOt: "Домашни любимци",
  },
  {
    ezik: "uk",
    gost: "Олена",
    vapros: "До котрої треба звільнити квартиру?",
    vaprosBg: "До колко часа трябва да освободим апартамента?",
    otgovor: (s) => ({ tekst: `Вітаю, Олено! Я ШІ-асистент апартаментів у Кабакумі. Виїзд до ${s.napuskane}. Ключі залиште, будь ласка, у скриньці біля входу.`, bg: `Здравейте, Олена! Аз съм AI асистентът на апартаментите в Кабакум. Напускане до ${s.napuskane}. Ключовете оставете, моля, в кутията до входа.` }),
    zavisiOt: "Напускане до",
  },
];

export function dzhakuziOtgovor(do_: string) {
  return {
    tekst: `Thanks for waiting, Michael. The jacuzzi can be used until ${do_}. Enjoy your evening!`,
    bg: `Благодаря за търпението, Майкъл. Джакузито може да се ползва до ${do_}. Приятна вечер!`,
  };
}

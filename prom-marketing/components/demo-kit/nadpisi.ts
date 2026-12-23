import type { Obrashtenie } from "./tipove";

/* Всички вградени надписи, на „ти“ и на „Вие“. Нов надпис влиза и в двете: типът го изисква. */

const ti = {
  chuhme: "Това чухме от теб",
  nakratko: "Накратко: какво получаваш",
  dnesS: "Какво се променя в деня ти",
  kalkulator: "Сметни го с твоите числа",
  kakSeUchi: "Как се учи",
  dokazatelstva: "Това вече работи при други",
  posle: "После, когато потрябва",
  vaprosi: "Въпроси",
  kamNakratko: "Накратко: какво получаваш ↓",
  pusni: "▶ Пусни деня",
  kraya: "Покажи края",
  prodalzhi: "▶ Продължи",
  pak: "⟲ Пак",
  pokazhiVsichko: "Покажи всичко",
  poemi: "Поеми го",
  poeto: "Пое го ✓",
  nauchi: "Кажи му веднъж",
  poleto: "Смени числата, сметката е веднага.",
  obadi: (ime: string) => `📞 Обади се на ${ime}`,
  pishi: (ime: string) => `💬 Пиши на ${ime} във Viber`,
  otnachalo: "⟲ Пусни отначало",
  preprati: "Препрати на съдружника",
  akoViber: "Ако Viber не се отвори, звънни на номера.",
};

export type Nadpisi = typeof ti;

const vie: Nadpisi = {
  chuhme: "Това чухме от Вас",
  nakratko: "Накратко: какво получавате",
  dnesS: "Какво се променя в деня Ви",
  kalkulator: "Сметнете го с Вашите числа",
  kakSeUchi: "Как се учи",
  dokazatelstva: "Това вече работи при други",
  posle: "После, когато потрябва",
  vaprosi: "Въпроси",
  kamNakratko: "Накратко: какво получавате ↓",
  pusni: "▶ Пуснете деня",
  kraya: "Покажете края",
  prodalzhi: "▶ Продължете",
  pak: "⟲ Пак",
  pokazhiVsichko: "Покажете всичко",
  poemi: "Поемете го",
  poeto: "Поехте го ✓",
  nauchi: "Кажете му веднъж",
  poleto: "Сменете числата, сметката е веднага.",
  obadi: (ime) => `📞 Обадете се на ${ime}`,
  pishi: (ime) => `💬 Пишете на ${ime} във Viber`,
  otnachalo: "⟲ Пуснете отначало",
  preprati: "Препратете на съдружника",
  akoViber: "Ако Viber не се отвори, звъннете на номера.",
};

export const NADPISI: Record<Obrashtenie, Nadpisi> = { ti, vie };

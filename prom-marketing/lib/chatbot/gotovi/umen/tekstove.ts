/* Текстовете на слоевете: уточняване, повтор, поправка, търсене, надписите във формата и вариантите по час. */

import { SAIT_TEL_DISPLAY } from "@/lib/site/kontakt";
import type { Buton, Gotov } from "../tipove";
import { CHAS, pitai, TELEFON } from "./butoni-kletki";

export interface Tekstove2 {
  /** Не е въпрос с отговор „да/не“: голото „не“ е отказ на ядрото. */
  utochniNyakolko: string;
  povtor: string;
  popravka: string;
  drugo: Gotov;
  /** „Друго имах предвид“, до 28 знака. */
  drugoButon: string;
  tarsene: string;
  /** Бутонът обратно към водача, когато човек е питал друго по средата. */
  kamVaprosite: string;
  /** Надписите във формата. */
  udobnoVreme: string;
  kanal: string;
  vodachButon: Buton;
  /** Кой бутон замества водачът, броено от 0. */
  vodachVhod: { pozdrav: number; nerazbran: number };
}

const KOE_E_ZA_MEN: Buton = pitai("Кое е за мен?", "koe-e-za-men");

export const TEKSTOVE: Tekstove2 = {
  utochniNyakolko: "За кое питаш? Избери отдолу, за да ти отговоря точно.",
  povtor: "Отговорът ми за това е същият. Ако ти трябва нещо друго, избери отдолу или остави телефон и човек от екипа ще ти звънне в работен ден.",
  popravka: "Разбрах те погрешно. Избери темата отдолу или напиши въпроса си по друг начин.",
  drugo: {
    otgovor: "Добре, напиши ми по друг начин какво търсиш. Можеш и да избереш отдолу или да оставиш телефон, за да ти звънне човек.",
    butoni: [pitai("Какво правите?", "uslugi"), KOE_E_ZA_MEN, CHAS, TELEFON],
  },
  drugoButon: "Друго имах предвид",
  tarsene: "Готов отговор за това нямам, но на сайта има страница по темата. Отвори я отдолу или остави телефон и ще ти звъннем в работен ден.",
  kamVaprosite: "Към въпросите",
  udobnoVreme: "Удобно време",
  kanal: "Канал за връзка",
  vodachButon: KOE_E_ZA_MEN,
  // в поздрава на мястото на „Какво правите?“, в първото „не разбрах“ на мястото на „Колко струва?“ (obhvat-faza1.md, т. 6)
  vodachVhod: { pozdrav: 0, nerazbran: 1 },
};

/**
 * Варианти на отговора според часа. Само за ключа „kontakt“: `v` в работно време, `izvan` извън него.
 * Празниците не ги знаем, затова не казваме „сега сме на линия“, а какво да направи човекът, ако не вдигнем.
 */
export const PO_CHAS: Record<string, { v: string; izvan: string }> = {
  // източник: components/landing/v2/futar-nadpisi.ts:32, lib/chatbot/gotovi/baza.ts (kontakt)
  kontakt: {
    v: `Телефон и Viber: ${SAIT_TEL_DISPLAY}. Работим от понеделник до петък от 9:00 до 19:00. Не вдигнем ли, остави телефон и ще ти звъннем. Екипът е в Пловдив, там и наблизо идваме на място, а с останалите работим онлайн.`,
    izvan: `Телефон и Viber: ${SAIT_TEL_DISPLAY}. В момента е извън работното ни време, което е от понеделник до петък от 9:00 до 19:00. Остави телефон и ще ти звъннем в работен ден. Екипът е в Пловдив, там и наблизо идваме на място, а с останалите работим онлайн.`,
  },
};

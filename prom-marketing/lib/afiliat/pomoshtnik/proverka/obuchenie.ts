/* AI обучение за хора без фирма: какво трябва да стига до раздела и какво не бива.
   [изречение, допустимите ключове през интервал]. Ползва се от baza.test.ts и obuchenie.test.ts. */

import type { Red } from "./novi";

export const OBUCHENIE_PROBA: Red[] = [
  // осемте от заданието
  ["само на фирми ли мога да пиша", "obuchenie-bez-firma"],
  ["готови съобщения за ai обучение", "obuchenie-bez-firma"],
  ["къде са съобщенията за хора без фирма", "obuchenie-bez-firma"],
  ["някой иска да се обучава на ai какво да му пратя", "obuchenie-bez-firma obuchenie-stapka-1"],
  ["мога ли да пиша на хора без фирма", "obuchenie-bez-firma"],
  ["имам приятелка маникюристка без фирма иска да учи ai", "obuchenie-bez-firma obuchenie-poznat obuchenie-vapros-saloni"],
  ["за академията взимам ли комисионна", "akademia"],
  ["може ли да пиша на фризьорки", "obuchenie-bez-firma bransh-krasota"],
  // с други думи
  ["samo na firmi li moga da pisha", "obuchenie-bez-firma"],
  ["само фирми ли търсите", "obuchenie-bez-firma podhodyashti-firmi"],
  ["трябва ли човекът да има фирма", "obuchenie-bez-firma"],
  ["человекът не е фирма може ли да му пиша", "obuchenie-bez-firma"],
  ["може ли да пиша на хора дето нямат фирма", "obuchenie-bez-firma"],
  ["hora bez firma stava li", "obuchenie-bez-firma"],
  ["пиша на хора без фирма", "obuchenie-bez-firma"],
  ["kurs po ai", "obuchenie-bez-firma akademia"],
  ["obuchenie po ai", "obuchenie-bez-firma akademia"],
  ["имате ли академия", "akademia"],
  ["дай ми съобщение за обучението", "obuchenie-bez-firma"],
  ["текст за академията дай", "obuchenie-bez-firma"],
  ["daj saobshtenie za obuchenieto", "obuchenie-bez-firma"],
  ["една жена иска да се научи на ai какво да ѝ пратя", "akademia obuchenie-bez-firma obuchenie-stapka-1"],
  ["познат иска да учи ai", "obuchenie-poznat obuchenie-bez-firma"],
  ["иска да се запише на курс по ai", "obuchenie-bez-firma akademia"],
  ["мога ли да каня хора за обучението", "obuchenie-bez-firma"],
  ["за хора без фирма имате ли нещо", "obuchenie-bez-firma akademia"],
  ["иска да се научи на AI", "obuchenie-bez-firma akademia"],
  // направо до текста
  ["за маникюристка без фирма", "obuchenie-vapros-saloni"],
  ["съобщение за фризьорка без фирма", "obuchenie-vapros-saloni obuchenie-bez-firma"],
  ["козметичка иска да се обучава", "obuchenie-vapros-saloni obuchenie-bez-firma"],
  ["за счетоводител без фирма", "obuchenie-vapros-kantora"],
  ["schetovoditel bez firma", "obuchenie-vapros-kantora"],
  ["адвокат без фирма какво да му пиша", "obuchenie-vapros-kantora"],
  ["архитект дето няма фирма", "obuchenie-vapros-kantora obuchenie-bez-firma"],
  ["пита колко струва обучението", "obuchenie-cena"],
  ["kolko struva obuchenieto", "obuchenie-cena"],
  ["колко струва курсът по ai", "obuchenie-cena"],
  ["напомняне за обучението", "obuchenie-napomnyane"],
  ["пратих му за обучението и не отговаря", "obuchenie-napomnyane"],
  ["пост за група за обучението", "obuchenie-post"],
  ["post za grupa za obuchenieto", "obuchenie-post"],
  ["каза да за обучението", "obuchenie-sled-da"],
  ["първото съобщение за обучението", "obuchenie-stapka-1 obuchenie-bez-firma"],
  ["пита каква е консултацията за обучението", "obuchenie-kakvo-e"],
];

/** Приличат, но говорят за фирма, за екип или за самия партньор: тук разделът не бива да излиза. */
export const OBUCHENIE_ZAMKI: Red[] = [
  ["имам позната с фризьорски салон", "bransh-krasota"],
  ["имам позната със салон за маникюр", "bransh-krasota"],
  ["обучение за екипа на фирмата", "akademia paket-start kakvo-prodavame"],
  ["клиентът пита ще го обучите ли", "akademia paket-start"],
  ["аз без фирма мога ли да участвам", "kak-plashtate nesiguren"],
  ["аз нямам фирма как ще ми платите", "kak-plashtate faktura-firma"],
  ["ще ме обучите ли как да продавам", "obuchenie kak-se-ucha"],
  ["счетоводна кантора с пет човека", "bransh-schetovodstvo"],
  ["познат адвокат има кантора", "bransh-advokati"],
  ["съобщение за познат с фирма", "sa-poznat"],
  ["колко струва за фирма", "klient-pita-cena ceni kp-kolko-struva"],
];

/** [последната тема, продължението, ключът]: думите, които сами биха отишли при фирмите. */
export const OBUCHENIE_NISHKA: [string, string, string][] = [
  ["obuchenie-bez-firma", "за маникюристка", "obuchenie-vapros-saloni"],
  ["obuchenie-bez-firma", "za schetovoditel", "obuchenie-vapros-kantora"],
  ["obuchenie-bez-firma", "за адвокат", "obuchenie-vapros-kantora"],
  ["obuchenie-bez-firma", "какво да му пиша", "obuchenie-stapka-1"],
  ["obuchenie-bez-firma", "колко взимам аз", "akademia"],
  ["obuchenie-bez-firma", "пост за група", "obuchenie-post"],
  ["obuchenie-vapros-saloni", "каза да, какво да му пратя", "obuchenie-sled-da"],
  ["obuchenie-vapros-kantora", "kaza da", "obuchenie-sled-da"],
  ["obuchenie-vapros-obsht", "и после", "obuchenie-sled-da"],
  ["obuchenie-vapros-saloni", "по-кратко", "obuchenie-vapros-stranica"],
  ["obuchenie-vapros-saloni", "друго", "obuchenie-vapros-kantora"],
  ["obuchenie-sled-da", "пита колко струва", "obuchenie-cena"],
  ["obuchenie-sled-da", "каква е тая консултация", "obuchenie-kakvo-e"],
  ["obuchenie-kakvo-e", "после", "obuchenie-kakvo-e"],
  ["obuchenie-sled-da", "мълчи", "obuchenie-napomnyane"],
  ["obuchenie-sled-da", "не ми отговаря", "obuchenie-napomnyane"],
  ["akademia", "колко струва", "obuchenie-cena"],
  ["akademia", "какво да му пратя", "obuchenie-stapka-1"],
  ["bransh-krasota", "а ако няма фирма", "obuchenie-bez-firma"],
  ["saobshtenia", "а без фирма", "obuchenie-bez-firma"],
];

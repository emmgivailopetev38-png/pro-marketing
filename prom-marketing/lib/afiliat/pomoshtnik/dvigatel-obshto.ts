/* Малките части на двигателя, които не зависят от разговора: бързите бутони, емоджитата, подреждането на бутоните. */

import type { Namerenie } from "@/lib/chatbot/gotovi/tipove";
import { kam } from "./blokove";
import { izpravi, izpraviPriznaci } from "./razgovorno";
import type { Buton, Tema } from "./tipove";

export const NAI_MNOGO_BUTONI = 6;

export type Barz = [tekst: string, kluch: string];
export const BARZI_GOST: Barz[] = [
  ["Как работи?", "kak-raboti"],
  ["Колко получавам?", "kolko-poluchavam"],
  ["Какво продаваме?", "kakvo-prodavame"],
  ["Може ли само с писане?", "samo-pisane"],
  ["Какво можеш?", "kakvo-mozhesh"],
];
export const BARZI_NOV: Barz[] = [
  ["Откъде да започна?", "parvi-stapki"],
  ["Готови съобщения", "saobshtenia"],
  ["Линкът с презентацията", "link-sreshta"],
  ["Как записвам клиент?", "zapishi-klient"],
  ["Къде да търся клиенти?", "kade-tarsya"],
  ["Какво можеш?", "kakvo-mozhesh"],
];
export const BARZI_S_KLIENTI: Barz[] = [
  ["Моите клиенти", "moite-klienti"],
  ["Моите пари", "moite-pari"],
  ["Готови съобщения", "saobshtenia"],
  ["Линкът с презентацията", "link-sreshta"],
  ["Клиентът възразява", "vazrazhenia"],
  ["Какво да правя днес?", "plan-za-denya"],
];

/** Съобщение само от емоджи: палецът е „да“, ръцете и сърцето са „благодаря“. */
export function emodzhi(tekst: string): string {
  if (/[\p{L}\p{N}]/u.test(tekst)) return tekst;
  if (/[👍👌✅]/u.test(tekst)) return "да";
  if (/[👎❌]/u.test(tekst)) return "не";
  if (/[🙏❤🥰😍💚💜]/u.test(tekst)) return "благодаря";
  return tekst;
}

export const katoNamerenie = (x: Tema): Namerenie => ({
  kluch: x.kluch,
  etiket: x.etiket,
  tezhest: x.tezhest,
  priznaci: izpraviPriznaci(x.priznaci),
  bez: x.bez?.map(izpravi),
  otgovor: "",
  butoni: [],
});

/** Главният бутон отпред, после темите от същия въпрос, после останалите; най-много 6. */
export function sVtori(butoni: Buton[], vtori: Tema[]): Buton[] {
  const novi = vtori.filter((x) => !butoni.some((b) => b.kam === x.kluch)).map((x) => kam(x.etiket, x.kluch));
  if (novi.length === 0) return butoni.slice(0, NAI_MNOGO_BUTONI);
  const glaven = butoni.filter((b) => b.glaven);
  return [...glaven, ...novi, ...butoni.filter((b) => !b.glaven)].slice(0, NAI_MNOGO_BUTONI);
}

/** В „Профил и помощ“ отпред стоят честите въпроси; редът в temi/ решава равенствата и не се пипа. */
const CHESTI = ["registracia", "vhod-parola", "obikolka", "smyana-danni", "tehnicheski-problem", "greshki-ekran", "poveritelnost"];
export function chestiteParvi(temi: Tema[]): Tema[] {
  const myasto = (x: Tema): number => (CHESTI.includes(x.kluch) ? CHESTI.indexOf(x.kluch) : CHESTI.length);
  return [...temi].sort((a, b) => myasto(a) - myasto(b));
}

/* Телефони, имейли, ЕГН и банкови сметки в написаното до помощника.
   Афилиейтът често пише телефона на клиента („Иван 0888… как да го запиша“). Клиент не се записва
   в чата, а във формата; в дневника на въпросите телефони и имейли не влизат.
   Разпознаването е това на чата на сайта (дата, ЕИК, сума и нашият номер не са телефон). Маскирането
   тук хваща повече: „0888,123,456“ не е номер за набиране, но пак не бива да остане в базата. */

import { edinVid, izvadiKontakt } from "@/lib/chatbot/gotovi/kontakt";
import { IVAILO_KONTAKT, SAIT_TEL } from "@/lib/site/kontakt";

/** Има ли в текста чужд телефон или имейл. */
export const imaKontakt = (tekst: string): boolean => izvadiKontakt(tekst) !== null;

/** До три интервала. */
const I = "[ \\t\\u00a0]{0,3}";
/** Окончанията, които се познават и с интервал пред тях. Списък, защото „пиши на ivan@abv. ако може“ е изречение. */
const OKONCHANIA = "(?:bg|бг|com|net|org|eu|info|biz|gr|ro|de|uk)";
/**
 * „ivan@abv.bg“, „ivan @ abv.bg“, „ivan (at) abv.bg“, „ivan[at]abv.bg“, „ivan@abv . bg“. Обикновеният вид е
 * пръв: точката в края на изречение не дърпа следващата дума.
 */
const IMEIL = new RegExp(
  `[\\p{L}\\d._%+-]+${I}(?:@|\\(${I}at${I}\\)|\\[${I}at${I}\\])${I}[\\p{L}\\d-]+(?:(?:\\.[\\p{L}\\d-]+)+|${I}\\.${I}${OKONCHANIA}(?![\\p{L}\\d]))`,
  "giu",
);
/** Девет и повече цифри, с интервали, тирета (и дълги), точки, скоби и наклонени черти помежду им. */
const REDICA = /(?:\+|00)?\d(?:[\s().\/–—-]{0,3}\d){8,}/g;
/** Точно десет цифри една до друга: ЕГН или телефон без интервали. В дневника не влиза никога. */
const DESET = /(?<!\d)\d{10}(?!\d)/g;

/** ЕГН: слято, „800101 4509“ или „80 01 01 45 09“. Сам по себе си видът хваща и суми, затова се гледа датата. */
const EGN = /(?<!\d)(?:\d{6}[ -]?\d{4}|\d{2}(?:[ -]\d{2}){4})(?!\d)/g;
/** Първите шест цифри са дата на раждане: месецът е +20 за родените преди 1900 и +40 след 1999. */
function eEgn(x: string): boolean {
  const c = x.replace(/\D/g, "");
  const mesec = Number(c.slice(2, 4));
  const den = Number(c.slice(4, 6));
  return den >= 1 && den <= 31 && [0, 20, 40].some((n) => mesec >= n + 1 && mesec <= n + 12);
}
// Мобилният номер (087, 088, 089, 098, 099) няма валиден месец, затова никога не минава за ЕГН.
/** Същото ЕГН, написано накъсано: „800101/4509“, „8001 01 4509“, с дълго тире или твърд интервал. */
const EGN_SVOBODNO = /(?<!\d)\d(?:[\s.\/\-\u2010-\u2015]{0,2}\d){9}(?!\d)/g;
const TEZHESTI = [2, 4, 8, 5, 10, 9, 7, 3, 6];
/** Последната цифра на ЕГН е контролна: по нея го познаваме и без думата „ЕГН“. */
function vyarnaKontrolna(c: string): boolean {
  const suma = TEZHESTI.reduce((n, t, i) => n + t * Number(c[i]), 0);
  return (suma % 11) % 10 === Number(c[9]);
}
/** „15.01.2027 14“, „2027-01-15 …“: дата с нещо след нея, а не ЕГН. */
const eData = (x: string): boolean => /^\d{1,2}\D{1,2}\d{1,2}\D{1,2}20\d\d/.test(x) || /^20\d\d\D\d{1,2}\D\d{1,2}/.test(x);
const DUMA_EGN = /(?:егн|egn)/i;
/** Колко назад от числото се търси думата „ЕГН“. */
const PREDI_EGN = 15;
const eSvobodnoEgn = (x: string, predi: string): boolean =>
  eEgn(x) && (DUMA_EGN.test(predi.slice(-PREDI_EGN)) || (vyarnaKontrolna(x.replace(/\D/g, "")) && !eData(x)));
const skriiEgn = (tekst: string): string =>
  tekst.replace(EGN, (x) => (eEgn(x) ? "[номер]" : x)).replace(EGN_SVOBODNO, (x, i: number, cyal: string) => (eSvobodnoEgn(x, cyal.slice(0, i)) ? "[номер]" : x));

/**
 * Има ли в текста самото ЕГН. „Ще ми искате ли ЕГН“ е обикновен въпрос; с думата стигат десет цифри,
 * без нея числото трябва да е истинско ЕГН, да не почва с 0 (телефон) и да не е телефон.
 */
export function imaEgn(tekst: string): boolean {
  const deset = tekst.match(EGN_SVOBODNO) ?? [];
  if (deset.length === 0) return false;
  if (/(?<![\p{L}\d])(?:егн|egn)(?!\p{L}{3})/iu.test(tekst) && deset.some((x) => !izvadiKontakt(x)?.telefon || eEgn(x))) return true;
  return deset.some((x) => {
    const c = x.replace(/\D/g, "");
    return eEgn(x) && vyarnaKontrolna(c) && !eData(x) && !c.startsWith("0") && !izvadiKontakt(x)?.telefon;
  });
}

/**
 * IBAN: две букви, две цифри и още поне дванайсет знака, на групи по четири или слято. Интервал след
 * буквите („BG 80 BNBG …“) само при вид на истинска сметка: „na 0888123456 ivan“ не е сметка.
 */
const NACHALO_NA_IBAN = [
  "[A-Za-z]{2}\\d{2}",
  "[Bb][Gg] \\d{2}(?= ?[A-Za-z]{4})",
  "[A-Z]{2} \\d{2}(?= ?[A-Z]{4})",
  "(?:AT|BE|CY|CZ|DE|ES|FR|GR|HR|HU|LT|PL|PT|SI|SK) \\d{2}(?= ?\\d{4})",
].join("|");
const IBAN = new RegExp(`(?<![A-Za-z0-9])(?:${NACHALO_NA_IBAN})(?: ?[A-Za-z0-9]{4}){3,7}(?: ?[A-Za-z0-9]{1,3})?(?![A-Za-z0-9])`, "g");
const eSmetka = (x: string): boolean => (x.match(/\d/g)?.length ?? 0) >= 10;
/** Българска сметка, писана както дойде: твърди интервали, тирета, по два интервала, на два реда. */
const S = "[\\s.\\-\\u2010-\\u2015]{0,3}";
const IBAN_BG = new RegExp(`(?<![A-Za-z0-9])[Bb][Gg]${S}\\d${S}\\d${S}(?:[A-Za-z]${S}){4}(?:\\d${S}){6}[A-Za-z0-9](?:${S}[A-Za-z0-9]){7}(?![A-Za-z0-9])`, "g");

/** Банкова карта: 16 цифри (Visa, Mastercard, Maestro) или 15 (American Express), с вярна контролна сума. */
const K = "[\\s\\-]{0,2}";
const KARTA = new RegExp(`(?<!\\d)(?:(?:4\\d|5[1-5]|2[2-7]|6\\d)\\d{2}(?:${K}\\d{4}){3}|3[47]\\d{2}${K}\\d{6}${K}\\d{5})(?!\\d)`, "g");
function eKarta(x: string): boolean {
  const c = [...x.replace(/\D/g, "")].reverse().map(Number);
  return c.reduce((n, d, i) => n + (i % 2 === 0 ? d : d * 2 > 9 ? d * 2 - 9 : d * 2), 0) % 10 === 0;
}
const skriiSmetki = (tekst: string): string =>
  tekst
    .replace(IBAN_BG, "[сметка]")
    .replace(IBAN, (x) => (eSmetka(x) ? "[сметка]" : x))
    .replace(KARTA, (x) => (eKarta(x) ? "[карта]" : x));

/** Има ли в текста банкова сметка (IBAN) или номер на карта. Те не се пишат в чата, нито влизат в дневника. */
export const imaSmetka = (tekst: string): boolean =>
  (tekst.match(IBAN_BG) ?? []).length > 0 || (tekst.match(IBAN) ?? []).some(eSmetka) || (tekst.match(KARTA) ?? []).some(eKarta);

/** Между цифрите на номер: и запетая, и долна черта („0888,123,456“, „0888_123_456“). */
const R = "[\\s().,_/\\-\\u2010-\\u2015\\u2212]{0,3}";
const TELEFONI = [
  // +359… и 00359…
  `(?<!\\d)(?:\\+|00)${R}3${R}5${R}9(?:${R}\\(0\\))?(?:${R}\\d){8,9}(?!\\d)`,
  // мобилен: 087, 088, 089, 098, 099. Девет цифри или една-две в повече са сбъркан номер, но пак номер
  `(?<!\\d)0[\\s()./-]?(?:8${R}[789]|9${R}[89])(?:${R}\\d){6,7}\\d{0,2}(?!\\d)`,
  // стационарен: кодът е слят („032“, „02 981“). Така „02.01.2027“ и „0,5, 10, 20“ не стават номер
  `(?<!\\d|\\d[ .,\\u00a0])(?=0[2-9]\\d|02${R}\\d{3})(?!02\\D{1,3}20\\d\\d(?!\\d))0(?:${R}\\d){8,9}(?!\\d)`,
].map((x) => new RegExp(x, "g"));
const NASHI = new Set([SAIT_TEL, IVAILO_KONTAKT.href].map(edinVid));
const skriiTelefoni = (tekst: string): string => TELEFONI.reduce((t, r) => t.replace(r, (x) => (NASHI.has(edinVid(x)) ? x : "[номер]")), tekst);

/**
 * Текстът за дневника: имейлите стават „[имейл]“, сметките „[сметка]“, картите „[карта]“, ЕГН, десетте цифри една до
 * друга и телефоните „[номер]“. Има ли вътре телефон, всички дълги редици от цифри стават „[номер]“.
 * Без телефон числата (суми, проценти, дати) остават, както са.
 */
export function skriiKontakti(tekst: string): string {
  const k = izvadiKontakt(tekst);
  const chist = skriiTelefoni(skriiEgn(skriiSmetki(tekst.replace(IMEIL, "[имейл]")).replace(DESET, "[номер]")));
  return k?.telefon ? chist.replace(REDICA, "[номер]") : chist;
}

/** Текстът за известието до Ивайло: телефонът на клиента му трябва, сметката и ЕГН не. */
export const skriiSmetkiIEgn = (tekst: string): string => skriiEgn(skriiSmetki(tekst));

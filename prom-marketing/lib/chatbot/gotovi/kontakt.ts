/* ---------------------------------------------------------------------------
   Телефон и имейл от свободен текст. Чиста функция: еднаква в браузъра и на сървъра.
--------------------------------------------------------------------------- */

import { IVAILO_KONTAKT, SAIT_TEL } from "@/lib/site/kontakt";
import { CHAT_IMEIL } from "./nashi";

/** Номер не се пише на повече от толкова групи: „+359 (0) 888 12 34 56“ са шест. */
const NAI_MNOGO_GRUPI = 8;

const IMEIL = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi;
/** Дългите тирета, които идват при копиране от сайт или документ: „0888–123–456“. */
const TIRETA = /[\u2010-\u2015\u2212]/g;
/** Българският IBAN има точен вид, затова го познаваме и с малки букви. */
const IBAN_BG = /\bBG\d{2}\s?[A-Z]{4}\s?\d{4}\s?\d{2}[A-Z0-9]{2}\s?[A-Z0-9]{4}\s?[A-Z0-9]{2}\b/gi;
/** Другите IBAN само с главни букви, за да не захване обикновен текст. */
const IBAN = /\b[A-Z]{2}\d{2}(?:\s?[A-Z0-9]{4}){3,7}(?:\s?[A-Z0-9]{1,3})?\b/g;
const CH = "(?:[01]?\\d|2[0-4])";
const MIN = "[:.][0-5]\\d";
/**
 * Недвусмислен час: „14:00“, „14:00-16:00“, „18 ч“, „10.30 часа“, „10-12 ч“. Маха се, преди да търсим
 * номер: иначе „+44 7911 123456 14:00“ става номер с две цифри повече. „10 човека“ не е час.
 */
const CHAS = new RegExp(
  `(^|\\s)(?:${CH}:[0-5]\\d(?:\\s?-\\s?${CH}:[0-5]\\d)?(?!\\d)|${CH}(?:${MIN})?(?:\\s?-\\s?${CH}(?:${MIN})?)?\\s?(?:часа|часът|час|ч|chasa|chas|ch|4asa|4as|h)(?![\\p{L}\\p{N}]))`,
  "giu"
);
/** Гол интервал в края: „+34 612 345 678 10-12“. */
const INTERVAL_V_KRAYA = new RegExp(`^(.*\\d)\\s+${CH}\\s?-\\s?${CH}$`);
/** Час пред номера, без знак до него: „след 18 0888 123 456“. */
const CHAS_OTPRED = /^((?:(?:[1-9]|1\d|2[0-4])[\s-]+)+)(?=\(?(?:0|\+|359|8[789]|9[89]))/;
/** Дата като „28.12.2026“, „5/1/27“, „05-01-2027“ или „12 05 2026“: маха се, преди да търсим номер. */
const DATA =
  /(^|\D)(?:0?[1-9]|[12]\d|3[01])(?:[./](?:0?[1-9]|1[0-2])[./](?:20)?\d{2}|-(?:0?[1-9]|1[0-2])-20\d{2}| (?:0?[1-9]|1[0-2]) 20\d{2})(?!\d)/g;
const TELEFON = /(?:\+|00)?\d[\d\s()./-]{6,}\d/g;
/** Така започва номер: 0888…, +359…, 00359…, 359… или мобилен без нулата отпред. */
const NACHALO_NA_NOMER = /^(?:\(?0[2-9]|\+|00[1-9]|359|8[789]|9[89])/;
const S_KOD_NA_DARZHAVA = /^(?:\+|00|359)/;
/** Български мобилен, залепен за друго число: „0888123456-0899123456“. */
const MOBILEN = /(?:^|\D)((?:(?:\+|00)359[\s()./-]*|0[\s()./-]?)(?:8[\s()./-]?[789]|9[\s()./-]?[89])(?:[\s()./-]{0,2}\d){7})(?!\d)/g;

/**
 * Нашите номера. Който ги цитира („звънях на 0877 399 963 и никой не вдига“), не оставя свой
 * телефон: иначе формата се отваряше, попълнена с нашия номер.
 */
export const edinVid = (telefon: string): string => telefon.replace(/\D/g, "").replace(/^(?:00)?3590?/, "0");
const NASHI = new Set([SAIT_TEL, IVAILO_KONTAKT.href].map(edinVid));
const nash = (telefon: string): boolean => NASHI.has(edinVid(telefon));

/**
 * Номерът, записан чисто, или undefined, ако цифрите не са телефон. Само дължината не стига:
 * „бюджет 10 000 - 20 000“ и „на 28.12.2026 в 14“ също са десет цифри.
 */
function katoTelefon(surovo: string): string | undefined {
  let cifri = surovo.replace(/\D/g, "");
  let mezhdunaroden = surovo.trim().startsWith("+");
  if (!mezhdunaroden && cifri.startsWith("00")) {
    cifri = cifri.slice(2);
    mezhdunaroden = true;
  }
  if (mezhdunaroden) {
    // „в 10:00 0888 123 456“: двете нули са от часа, а не международен код
    if (cifri.startsWith("0")) return undefined;
    // „+359 (0) 888 123 456“: нулата в скобите не се набира
    cifri = cifri.replace(/^3590/, "359");
    // българският номер има точна дължина: „+359 888 123 456 14“ е номер и час
    if (cifri.startsWith("359")) return /^359[2-9]\d{7,8}$/.test(cifri) ? `+${cifri}` : undefined;
    return cifri.length >= 9 && cifri.length <= 15 ? `+${cifri}` : undefined;
  }
  // 0877 … или 032 123 456
  // код 01 няма: „артикул 0123456789“ не е телефон
  if (/^0[2-9]\d{7,8}$/.test(cifri)) return cifri;
  // 359 877 399 963, без плюса
  if (/^359[2-9]\d{7,8}$/.test(cifri)) return `+${cifri}`;
  // мобилен без нулата отпред: 877 399 963
  if (/^(?:8[789]|9[89])\d{7}$/.test(cifri)) return `0${cifri}`;
  return undefined;
}

/**
 * От тази група може да тръгне номер. Написан на части, той започва с поне три цифри („0888“,
 * „032“) или с „02“: иначе „12 05 2026 14 00“ става телефон.
 */
function mozheDaZapochne(grupa: string): boolean {
  if (!NACHALO_NA_NOMER.test(grupa)) return false;
  if (S_KOD_NA_DARZHAVA.test(grupa)) return true;
  const cifri = grupa.replace(/\D/g, "");
  return cifri.length >= 3 || cifri === "02";
}

/**
 * „+34 612 345 678 10-12“: при чуждестранен номер дължината не казва къде свършва той. Голият
 * интервал се маха само там и само ако преди него има цял номер. При нашите дължината стига.
 */
function bezIntervalSledChuzhd(surovo: string): string {
  const predi = surovo.match(INTERVAL_V_KRAYA)?.[1];
  if (!predi || !/^(?:\+|00)(?!\s*359)/.test(predi.trim())) return surovo;
  return predi.replace(/\D/g, "").replace(/^00/, "").length >= 9 ? predi : surovo;
}

/**
 * „0888 123 456 14:00“ или „Иван 45 0888123456“: редицата от цифри е номер и още нещо.
 * Ако цялата не е номер, взимаме най-дългия номер, който започва от началото на някоя група.
 */
function telefonOt(cyaloto: string): string | undefined {
  const surovo = bezIntervalSledChuzhd(cyaloto);
  const cyal = katoTelefon(surovo);
  if (cyal) return nash(cyal) ? undefined : cyal;
  const chasti = surovo.split(/[\s/]+/).filter(Boolean);
  for (let i = 0; i < chasti.length; i++) {
    if (!mozheDaZapochne(chasti[i])) continue;
    for (let j = Math.min(chasti.length, i + NAI_MNOGO_GRUPI); j > i; j--) {
      const t = katoTelefon(chasti.slice(i, j).join(" "));
      if (!t) continue;
      if (!nash(t)) return t;
      // нашият номер: продължаваме от следващата група, там може да е неговият
      break;
    }
  }
  return undefined;
}

/**
 * Телефон и имейл от свободен текст. Търсят се в суровия текст, преди скелета:
 * там цифрите 4 и 6 биха станали букви.
 */
export function izvadiKontakt(tekst: string): { telefon?: string; imeil?: string } | null {
  // нашият имейл, цитиран в оплакване („писах на … и никой не отговори“), не е неговият
  const imeil = (tekst.match(IMEIL) ?? []).map((i) => i.toLowerCase()).find((i) => i !== CHAT_IMEIL);
  const bezDrugoto = tekst
    .replace(IMEIL, " ")
    .replace(TIRETA, "-")
    .replace(IBAN_BG, "; ")
    .replace(IBAN, "; ")
    .replace(DATA, "$1 ")
    .replace(CHAS, "$1; ");
  let telefon: string | undefined;
  for (const m of bezDrugoto.matchAll(TELEFON)) {
    telefon = telefonOt(m[0]);
    if (telefon) break;
  }
  if (!telefon) {
    for (const m of bezDrugoto.matchAll(MOBILEN)) {
      const t = katoTelefon(m[1]);
      if (t && !nash(t)) {
        telefon = t;
        break;
      }
    }
  }
  if (!telefon && !imeil) return null;
  return { ...(telefon ? { telefon } : {}), ...(imeil ? { imeil } : {}) };
}

/**
 * Съобщението без имейлите и номерата, за да се познае какво иска човекът: „стоп 0888123456“ е „стоп“,
 * а „cv@firma.bg“ не е „търся работа“. Часът пред номера остава: „не ми звънете след 18 0888 123 456“.
 */
export function bezKontakti(tekst: string): string {
  return tekst
    .replace(IMEIL, " ")
    .replace(TIRETA, "-")
    .replace(TELEFON, (cifri) => ` ${cifri.match(CHAS_OTPRED)?.[1] ?? ""} `);
}

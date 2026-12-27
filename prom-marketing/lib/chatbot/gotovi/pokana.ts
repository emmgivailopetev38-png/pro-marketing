/* ---------------------------------------------------------------------------
   Покана да го потърсим: „не, звъннете на 0888…“, „не ме интересува цената, запишете ме“.

   Отделно от sled-otkaz.ts, защото я пита и двигателят (dvigatel.ts), когато решава дали
   номерът до „не ме интересува“ е отказ. Чисти функции върху скелета (skelet.ts).
--------------------------------------------------------------------------- */

import { skelet } from "./skelet";

/** „Не, звъннете на“ → „ne , zvanete na“. В скелета ш е 6, ч е 4, щ е 6t, а двойната буква е една. */
export function sasZapetai(tekst: string): string {
  return tekst
    .split(/[,.;:!?\n\u2010-\u2015]+|\s-\s/)
    .map(skelet)
    .filter(Boolean)
    .join(" , ");
}

export const LICE = "(?:mi|me|ni|se)";
/** Каквото стои пред поканата, без да я променя. „Не“ го няма: „не звъннете на 0888…“ без запетая е отказ. */
const PREDI_POKANATA = "(?:(?:molya|vi|dobre|ok|okey|no|a|ami|ama|po dobre|prosto|napravo|sega|vse pak) )*";
/** „Звънете на други“, „звънете на друг, 0888…“ праща ни при чужд човек. „На другия номер“ и „на друг номер“ са негови. */
const NE_NA_DRUG = "(?! na (?:nyako[iy] )?drug(?:i|igo|go)?(?: hora| klienti| 4ovek)?(?: ,|$))";
/** „Звъннете на“, „пишете на“, „търсете ме на“ в началото на изречение. „Пишете го в черния списък“ не е покана. */
const POKANA = new RegExp(
  `(?:^|, )${PREDI_POKANATA}(?:${LICE} ){0,2}(?:zv[auy]nete|zv[auy]ni|pi6ete|pi6i|obadete|obadi|pot[auy]rsete|pot[auy]rsi|t[auy]rsete|naberete|naberi)(?= |$)(?! (?:, )?(?:si|go|ya|4e)(?: |$))${NE_NA_DRUG}`,
);
/** С някоя от тези думи повелителното не е сигурна покана: „пишете ми всеки ден на …“, „звънете на …, ще ви съдя“. */
export const VSE_PAK_OTKAZ = /(?:^| )(?:sprete|spri|prestan|nikoga|stiga|iztri|zali4|otpi6|s[auy]dya|4erniya spis[auy]k|pove4e ne|ne iskam pove4e|vseki den|postoyano|neprek[auy]s|nepresta)/;

/** „Не, звъннете на 0888…“ след отказа: кани ни да го потърсим. */
export function ePokana(tekst: string): boolean {
  const s = sasZapetai(tekst);
  return POKANA.test(s) && !VSE_PAK_OTKAZ.test(s);
}

/** „Запишете ме“, „чакам обаждане“, „помогнете“, „просто някой да звънне“: вика ни без „звъннете“. Пак само в началото на изречението. */
const VIKA_NI = new RegExp(
  `(?:^|, )${PREDI_POKANATA}(?:zapi6(?:ete|i) (?:me|ni|mi 4as|4as)|4aka(?:m|me) (?:va6eto |va6to )?(?:obajdane|zv[auy]nene)|pomogn(?:ete|i)|nyako[iy] da (?:${LICE} ){0,2}(?:zv[auy]ne|obadi|pot[auy]rsi))(?= |$)`,
);
/** „Запишете ме, че не желая“, „помогнете да спрат обажданията“, „помогнете на друг“. */
const VIKA_ZA_OTKAZ = /(?:^| )(?:4e|ne jela\w*|otkaz|otkaj\w*|nezaint\w*|spr(?:a|at|e|ete|em)|mahn\w*|blok\w*|(?:na|ot) drug\w*)(?: |$)/;

/**
 * Кани ли ни в самото съобщение с отказа: „не ме интересува цената, звъннете 0888…“,
 * „отказвам се да го правя сам, помогнете 0888…“. С номер след „спрете“ важи само `ePokana`.
 */
export function vikaNi(tekst: string): boolean {
  if (ePokana(tekst)) return true;
  const s = sasZapetai(tekst);
  const m = VIKA_NI.exec(s);
  return m !== null && !VSE_PAK_OTKAZ.test(s) && !VIKA_ZA_OTKAZ.test(s.slice(m.index));
}

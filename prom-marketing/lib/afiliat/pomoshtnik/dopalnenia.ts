/* ---------------------------------------------------------------------------
   Допълненията: въпроси, на които Ивайло е отговорил веднъж и важат за всички.

   Търсят се по близост на думите, защото за тях няма писани признаци. Прагът е строг:
   по-добре „не знам“, отколкото чужд отговор. Чиста функция, без мрежа.
--------------------------------------------------------------------------- */

import { dumi, razlika } from "@/lib/chatbot/gotovi/skelet";
import type { Dopalnenie } from "./tipove";

/** Думи без собствено съдържание. Списъкът е изричен, за да се вижда какво не брои. */
const SLUZHEBNI = new Set(
  dumi(
    `и а но или да ли не на за се си ми ме му го ги я и им те ти ви ни нас вас мен теб него нея тях
     от до в във с със по при през под над без пред след към ако че то това тази този тези тия онова
     аз той тя ние вие те съм е сме сте са си бъде беше ще би бих щом като само още вече пак също
     как какво какъв каква какви кво кви колко кога къде кой коя кое кои кого защо дали нали
     има имам имаш имате няма нямам мога може можеш можем можете трябва искам иска искаш
     моя моят моята моето моите мой твоя ваш вашия вашата вашите наш някакъв някаква някой нещо
     един една едно там тук тогава сега много малко всеки всяка всичко всички
     дай дайте кажи кажете значи ами ама бе здравей здравейте здрасти моля благодаря питам въпрос`,
  ),
);

/** Обърнат ли е въпросът: „работи ли линкът“ и „не работи линкът“ имат различен отговор. */
const OBRASHTA = new Set(dumi("не без няма нямам"));
/** За какво пита: „кога е срещата“ и „колко трае срещата“ имат общи думи и различен отговор. */
const PITA = dumi("колко кога къде");

/** Глаголите, чийто корен се сменя: „плащате“ и „платите“, „пускам“ и „пусна“. */
const KORENI: [RegExp, string][] = [
  [/^pla(?:t|6t)\w*$/, "plat"],
  [/^(?:pusk|pusn)\w*$/, "pusk"],
  [/^(?:facebook|feisbuk|fejsbuk|feysbuk)$/, "facebook"],
];
const koren = (d: string): string => KORENI.find(([r]) => r.test(d))?.[1] ?? d;

/**
 * Думи, които са в половината въпроси. Общи са само те („получавам“ и „клиент“) → не е същият въпрос.
 */
const CHESTI = dumi("клиент линк пари получавам програма фирма плащам работя профил комисионна сделка човек").map((d) => koren(d).slice(0, 5));
const eChesta = (d: string): boolean => CHESTI.some((c) => d.startsWith(c));

/** Остане ли само нещо от тези в единия въпрос, разликата не е в темата. */
const NE_RAZLICHAVAT = ["pusk", "plat", "platena", "reklama"];
const razlichava = (d: string): boolean => !eChesta(d) && !NE_RAZLICHAVAT.some((x) => d.startsWith(x));

const NAI_MALKO_OBSHTI = 2;
/** Каква част от по-краткия въпрос да се намира в другия. */
const OT_PO_KRATKIYA = 0.6;
/** И от по-дългия: три думи, пръснати в дълъг разказ, не правят същия въпрос. */
const OT_PO_DALGIYA = 0.34;

/** Една и съща дума в друга форма („реклама“ и „рекламирам“) или с дребна грешка. */
function sashta(a: string, b: string): boolean {
  if (a === b) return true;
  const kasa = Math.min(a.length, b.length);
  let obshto = 0;
  while (obshto < kasa && a[obshto] === b[obshto]) obshto++;
  if (obshto >= 4 && obshto / kasa >= 2 / 3) return true;
  const tavan = kasa >= 9 ? 2 : kasa >= 6 ? 1 : 0;
  return tavan > 0 && a[0] === b[0] && razlika(a, b, tavan) <= tavan;
}

interface Razglobeno {
  cyal: string;
  sadarzhatelni: string[];
  /** Отрича ли и за какво пита: трябва да са еднакви. */
  vid: string;
  /** Числата, подредени: „15 процента“ и „20 процента“ са различни въпроси. */
  chisla: string;
}

function razglobi(tekst: string): Razglobeno {
  const d = dumi(tekst);
  return {
    cyal: d.join(" "),
    sadarzhatelni: [...new Set(d.filter((x) => x.length > 1 && !SLUZHEBNI.has(x)).map(koren))],
    chisla: d.filter((x) => /^\d+$/.test(x)).sort().join(" "),
    vid: [d.some((x) => OBRASHTA.has(x)) ? "не" : "", ...PITA.filter((x) => d.includes(x))].join(" "),
  };
}

/** Близост от 0 до 1; 0, ако не е същият въпрос. */
function blizost(a: Razglobeno, b: Razglobeno): number {
  if (!a.cyal || !b.cyal) return 0;
  if (a.cyal === b.cyal) return 1;
  if (a.vid !== b.vid || a.chisla !== b.chisla) return 0;
  const svobodni = [...b.sadarzhatelni];
  let obshti = 0;
  let harakterni = 0;
  for (const d of a.sadarzhatelni) {
    const i = svobodni.findIndex((x) => sashta(d, x));
    if (i < 0) continue;
    if (!eChesta(d)) harakterni++;
    svobodni.splice(i, 1);
    obshti++;
  }
  if (harakterni === 0) return 0;
  // „в Румъния“ и „в Гърция“: щом всеки въпрос има своя дума, която липсва в другия, питат за различно
  const samo = (x: Razglobeno, y: Razglobeno): boolean => x.sadarzhatelni.some((d) => razlichava(d) && !y.sadarzhatelni.some((e) => sashta(d, e)));
  if (samo(a, b) && samo(b, a)) return 0;
  const kratak = Math.min(a.sadarzhatelni.length, b.sadarzhatelni.length);
  const dalag = Math.max(a.sadarzhatelni.length, b.sadarzhatelni.length);
  // една обща дума стига само когато и двата въпроса са само за нея: „пенсионер съм“
  if (obshti < NAI_MALKO_OBSHTI && dalag > 1) return 0;
  if (obshti / kratak < OT_PO_KRATKIYA || obshti / dalag < OT_PO_DALGIYA) return 0;
  // под 1: дословният въпрос винаги е пред приблизителния
  return Math.min(0.99, (2 * obshti) / (kratak + dalag));
}

/** Най-близкото допълнение над прага, или null. При равенство печели по-горното. */
export function nameriDopalnenie(tekst: string, dop: readonly Dopalnenie[]): Dopalnenie | null {
  const v = razglobi(tekst);
  let nai = 0;
  let koe: Dopalnenie | null = null;
  for (const d of dop) {
    for (const red of [d.vapros, ...d.oshte]) {
      const b = blizost(v, razglobi(red));
      if (b > nai) {
        nai = b;
        koe = d;
      }
    }
  }
  return koe;
}

/** Допълнение, зададено дума по дума (без значение от азбука и препинателни знаци), или null. */
export function tochnoDopalnenie(tekst: string, dop: readonly Dopalnenie[]): Dopalnenie | null {
  const cyal = razglobi(tekst).cyal;
  if (!cyal) return null;
  return dop.find((d) => [d.vapros, ...d.oshte].some((red) => razglobi(red).cyal === cyal)) ?? null;
}

/* ---------------------------------------------------------------------------
   Намекът за отказ: „стига вече“, „салон, спрете“, „спрте“, „оставете ме“.

   Широк е нарочно. Невинно изречение, което мине оттук, получава отговора на ядрото;
   пропуснат отказ продава на човек, който е казал „спрете“.
   Ползва се само през zakon.ts. Файлът се пипа само с проверка.
--------------------------------------------------------------------------- */

import { skelet } from "../skelet";

const KRAY = "(?= |$)";
const LICE = "(?:mi|me|ni|se|go|ya|vi)";
/** Глаголите, с които ни казват да не ги търсим, и с правописна грешка в края. */
const TARSENE = "(?:zv[auy]n|pi6|pis[auy]|t[auy]rs|obajd|obad|pra6t|prat|izpra|bezpok|zanimav|tormoz|dosajd|dosad|pritesn|zaka4)";
/** „Те“ го правят, а не ние: „клиентите не ми пишат“. */
const TE = "(?:obajdat|pi6at|zv[auy]n(?:ya|ia|a)t|t[auy]rs(?:ya|ia)t|obad(?:ya|ia)t)";
/** „Не искам да изпускам обаждания“, „не искам да чакам“: собственикът казва какво го мъчи. */
const BOLKA = " da (?:izpusk|izpusn|propusk|propusn|gub|zagub|4aka|vdiga)";
const NAMEK = new RegExp(
  `(?:^| )(?:${[
    // спрете, спри, спирайте, спираме, спрях. „Справка“ и „справяте“ не са тук
    `spr(?:ete|yte|ite|i|e6|em|eme|a|at|(?:yah|yahte|iah|iahte)(?! reklam))${KRAY}`,
    // изпусната или разменена буква: „спрте“, „спреет“, „сперте“
    `(?:sprte|spret|sprt|sperte|spert|srpete|cpete|seprte|psrete|sprere|spreti)${KRAY}`,
    // „как спирам абонамента“ и „спира ли да работи нощем“ питат
    "spira(?!m abonament| li )[a-z]*",
    `stop(?! kad[auy]r)${KRAY}`,
    `stiga${KRAY}`,
    `ostav[a-z]* (?:${LICE} )*(?:mi|me|ni)${KRAY}`,
    "(?:mi|me|ni) ostav[a-z]*",
    "prestan[a-z]*",
    "prekrat(?!yavat? dogovor|iavat? dogovor)[a-z]*",
    "preustanov[a-z]*",
    "(?:pre)?mahn[a-z]*",
    "(?!iztri(?:ya|ia) star)(?:(?:iz|za)(?:tri|li4)|tri(?:y|i)te)[a-z]*",
    `pisna (?:mi|ni)${KRAY}`,
    `(?:razkara|maha)(?:y|i)(?:te)?${KRAY}`,
    "otpi[6s][a-z]*",
    `(?:nede|nemo)(?:y|i)(?:te)?${KRAY}`,
    // „забравихме“ и „забравих да питам“ не са тук
    `zabrav(?:i|ete)${KRAY}`,
    // не ви искам · не искам · не желая · не ща · няма да ви ползвам
    `ne (?:[^ ]+ ){0,3}(?:iska(?:m|me)|jela(?:ya|ia|em|eme)|polzva(?:m|me)|6ta|6tem|6teme)${KRAY}(?!${BOLKA})`,
    `n(?:ya|ia|a)ma (?:da )?(?:[^ ]+ ){0,3}polzva(?:m|me)${KRAY}`,
    // „не ми се обаждат клиенти“ е болката му, а „да не ми се обаждат“ е отказ
    `ne (?:${LICE} )+(?!${TE}${KRAY})${TARSENE}[a-z]*`,
    `da ne (?:${LICE} )+${TARSENE}[a-z]*`,
    // „неми звънете“, „неме търсете“
    `ne(?:mi|me|ni) (?:${LICE} )*${TARSENE}[a-z]*`,
    `ne ${TARSENE}[a-z]*(?:te|i)${KRAY}`,
    // да не сте ми писали
    `da ne (?:ste|si|sa) (?:mi|me|ni)${KRAY}`,
    `otkaj[a-z]* me${KRAY}`,
    `blokira(?:m|me|h|hme) (?:vi|te|go)${KRAY}`,
    `(?:vi|te|go) blokira(?:m|me|h|hme)${KRAY}`,
    `(?:podam|podavam|puskam|pusna|pi6a) jalba`,
    "opla4a",
    "kzld",
    "ml[auy]kn[a-z]*",
    // не съм заинтересован · не се интересувам · не ме интересувате · не ми трябвате · нямам нужда от вас
    "ne (?:s[auy]m |sme )?zainteresovan",
    "ne (?:se|me|ni) interesuva",
    `(?:s[auy]m|sme) ne zainteresovan`,
    `ne (?:mi|ni) tr(?:ya|ia|a)bvate${KRAY}`,
    `n(?:ya|ia|a)ma(?:m|me) nujda ot (?:vas|vi|teb)${KRAY}`,
    // без повече съобщения · никакви обаждания. Голото „без обаждания“ е само цяло съобщение
    "(?:bez|nikakvi) pove4e (?:obajdani|saob6teni|sob6teni|syob6teni|suob6teni|imeyl|meyl|pisma|reklami)",
    "nikakvi (?:obajdani|s[auy]?ob6teni)[a-z]* (?:pove4e|ot vas)",
    // нямам интерес · отказвам · забранявам ви
    `n(?:ya|ia|a)ma(?:m|me)(?: nikak[auy]v)? interes${KRAY}`,
    "ne proya?vyavam(?:e)? interes",
    `otkazva(?:m|me)${KRAY}(?! klient| por[auy]4k| zayavk)`,
    "zabran(?:ya|ia)va(?:m|me) (?:vi )?da (?:mi|me|ni)",
    `(?:izklu4ete|izkly?u4ete|otstranete|izvadete) (?:me|ni)${KRAY}`,
    "da b[auy]da zabraven",
    // досаждате ми · омръзна ми · уморих се от вас
    `(?:dosajdate|dosajda6) (?:mi|ni)${KRAY}`,
    `(?:tormozite|tormozi6) (?:me|ni)${KRAY}`,
    // „омръзна ми старият сайт“ и „омръзна ми да вдигам“ са за работата му
    "omr[auy]zna(?:hte)? (?:mi|ni)(?= ot (?:vas|teb|obajd)|$)",
    `umorih se ot (?:vas|teb)${KRAY}`,
    "prikly?u4ihme",
    "kray na razgovora",
    `zareje?(?:te|i) (?:me|ni)${KRAY}`,
    `mani me${KRAY}`,
    `otka4(?:ete|i) se${KRAY}`,
    `kzp${KRAY}`,
    // правописни грешки
    `(?:ostvete|osavete) (?:me|ni)${KRAY}`,
    `(?:prestnete|prstanete|presatnete)${KRAY}`,
    `ni (?:mi|me) ${TARSENE}[a-z]*(?:te|i)${KRAY}`,
    `ne(?:mi|me|ni)${TARSENE}[a-z]*(?:te|i)${KRAY}`,
    // английски
    "go away",
    `enough${KRAY}`,
    "leave (?:me|us)",
    "not interested",
    "do(?: not| n t|nt| n) (?:ever )?(?:cal|cont|tekst|mes|vrit|email|bother)",
  ].join("|")})`,
);
/** Само като цяло съобщение: „край“ и „отказ“ в изречение са друго. „No“ и „но“ са една дума в скелета. */
const CYAL = /^(?:(?:molya|dobre|ok|okey|yasno|razbrah|nikoe) )*(?:bez obajdaniy?a|dosta|basta|4ao|otkaz|kray|kraj|krai|dostat[auy]4no|no|spete|iztri[iy]?|spr)(?: (?:molya|ve4e))?$/;

/** „С п р е т е“, „с.п.р.е.т.е“ → „спрете“. null, ако не е изписано буква по буква. */
function sabrano(tekst: string): string | null {
  const bukvi = tekst.trim().split(/[\s.,*_\-–—!]+/u).filter(Boolean);
  return bukvi.length >= 4 && bukvi.every((b) => /^\p{L}$/u.test(b)) ? bukvi.join("") : null;
}

export function namekZaOtkaz(tekst: string): boolean {
  const s = skelet(tekst);
  if (NAMEK.test(s) || CYAL.test(s)) return true;
  const cyalo = sabrano(tekst);
  return cyalo !== null && NAMEK.test(skelet(cyalo));
}

/** Поканата стои в началото на просто изречение: „не ми пишете, звъннете ми след 17“. */
const POKANA = /^(?:(?:a|no|ami|po|dobre|molya|prosto|napravo|samo|sega) )*(?:(?:mi|me|ni|se) )?(?:zv[auy]n(?:ete|i)|obad(?:ete|i)|pot[auy]rs(?:ete|i)|naber(?:ete|i))(?= |$)/;
/** До някоя от тези поканата не важи: „спрете да ми пишете, звъннете на шефа ми“. */
const TVARDO = /(?:^| )(?:spr|spir|stop|stiga|prestan|prekrat|preustanov|iztri|zali4|(?:pre)?mahn|otpi[6s]|pisna|nikoga|kzld|nede[iy]|blokira)/;

/** Не иска писма или чакане, но ни кани да го потърсим. */
export function kaniNi(tekst: string): boolean {
  return !TVARDO.test(skelet(tekst)) && tekst.split(/[,.;:!?…\n\r]+|\s[-–—]+\s/).some((c) => POKANA.test(skelet(c)));
}

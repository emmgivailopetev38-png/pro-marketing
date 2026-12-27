/* Знакът „говорим за човек без фирма“ (Sastoyanie.bezFirma): кога се вдига и кога пада.
   Вдига го тема за обучението, „без фирма“ в изречението или ясната новина, че фирма няма („той няма фирма“).
   Пада само с бутон към тема за фирми и при „Нов разговор“. Свободният текст не го сваля (виж долу защо). */

import { skelet } from "@/lib/chatbot/gotovi/skelet";

/** „Без фирма“, „няма фирма“, „не е фирма“; „нямам фирма“ е за самия партньор. */
const BEZ_FIRMA = /(?:^| )(?:bez|nyamat?|niamat?|ne e|ne sa) (?:svoya |sobstvena |negova |nikakva )?(?:firm[ai]|biznes)(?: |$)/;
/** Пише за себе си: как ще му платят и може ли да участва. „Познатите ми нямат фирма“ пита къде да търси. */
const ZA_SEBE_SI = /(?:^| )(?:az|sum|nyamam|niamam|na men|za men|mi pla\w*|me|poznati|poznatite|u4astvam|kato partnyor\w*)(?: |$)/;
/** Комисионната и данъците са на партньора, освен ако изречението назовава човека: „колко взимам за човек без фирма“. */
const SVOI_PARI = /(?:^| )(?:komision\w*|dan[auy][ck]\w*)(?: |$)/;
const ZA_CHOVEKA = /(?:^| )(?:4ovek\w*|hora\w*|nego|neya|tyah|poznat\w*|priyatel\w*|kole[gj]\w*|klient\w*|toy|tya|te)(?: |$)/;
/** Партньор без фирма пита за своята комисионна и данъци: „без фирма, как се плаща комисионната“. */
export const svoitePariBezFirma = (s: string): boolean => BEZ_FIRMA.test(s) && SVOI_PARI.test(s) && !ZA_CHOVEKA.test(s);
const zaSebeSi = (s: string): boolean => ZA_SEBE_SI.test(s) || (SVOI_PARI.test(s) && !ZA_CHOVEKA.test(s));

/** Цялото изречение е новината, че фирма няма: „той няма фирма“, „всъщност няма фирма“, „студент е“, „на трудов договор е“.
    За себе си партньорът пише „нямам фирма“ и „студент съм“, а голата дума („студент“, „без фирма“, „физическо лице“)
    е негов въпрос за участието и плащането: те не минават оттук. */
const KAKAV_E = "(?:bez (?:firma|biznes)|student\\w*|bezrabot\\w*|pensioner\\w*|na trudov dogovor|fizi4esko lice)";
const NYAMA_FIRMA = new RegExp(
  "^(?:(?:a|i|ama|ami|ok|okaza|okazva|izleze|vsa6tnost|se|4e|toy|tya|te|4ovekat|to|si|ve4e|sega|vse|pak|kaza|kazva|mi|prosto|samo|o6te) )*" +
    "(?:(?:nyamat?|niamat?) (?:si )?(?:(?:svoya|sobstvena|nikakva) )?(?:firma|biznes)|(?:firma|biznes) (?:nyamat?|niamat?)" +
    `|(?:e|sa) ${KAKAV_E}|${KAKAV_E} (?:e|sa))(?: sbarkah| vsa6tnost)?$`,
);
export const yasnoBezFirma = (s: string): boolean => NYAMA_FIRMA.test(s);

/** За човек без фирма ли е въпросът сам по себе си. */
export const kazvaBezFirma = (s: string): boolean => (BEZ_FIRMA.test(s) && !zaSebeSi(s)) || NYAMA_FIRMA.test(s);

/** Само новината, че фирма все пак има: „оказа се че има фирма“, „всъщност тя си има фирма“. */
const IMA_FIRMA =
  /^(?:(?:a|i|ama|ami|ok|okaza|okazva|izleze|vsa6tnost|se|4e|toy|tya|te|4ovekat|to|si|ve4e|sega|vse|pak|kaza|kazva|mi) )*(?:imat?(?: si)? (?:(?:svoya|sobstvena|malka|registrirana) )*(?:firma|biznes)|(?:e|sa) (?:(?:svoya|sobstvena|malka|registrirana) )*firma)(?: ve4e| vsa6tnost)?$/;

/** Не са фирма на клиента: „без фирма“, фирмата на партньора, нашата фирма и нашият екип, и работното място на човека. */
const NE_E_NEGOVA = [
  new RegExp(BEZ_FIRMA.source, "g"),
  /(?:^| )ne (?:e|sa) sobstveni\w*/g,
  /(?:^| )(?:nyamam|niamam|moya(?:ta)?|va6a(?:ta)?|na6a(?:ta)?|tvoya(?:ta)?) firma(?:ta)?(?= |$)/g,
  /(?:^| )firmata (?:vi|mi)(?= |$)/g,
  /(?:^| )va6\w* (?:ekip|slujitel|4ovek|personal|biznes)\w*/g,
  /(?:^| )(?:ekip|slujitel|personal)\w* vi(?= |$)/g,
  /(?:^| )(?:4ovek|nyakoy|koy|konsultant) ot ekipa(?= |$)/g,
  /(?:^| )(?:e|bil|bila) slujitel\w*(?: (?:v|vav|na)(?: goly[ae]m\w*| malk\w*| edna)? firm\w*)?/g,
  /(?:^| )raboti(?:la|l|at)? (?:v|vav|pri|za|kato)(?: (?:edin|edna|edno|goly[ae]m\w*|malk\w*|4ujd\w*))? \w+(?: firma)?/g,
];
const NAZOVAVA_FIRMA =
  /(?:^| )(?:firm\w*|sobstveni\w*|slujitel\w*|personal\w*|rabotni[4ck]\w*|biznes\w*|ekip|ekipi|za ekipa|ekipa (?:mu|i|im)|(?:s|sas|ima) \d+ (?:du6i|4ove\w*)|drug(?:iya|iyat)? (?:klient|vapros|slu4ay)|kantora s \w+ (?:du6i|4ove\w*))(?: |$)/;

/**
 * Хората, на които пишем за обучението: занаятът им не е фирма. „Маникюристка“ и „фотограф“ оставят
 * разговора за човека, а „салон“ и „счетоводна кантора“ само подсказват бутона „Питам за фирма“. „Уроци“ и „школа“ са за самото обучение.
 */
const ZANAYAT =
  /^(?:mani[kc]\w*|pedi[kc]\w*|migli|friz[iy]?[oy]\w*|kozmeti[4k]\w*|grimy?[oy]r\w*|masajist\w*|tatuist\w*|s[4c]etovoditel\w*|advokat(?:i|a|at|ka|ite|kata)?|arhitekt(?:i|a|at|ka|ite|kata)?|yurist\w*|u4itel\w*|trenyor\w*|fotograf\w*|videograf\w*|psiholog\w*|(?:psiho|fizio|kinezi)?terapevt\w*|kou4\w*|lektor\w*|mentor\w*|blogar\w*|influens\w*|prevoda4\w*|frilans\w*|dizayner\w*|dekorator\w*|uroci|kurs\w*|u4ebni?ya?t?|6kol[ai]\w*)$/;
const DUMA = /[\p{L}\p{N}]+/gu;
/** Изречението без занаятите: каквото остане, може да е бранш. */
const bezZanayat = (tekst: string): string => tekst.replace(DUMA, (d) => (ZANAYAT.test(skelet(d)) ? " " : d));

/* В нишката за човек без фирма свободният текст НЕ сваля знака. Пет независими проверки пробиха всяко правило,
   което гадае: „салон“, „собственик на салона е шефката й“, „друг клиент на салона я препоръча“, „това е за фирма“,
   „всичко е бизнес“, „те имат фирма“ (родителите). Знакът пада само с бутон към тема за фирми. Ясната новина
   („оказа се че има фирма“, „питам за фирма“) само показва бутона „Питам за фирма“, за да мине партньорът с едно натискане. */

/** Цялото изречение: „за фирма“, „питам за фирма“, „това е фирма“, „фирма е“. „Това е за фирма“ може да е за отговора. */
const ZA_FIRMA_E = /^(?:(?:a|i|ami|ama|sega|ve4e) )*(?:(?:pitam )?za firma|(?:(?:tova|toy|tya|to) )?(?:e firma|firma e))$/;

/** Ясно казано, че фирма има: „оказа се че има фирма“, „питам за фирма“. */
const yasnoZaFirma = (s: string): boolean => IMA_FIRMA.test(s) || ZA_FIRMA_E.test(s);

/** Изречението споменава фирма или бранш (темите за браншовете, с думите от temi/branshove-dumi.ts). */
export function namekvaFirma(tekst: string, eBransh: (tekst: string) => boolean): boolean {
  let s = skelet(tekst);
  const rabotiV = NE_E_NEGOVA.at(-1)!;
  const naRabota = s.search(rabotiV) >= 0;
  for (const re of NE_E_NEGOVA) s = s.replace(re, " ");
  s = s.replace(/ +/g, " ");
  return NAZOVAVA_FIRMA.test(s) || (!naRabota && eBransh(bezZanayat(tekst)));
}

/** Ясната новина в цяло изречение, че фирма има. Не сваля знака: само показва бутона. Въпросът не е новина. */
export const kazvaFirma = (tekst: string): boolean => !/[?？❓❔⁉]/u.test(tekst) && yasnoZaFirma(skelet(tekst));

/** Голото „без фирма“ след въпрос за парите на партньора е неговият отговор за себе си („как ми плащате“ → „без фирма“). */
const GOLO_BEZ_FIRMA = /^(?:(?:a|i|ami|ama|az) )*(?:bez|s|sas) (?:firma|biznes)$/;
export const goloBezFirma = (s: string): boolean => GOLO_BEZ_FIRMA.test(s);

/** Думи за собствен бизнес и за нов клиент: с тях подсказваме бутона и когато отговорът е текст за обучението. */
const SVOY_BIZNES = /(?:^| )(?:sobstven\w*|svo[yi]\w*|svoe\w*|nein\w*|negov\w*|tehen|tyahn\w*|firm\w*|biznes\w*|ima|imat|imam|d[auy]rji|d[auy]rjat|pritejava\w*|otvori\w*|drug\w* (?:klient|slu4ay))(?: |$)/;
export const kazvaSvoyBiznes = (s: string): boolean => SVOY_BIZNES.test(s);

/* ---------------------------------------------------------------------------
   Човекът е поискал да не го търсим и пак пише. Какво казва с новото съобщение:
   кани ни да го потърсим, довършва отказа или просто е учтив?

   Едно правило за прозореца (useChat.ts) и за сървъра (razgovor.ts). Прозорецът казва на
   човека едно, сървърът пише на екипа: с две правила единият обещаваше обаждане там,
   където другият записваше отказ.

   Чисти функции. Важат САМО след предишен отказ; в другите разговори никой не ги пита.
   Гледат скелета (skelet.ts), затова хващат и шльокавицата. Запетаите остават като отделна
   дума: „не, звъннете“ и „не звъннете“ са различни неща.
--------------------------------------------------------------------------- */

import { chat, KLUCH_KONTAKT, KLUCH_NERAZBRAN, type Rezultat } from "./index";
import { bezKontakti } from "./kontakt";
import { skelet } from "./skelet";

/** Намерението „спрете да ме търсите“. */
export const KLUCH_OTKAZ = "iztrii-danni";

/** „Не, звъннете на“ → „ne , zvanete na“. В скелета ш е 6, ч е 4, щ е 6t, а двойната буква е една. */
function sasZapetai(tekst: string): string {
  return tekst
    .split(/[,.;:!?\n\u2010-\u2015]+|\s-\s/)
    .map(skelet)
    .filter(Boolean)
    .join(" , ");
}

const LICE = "(?:mi|me|ni|se)";
/** Каквото стои пред поканата, без да я променя. „Не“ го няма: „не звъннете на 0888…“ без запетая е отказ. */
const PREDI_POKANATA = "(?:(?:molya|vi|dobre|ok|okey|no|a|ami|ama|po dobre|prosto|napravo|sega|vse pak) )*";
/** „Звъннете на“, „пишете на“, „търсете ме на“ в началото на изречение. „Пишете го в черния списък“ не е покана. */
const POKANA = new RegExp(
  `(?:^|, )${PREDI_POKANATA}(?:${LICE} ){0,2}(?:zv[auy]nete|zv[auy]ni|pi6ete|pi6i|obadete|obadi|pot[auy]rsete|pot[auy]rsi|t[auy]rsete|naberete|naberi)(?= |$)(?! (?:, )?(?:si|go|ya|4e)(?: |$))`,
);
/** С някоя от тези думи повелителното не е сигурна покана: „пишете ми всеки ден на …“, „звънете на …, ще ви съдя“. */
const VSE_PAK_OTKAZ = /(?:^| )(?:sprete|spri|prestan|nikoga|stiga|iztri|zali4|otpi6|s[auy]dya|4erniya spis[auy]k|pove4e ne|ne iskam pove4e|vseki den|postoyano|neprek[auy]s|nepresta)/;

/** „Не, звъннете на 0888…“ след отказа: кани ни да го потърсим. */
function ePokana(tekst: string): boolean {
  const s = sasZapetai(tekst);
  return POKANA.test(s) && !VSE_PAK_OTKAZ.test(s);
}

const SEGASHNO = "(?:zv[auy]ni(?:te|6)|obajda(?:te|6)|t[auy]rsi(?:te|6)|bezpokoi(?:te|6)|zanimava(?:te|6))";
const E_SEGASHNO = new RegExp(`^${SEGASHNO}$`);
/** „Номерът, на който ми звъните“, „имейлът, на който пишете“, „телефонът, на който ми звъняхте“. */
const NA_KOYTO = new RegExp(
  `(?:^| )na ko(?:[iyj]|ya|e)to (?:(?:${LICE}|ste) ){0,3}(?:${SEGASHNO}|zv[auy]nete|pi6e(?:te|6)|pra6ta(?:te|6)|zv[auy]n(?:ya|a|e)hte|zv[auy]neli|obajdahte|t[auy]rs[ie]hte|pisahte|pisali)(?= |$)`,
);
/** Пред глагола: не казва, че звъним сега („да ми звъните“, „ще ми звъните“, „още не ми звъните“). */
const NE_E_SEGA = new Set(["da", "6te", "ako", "kogato", "kato", "6tom", "koga", "ne", "dobre", "molya", "moje"]);
const PO_KASNO = /(?:^| )(?:utre|vdrugiden|dove4era)(?: |$)/;

/**
 * „Номерът, на който ми звъните, е 0888…“, „звъните ми на 0888…“: описва обажданията, които иска да спрат.
 * Иска „ми“, „ме“ или „ни“ до глагола: „звъните ли и в събота“ е въпрос.
 */
function opisvaObazhdaniyata(tekst: string): boolean {
  const s = sasZapetai(tekst);
  if (NA_KOYTO.test(s)) return true;
  if (PO_KASNO.test(s)) return false;
  const d = s.split(" ");
  const eLice = (x: string | undefined) => x === "mi" || x === "me" || x === "ni" || x === "se";
  return d.some((duma, i) => {
    if (!E_SEGASHNO.test(duma)) return false;
    let l = i - 1;
    while (eLice(d[l])) l--;
    let r = i + 1;
    while (eLice(d[r])) r++;
    const komu = [...d.slice(l + 1, i), ...d.slice(i + 1, r)].some((x) => x !== "se");
    if (!komu || d[r] === "li") return false;
    while (d[l] === "vie" || d[l] === ",") l--;
    return !NE_E_SEGA.has(d[l] ?? "");
  });
}

/** Оттук нагоре текстът около номера казва нещо ясно („искам оферта“), а не „ок“ или „телефонът ми е“. */
const YASNO = 2;
/** „Искам чатбот“, „трябва ми CRM“. „Искам да махнете…“ и „не искам реклами“ не са такива. */
const ISKA = /(?:^| )(?:iskame?|interesuva (?:me|ni)|tryabva (?:mi|ni)) (?!da )/;
const NE_ISKA = /(?:^| )ne (?:iskame?|(?:mi|me|ni) )/;
const ZA_KONTAKTA = new Set(["telefon", "kontakt"]);

/** Поиска ли услуга заедно с номера, формата се отваря и при слабо познато желание: без нея лийдът се губи. */
function iskaUsluga(bez: string, r: Rezultat): boolean {
  const s = skelet(bez);
  return r.tochki >= 1 && !ZA_KONTAKTA.has(r.namerenie) && ISKA.test(s) && !NE_ISKA.test(s);
}

/**
 * Отказ ли е съобщението след предишен отказ. „Спрете“, а после „0888…“: номерът казва кого да спрем
 * и не е нов лийд, освен ако човекът ни кани („не, звъннете на 0888…“) или пише и друго ясно
 * („искам оферта, 0888…“). „На който ми звъните“ е за същите обаждания.
 * `r` е отговорът на двигателя за същото съобщение.
 */
export function eOtkazSledOtkaz(tekst: string, r: Rezultat): boolean {
  if (r.spri) return true;
  if (r.namerenie !== KLUCH_KONTAKT) return false;
  const bez = bezKontakti(tekst);
  if (ePokana(bez)) return false;
  if (opisvaObazhdaniyata(bez)) return true;
  const samo = chat.otgovori({ tekst: bez });
  // „не ме интересува“ след „спрете“ само потвърждава отказа
  return samo.bezForma === true || (samo.tochki < YASNO && !iskaUsluga(bez, samo));
}

/** Любезностите и „не разбрах“ не са ново запитване. */
const LYUBEZNO = new Set([KLUCH_NERAZBRAN, "da", "dobre", "yasno", "blagodarya", "dovizhdane", "pozdrav"]);
/** „Имам въпрос“, „може ли да попитам“, „помогнете“, „да, интересува ме“: започва нов разговор. */
const PAK_PITA = /(?:^| )(?:v[auy]pros|(?:po|za)?pitam|pomo(?:6t|gn)|interes)/;

/**
 * Важи ли отказът и след това съобщение. „Ок“, „благодаря“ и „Иван Петров“ не го отменят;
 * нов въпрос или отговор, който отваря формата, го отменят.
 */
export function oshteVazhi(tekst: string, r: Rezultat): boolean {
  if (r.spri) return true;
  return r.deistvie?.vid !== "forma" && LYUBEZNO.has(r.namerenie) && !PAK_PITA.test(skelet(tekst));
}

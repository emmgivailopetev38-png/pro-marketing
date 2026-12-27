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
import { DOP_VAZRAZHENIYA } from "./baza-vazrazheniya";
import { bezKontakti } from "./kontakt";
import { ePokana, LICE, sasZapetai, vikaNi, VSE_PAK_OTKAZ } from "./pokana";
import { skelet } from "./skelet";

/** Намерението „спрете да ме търсите“. */
export const KLUCH_OTKAZ = "iztrii-danni";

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
/** „Интересува ме, 0888…“, „готов съм да говорим“: вече иска да го потърсим. */
const INTERES =
  /(?:^| )(?:interesuva (?:me|ni)|(?:me|ni) interesuva|interesuvame? se|zainteresovan[aio]? (?:s[auy]m|sme)|(?:s[auy]m|sme) zainteresovan[aio]?|(?:(?:gotov[aio]?|s[auy]glas(?:en|na|ni)) (?:s[auy]m|sme)|(?:s[auy]m|sme) (?:gotov[aio]?|s[auy]glas(?:en|na|ni)))(?: za razgovor| da (?:po|raz)?govor\w*| da se 4uem| da zapo4n\w*| da opita\w*| da (?:pro|iz)bvam\w*|$))(?: |$)/;
/** „Промених си мнението“, „размислих“: важи, ако до него няма ново „не искам“. */
const RAZMISLI = /(?:^| )(?:promeni(?:h|hme) (?:si )?(?:mnenieto|re6enieto)|(?:raz|pre)misli(?:h|hme))(?: |$)/;
/**
 * „Размислих, не искам“, „размислих, недейте“, „размислих, няма нужда“: отказът е в съседното изречение.
 * „Размислих, не искам да чакам“ и „размислих, не е лоша идея“ не са отказ.
 */
const PAK_NE =
  /(?:^| )(?:ne (?:(?:mi|me|ni|ve4e|pove4e|sega|vi) )*(?:iskame?|jela(?:ya|ia|em)|tr(?:ya|ia|a)bva|interesuva)(?! da (?:pi6|4aka|gub|izpus|propus|otlaga|otlaja))|ne (?:to4no )?sega|ne moga$|ne (?:s[auy]m|sme) zainteresovan\w*|ne se interesuvam|nyama (?:nujda|smis[auy]l)|nyamame? (?:nujda|interes)|nede(?:y|i)(?:te)?|nemo(?:y|i)(?:te)?|otkazva(?:m|me)|otkaj\w*|(?:pre)?mahn\w*|ostav(?:ete|i)|nyama da|ne e za|ne stava|stiga|zabravete)(?: |$)/;
/** „Размислих, не“, „размислих, по-добре не“. */
const SAMO_NE = /(?:^| )ne$/;
const ISKA_RAZGOVOR = /(?:^| )(?:iskame?|predpo4itame?) da (?:(?:po|raz)?govor|se 4uem)/;
/** „Не ме интересува“ и „размислих и не искам“ не са такива. Гледа се в простото изречение: „не, интересува ме“ кани. */
const OTRECHENO = /(?:^| )(?:ne|nito|nikak|ni6to)(?: |$)/;

function razmisli(tekst: string): boolean {
  const s = sasZapetai(tekst);
  if (VSE_PAK_OTKAZ.test(s)) return false;
  const c = s.split(" , ");
  if (c.some((x) => (INTERES.test(x) || ISKA_RAZGOVOR.test(x)) && !OTRECHENO.test(x))) return true;
  const i = c.findIndex((x) => RAZMISLI.test(x) && !OTRECHENO.test(x));
  if (i < 0) return false;
  // „размислих, не искам чатбот, искам сайт“ иска нещо
  if (c.some((x) => (ISKA.test(x) || ISKA_RAZGOVOR.test(x)) && !NE_ISKA.test(x))) return true;
  // „не искам, но размислих“: важи казаното след „размислих“
  // „промених си мнението и отказвам“: отказът може да е и в същото изречение, след „размислих“
  const m = RAZMISLI.exec(c[i]);
  const sashtoto = m ? c[i].slice(m.index + m[0].length).trim() : "";
  return ![sashtoto, ...c.slice(i + 1)].some((x) => PAK_NE.test(x) || SAMO_NE.test(x));
}

const ZA_KONTAKTA = new Set(["telefon", "kontakt"]);

const iska = (s: string): boolean => ISKA.test(s) && !NE_ISKA.test(s);

/** Поиска ли услуга заедно с номера, формата се отваря и при слабо познато желание: без нея лийдът се губи. */
function iskaUsluga(bez: string, r: Rezultat): boolean {
  return r.tochki >= 1 && !ZA_KONTAKTA.has(r.namerenie) && iska(skelet(bez));
}

/**
 * Отказ ли е съобщението след предишен отказ. „Спрете“, а после „0888…“: номерът казва кого да спрем
 * и не е нов лийд, освен ако човекът ни кани („не, звъннете на 0888…“) или пише и друго ясно
 * („искам оферта, 0888…“). „На който ми звъните“ е за същите обаждания.
 * `r` е отговорът на двигателя за същото съобщение.
 */
export function eOtkazSledOtkaz(tekst: string, r: Rezultat): boolean {
  // отказът с номер („не ща 0888…“) не отваря формата и пак е отказ
  if (r.spri || (r.bezForma && r.sKontakt)) return true;
  if (r.namerenie !== KLUCH_KONTAKT) return false;
  const bez = bezKontakti(tekst);
  if (ePokana(bez)) return false;
  const samo = chat.otgovori({ tekst: bez });
  if (razmisli(bez) && !samo.bezForma) return false;
  if (opisvaObazhdaniyata(bez)) return true;
  // „не ме интересува“ след „спрете“ само потвърждава отказа
  // „казвам се Мария, 0888…“ е учтивост, колкото и точки да носи: не иска нищо. „Да, искам, 0888…“ иска
  // „скъпо е, 0888…“ и „имам си човек, 0888…“ също не искат нищо: възражението не отменя „спрете“
  const uchtivo = samo.namerenie !== "da" && LYUBEZNO.has(samo.namerenie);
  const yasno = samo.tochki >= YASNO && !(uchtivo && !PAK_PITA.test(skelet(bez))) && !eVazrazhenie(bez, samo);
  return samo.bezForma === true || (!yasno && !iskaUsluga(bez, samo));
}

/** Любезностите и „не разбрах“ не са ново запитване. */
const LYUBEZNO = new Set([KLUCH_NERAZBRAN, "da", "dobre", "yasno", "blagodarya", "dovizhdane", "pozdrav"]);
const VAZRAZHENIYA = new Set(DOP_VAZRAZHENIYA.vaprosi?.map((n) => n.kluch));
/** „Имам си човек“ и „не вярвам на AI“ стоят при темите „zamestva“ и „testov-period“, а въпросите там са истински. */
const VAZRAZHENIE_V_TEMA = /(?:^| )(?:imame? (?:si )?(?:4ovek|slujitel)|ne vyarvame?)(?: |$)/;

/** „Имам въпрос, скъпо ли излиза“, „пробвах и не стана, помогнете“. „Какво да питам агенцията“ не пита нас. */
const PITA_NAS = /(?:^| )(?:v[auy]pros|pomo(?:6t|gn))/;

/** Възражение, а не запитване: „скъпо е“, „клиентите не искат робот“, „пробвах, не стана“. */
function eVazrazhenie(tekst: string, r: Rezultat): boolean {
  if (PITA_NAS.test(skelet(tekst)) || vikaNi(tekst)) return false;
  if (VAZRAZHENIYA.has(r.namerenie)) return true;
  return (r.namerenie === "zamestva" || r.namerenie === "testov-period") && VAZRAZHENIE_V_TEMA.test(skelet(tekst));
}

/** „Имам въпрос“, „може ли да попитам“, „помогнете“, „да, интересува ме“: започва нов разговор. */
const PAK_PITA = /(?:^| )(?:v[auy]pros|(?:po|za)?pitam|pomo(?:6t|gn)|interes)/;

/**
 * Важи ли отказът и след това съобщение. „Ок“, „благодаря“ и „Иван Петров“ не го отменят,
 * нито „скъпо е“ и „не ща“: иначе номерът в следващото съобщение щеше да мине за заявка.
 * Нов въпрос или отговор, който отваря формата, го отменят.
 */
export function oshteVazhi(tekst: string, r: Rezultat): boolean {
  if (r.spri) return true;
  if (r.deistvie?.vid === "forma") return false;
  if (LYUBEZNO.has(r.namerenie)) return !PAK_PITA.test(skelet(tekst));
  // „скъпо е, но искам сайт“ и „не ме интересува цената, звъннете“ вече канят
  return (r.bezForma === true || eVazrazhenie(tekst, r)) && !vikaNi(tekst) && !iska(skelet(tekst)) && !razmisli(tekst);
}

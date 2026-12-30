/* Границата „човек без фирма“: на него се предлага само безплатната консултация за AI обучение
   (правилото е над OBUCHENIE в lib/afiliat/tekstove.ts). Докато знакът в разговора е вдигнат
   (granitsa-znak.ts), тук списък по теми и групи решава кой отговор излиза:
     • темите за обучението и темите за самия партньор отговарят както винаги;
     • темите за продаване на фирми не отговарят, на тяхно място идва най-близката за обучението;
     • за останалите се гледа и текстът (втори слой). */

import { skelet } from "@/lib/chatbot/gotovi/skelet";
import { kam as buton, NAPRAVI_PROFIL, o, spored, stranica } from "./blokove";
import { BROI_OBUCHENIE } from "./temi/obuchenie-bez-firma";
import { KLUCH_BEZ_DEMO, KLUCH_GARANCIA } from "./temi/obuchenie-granitsi";
import { KLUCH_DOPALNENIE, type Blok, type Buton, type Kontekst, type Otgovor } from "./tipove";

export const KLUCH_MENYU = "obuchenie-bez-firma";
const CENA = "obuchenie-cena";
const KAKVO_E = "obuchenie-kakvo-e";
const SLED_DA = "obuchenie-sled-da";
const POZNAT = "obuchenie-poznat";
const POST = "obuchenie-post";
const NAPOMNI = "obuchenie-napomnyane";
const SALONI = "obuchenie-vapros-saloni";
const KANTORA = "obuchenie-vapros-kantora";
const OBSHT = "obuchenie-vapros-obsht";

export const eObuchenie = (x: string | null): boolean => !!x && (x === "akademia" || x.startsWith("obuchenie-"));

const kam = (kluch: string, temi: string): [string, string][] => temi.split(" ").map((x) => [x, kluch]);
/** Тема за фирми → същият въпрос за човек без фирма. */
const ZAMENI = new Map<string, string>([
  ...kam(CENA, "klient-iska-oferta klient-pita-cena az-kazvam-cena otstapka kp-kolko-struva kp-skapo kp-nyama-pari kp-kakvo-oshte kp-ednokratno kp-kak-se-plashta kp-poddrazhka kp-spre-poddrazhkata ceni koi-paket paket-start paket-marketing ai-plan poddrazhka plashtane-klient sled-oferta vizhdam-oferta"),
  ...kam(KLUCH_BEZ_DEMO, "klient-iska-demo kp-parvo-da-vidi test-period demota demo-na-zhivo sait-prilozhenie"),
  ...kam(KLUCH_GARANCIA, "garancia kp-garancia kakvo-ne-obeshtavam"),
  ...kam(KAKVO_E, "kakvo-prodavame pr-konsultacia pr-kak-raboti kp-kak-raboti kp-prati-informacia prosto-obyasnenie onlain s-kakvo-po-dobri"),
  ...kam(SLED_DA, "klient-kaza-da sa-pokana-sreshta sa-sled-da-prezentacia sled-zapisa"),
  ...kam(NAPOMNI, "sa-napomnyane kp-shte-pomisli"),
  ...kam("obuchenie-napravo", "sa-sled-razgovor sa-sled-video"),
  ...kam(POZNAT, "sa-poznat sa-poznat-sreshta"),
  ...kam(POST, "postove post-marketing post-obazhdania post-oferti"),
  ...kam("obuchenie-stapka-1", "kak-zapochvam imeil kakvo-da-pitam sa-vapros kak-pisha-yasno"),
  ...kam("klient-otkaza", "kp-ne-me-interesuva"),
  ...kam(KLUCH_MENYU, "saobshtenia videa-otzivi snimki-otzivi primeri-rabota klient-referencia podhodyashti-firmi skript-obazhdane kak-raboti parvi-stapki samo-pisane"),
  ...kam(SALONI, "bransh-krasota"),
  ...kam(KANTORA, "bransh-schetovodstvo bransh-advokati bransh-interior"),
  ...kam(OBSHT, "bransh-foto bransh-lichna-marka bransh-fitnes bransh-detski"),
]);
/** От тези групи всичко е за партньора: неговите пари, линкове, клиенти и профил. */
const SVOI_GRUPI = new Set(["pari", "linkove", "klienti", "profil"]);
/** За партньора са и тези, макар групата им да е обща. */
const SVOI_TEMI = new Set("obuchenie stara-obyava kolko-vreme-na-den kak-se-ucha materiali promyana-tekst proveri-saobshtenie prati-vmesto-men tekst-za-mrezhite snimka-kam-posta videa-v-reklama kazvam-li-procenta kp-otkade-nomera napregnato kak-se-predstavyam pr-firma".split(" "));
/** „Какво става след записа“ има свой отговор за човек без фирма: и по бутон излиза той, а знакът остава. */
const OBSHTI = new Set(["sled-zapisa"]);
export const eObshta = (tema: string): boolean => OBSHTI.has(tema);
/** Пак за пари са, но без „аз“ и „моите“ питат за парите на човека: „а на месец“, „на части“, „2500 ли е“. */
const DVUSMISLENI_PARI = new Set(["mesechno", "na-chasti-vrashtane", "smetachka", "kolko-poluchavam", "kolko-moga", "varhu-kakvo"]);
/** Парите на партньора. */
const SVOITE_PARI = /(?:^| )(?:az|mi|men|moy\w*|moya\w*|moite|moeto|imam|vz[ei]m\w*|polu4a(?:vam\w*)?|izkarv?a\w*|pe4el(?:ya|ia)\w*|komis\w*|procent\w*|sdelk\w*)(?: |$)/;

/** „Колко ми плащате за него“, „имам ли процент от обучението й“: комисионната на партньора от човека без фирма. */
const MOETO = "(?:komis\\w*|procent\\w*|(?:mi|na men) (?:se )?(?:6te )?(?:pla\\w*|dava\\w*|da[dv]\\w*)|(?:pla\\w*|dava\\w*) (?:li )?(?:mi|na men)|vz[ei]m\\w*|polu4avam\\w*|izkarvam|pe4el(?:ya|im))";
const OT_NEGO = "(?:za|ot) (?:nego|neya|tyah|tova|nea|neq|4oveka?|obu4eni\\w*|kursa?|akademi\\w*|kursist\\w*)";
export const MOETO_OT_NEGO = new RegExp(`(?:^| )${MOETO}(?: .*)? ${OT_NEGO}(?: |$)|(?:^| )${OT_NEGO}(?: .*)? ${MOETO}(?: |$)`);

/** Какво не се обещава на човек без фирма, както и да е казано. */
const ZA_FIRMI = /€|демо|тестов\p{L}*\s+период|оферт|(?:2|две|двете)\s+части|на\s+части/iu;

const tekstNa = (b: Blok): string => {
  switch (b.vid) {
    case "tekst":
      return b.tekst;
    case "gotov":
      return `${b.ime} ${b.tekst}`;
    case "spisak":
      return b.redove.join(" ");
    case "chisla":
      return b.redove.map((r) => `${r.etiket} ${r.stoinost}`).join(" ");
    default:
      return b.etiket;
  }
};
const obeshtava = (b: Blok): boolean => ZA_FIRMI.test(tekstNa(b));
/** Има ли в отговора нещо, което е само за фирми: цена, демо, тестов период, оферта, плащане на части. */
export const obeshtavaNeshto = (blokove: Blok[]): boolean => blokove.some(obeshtava);

/** Темата е за самия партньор: отговаря както винаги и текстът ѝ не се гледа. */
export const eZaPartnyora = (tema: string, grupa: string | null): boolean =>
  SVOI_TEMI.has(tema) || (!ZAMENI.has(tema) && (grupa === null || SVOI_GRUPI.has(grupa)));

/** Темата е за продаване на фирми. С бутон се отваря и знакът пада. */
export const eZaFirmi = (tema: string, grupa: string | null): boolean =>
  !eObuchenie(tema) && !SVOI_TEMI.has(tema) && !OBSHTI.has(tema) && (ZAMENI.has(tema) || tema.startsWith("bransh-") || grupa === "razgovor" || grupa === "uslugi");

/** Коя тема излиза вместо тази при вдигнат знак; null значи „остави отговора“. `predi` е групата, за която говорехме. */
export function vmestoZaFirmi(tema: string, grupa: string | null, blokove: Blok[], vapros: string, predi: string | null): string | null {
  if (tema === KLUCH_DOPALNENIE || eObuchenie(tema)) return null;
  if (DVUSMISLENI_PARI.has(tema) && MOETO_OT_NEGO.test(skelet(vapros))) return "akademia";
  if (DVUSMISLENI_PARI.has(tema)) return predi === "pari" || SVOITE_PARI.test(skelet(vapros)) ? null : CENA;
  const zamyana = ZAMENI.get(tema);
  if (zamyana) return zamyana;
  if (eZaPartnyora(tema, grupa)) return null;
  return eZaFirmi(tema, grupa) || blokove.some(obeshtava) ? KLUCH_MENYU : null;
}

/** Към бранш и пакет за фирми няма път от разговор за човек без фирма: „шофьор на такси“ не е транспортна фирма. */
export const bezBranshove = (butoni: Buton[]): Buton[] => butoni.filter((b) => !b.kam || !/^(?:bransh|paket)-/.test(b.kam));

const TEKSTAT = buton("Текстът за обучението", SLED_DA);
/**
 * Отговорите за самия партньор, които носят и нещо за фирми. Личните линкове остават, готовата
 * покана с демо и бутоните към текстове и демота за фирми не. От „Материали“ остава разделът за обучението.
 */
export function bezTekstaZaFirmi(tema: string, otg: Otgovor, k: Kontekst, grupaNa: (kluch: string) => string | null): Otgovor {
  if (tema === "materiali")
    return o(
      [`За човек без фирма в „Материали“ има ${BROI_OBUCHENIE} готови текста за AI обучение: първите са въпрос без линк, другите са с твоя линк.`],
      [spored(k, stranica("Отвори текстовете", "/afiliat/materiali#obuchenie", true), NAPRAVI_PROFIL), buton("Първото съобщение", "obuchenie-stapka-1"), TEKSTAT, buton("Как върви редът", KLUCH_MENYU)],
    );
  if (grupaNa(tema) !== "linkove") return otg;
  const blokove = otg.blokove.filter((b) => b.vid !== "gotov" || !obeshtava(b));
  const butoni = otg.butoni.filter((b) => !b.kam || (b.kam !== "nov-link" && !eZaFirmi(b.kam, grupaNa(b.kam))));
  if (blokove.length === otg.blokove.length && butoni.length === otg.butoni.length) return otg;
  // уводът обещава „готовото съобщение“, а то вече го няма
  if (tema === "moyat-link" && blokove.length < otg.blokove.length) blokove[0] = { vid: "tekst", tekst: "Ето линка ти. Текстът за обучението е в бутона отдолу." };
  return { blokove, butoni: [TEKSTAT, ...butoni] };
}

/* Кога написаното до помощника е чернова на съобщение до фирма, а не въпрос към него.
   Три пътя: в същото съобщение с молбата („провери ми това: Здравейте…“), след като сме казали
   „постави го тук“, и дълго поставено съобщение, което започва с поздрав и кани клиента. */

import { skelet } from "@/lib/chatbot/gotovi/skelet";

export const KLUCH_PROVERKA = "proveri-saobshtenie";

/** Под толкова знака след молбата няма какво да се проверява. */
const NAI_KASA = 25;
/** След „постави го тук“ и без поздрав: по-късото може да е нов въпрос. */
const NAI_KASA_BEZ_POZDRAV = 60;
/** Без молба и без покана от нас: само явно цяло съобщение. */
const NAI_KASA_SAMA = 100;
/** Молбата е кратка; след толкова знака вече не я търсим. */
const DO_MOLBA = 90;

const POZDRAV = /(?:здравейте|здравей|здрасти|привет|добър ден|добро утро|добър вечер|zdraveyte|zdraveite|zdravei|zdrasti|dobar den|dobur den)(?!\p{L})/iu;
const OT_POZDRAV = new RegExp(`^${POZDRAV.source}`, "iu");

/* Изразите са върху скелета: „ч“ е 4, „ш“ е 6, „щ“ е 6t; „ъ“ на латиница е a, u или y. */
const TEKST = "(?:s[auy]ob6t\\w*|tekst\\w*|4ernov\\w*|napisan\\w*)";
const MOLBA = [
  new RegExp(`(?:^| )(?:prover|pregled|pogled|vij|oceni|popravi)\\w* (?:\\w+ ){0,3}${TEKST}`),
  /(?:^| )(?:prover|pregled|pogled)\w*(?: (?:mi|go|tova|tozi|dali|e|dobre|molya|te))*$/,
  new RegExp(`(?:^| )(?:yas[en]\\w*|razbira\\w*|dob[ar]\\w*|hubav\\w*|stava|napisan\\w*) li(?: e| sa)?(?: (?:taka|tova|tozi|taya|napisano|${TEKST}))*$`),
  /(?:^| )dali (?:\w+ ){0,3}(?:yas[en]\w*|razbira\w*|dob[ar]\w*|hubav\w*|stava)(?: |$)/,
];
/** „Виж какво ми писа клиентът: …“ носи думи на клиента, а не чернова. */
const DUMI_NA_KLIENTA =
  /(?:^| )(?:pisa|pisaha|napisa|napisaha|otgovori|otgovoriha|otgovarya|otgovaryat|otvarna|varna|kaza|kazaha|kazva|kazvat|prati mi|pratiha|(?:na|ot) klient(?:a|at|ka|kata)?)(?: |$)/;
const eMolba = (tekst: string): boolean => {
  const s = skelet(tekst);
  return !DUMI_NA_KLIENTA.test(s) && MOLBA.some((re) => re.test(s));
};

const chisto = (x: string): string => x.replace(/^[\s:;,.\-„“"'«»?!]+/u, "").replace(/[\s„“"'«»]+$/u, "");
const stiga = (x: string): boolean => x.length >= NAI_KASA && x.split(/\s+/).length >= 4;

/** „Провери ми съобщението: …“, „Ясен ли е текстът? Здравейте…“ */
function sledMolba(tekst: string): string | null {
  const mesta = [...tekst.matchAll(/[:\n„"«]/gu)].map((m) => m.index);
  const pozdrav = tekst.search(POZDRAV);
  if (pozdrav > 0) mesta.push(pozdrav);
  for (const i of mesta.sort((a, b) => a - b)) {
    if (i > DO_MOLBA) break;
    if (!eMolba(tekst.slice(0, i))) continue;
    // „Здравей, провери ми това: Здравейте! …“: черновата е след молбата
    const ostanalo = chisto(tekst.slice(i));
    if (stiga(ostanalo)) return ostanalo;
  }
  return null;
}

/** „Здравейте! … Разбираем ли е този текст“: молбата е последното изречение. */
function prediMolba(tekst: string): string | null {
  if (!OT_POZDRAV.test(tekst)) return null;
  const x = /^([\s\S]+[.!?…\n“"])\s*([^.!?…\n]+)[.!?…\s]*$/u.exec(tekst);
  if (!x || !eMolba(x[2])) return null;
  const chernova = chisto(x[1]);
  return stiga(chernova) ? x[1].trim() : null;
}

/** Дълъг въпрос на партньора към нас, за програмата или за негов клиент. */
const PITA_NAS =
  /(?:^| )(?:moga li|moje li da mi|kak da (?:mu|i|im|go|gi|ya|pi6a|napi6a|kaja|otgovorya|zapi6a|zapo4na|pratya|stana)|kakvo da|koga 6te|programata|komis\w*|procent\w*|pla6tate|linka mi|profila mi|registr\w*|imam (?:edin|edna|klient\w*|poznat\w*|v[auy]pros\w*)|klient\w* (?:mi )?(?:pita|iska)|da (?:mu|im) \w+|ivaylo|ivailo|mi (?:obyasn|kaj)\w*)(?: |$)/;
const KAM_KLIENTA = /(?<!\p{L})(?:вие|ви|вас|ваш\p{L}*|vie|vi|vas|vash\p{L}*)(?!\p{L})/iu;
const ZA_NAS = /pro\s*marketing|(?<!\p{L})ai(?!\p{L})|автоматиз|консултаци|avtomatiz|konsultaci/iu;
const KANI = /(?:^| )(?:iskate li|iska6 li|bihte li|bi li|jelaete li|interesuva\w* li|da (?:vi|ti) (?:pratya|izpratya|zapazya|pokaja|razkaja|pi6a|zv[auy]nna)|udobno li)(?: |$)/;

/** Черновата в написаното или null, когато човекът пита нещо. `posledno` е последният отговор на помощника. */
export function izvadiChernova(napisano: string, posledno: string | null): string | null {
  const tekst = napisano.trim();
  if (tekst.length < NAI_KASA) return null;
  const sMolba = sledMolba(tekst) ?? prediMolba(tekst);
  if (sMolba) return sMolba;

  const s = skelet(tekst);
  const otPozdrav = OT_POZDRAV.test(tekst);
  if (posledno === KLUCH_PROVERKA && !PITA_NAS.test(s) && !DUMI_NA_KLIENTA.test(s)) {
    if (otPozdrav && stiga(tekst)) return tekst;
    if (tekst.length >= NAI_KASA_BEZ_POZDRAV && (KAM_KLIENTA.test(tekst) || ZA_NAS.test(tekst))) return tekst;
  }
  return otPozdrav && tekst.length >= NAI_KASA_SAMA && ZA_NAS.test(tekst) && KANI.test(s) && !PITA_NAS.test(s) ? tekst : null;
}

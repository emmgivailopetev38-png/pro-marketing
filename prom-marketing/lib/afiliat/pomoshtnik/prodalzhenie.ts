/* ---------------------------------------------------------------------------
   Нишката на разговора: „а после“, „друго“, „по-кратко“, „не това“, „ако пак мълчи“.

   Хората отговарят на последното съобщение с две-три думи. Темите ги четат сами за себе си и
   хващат грешната или никоя. Тук се гледа и за какво говорим. Чисти функции, без нови факти:
   или отваряме съществуваща тема, или повтаряме казаното по-кратко.

   izrichni: правила, които са преди темите, защото думата сама би отвела другаде.
   kratki (prodalzhenie-kratki.ts): само когато темите не са познали въпроса.
--------------------------------------------------------------------------- */

import { evro, MIN_CENA } from "@/lib/site/targovci";
import { IVAILO, kam, o } from "./blokove";
import {
  CENI_NA_KLIENTA,
  eBransh,
  ePost,
  eProdukt,
  eSaob,
  eVazrazhenie,
  gotoviyat,
  kamove,
  nakratko,
  POST_REDE,
  SA_REDE,
  vKavichki,
  type Pravilo,
  type Razgovor,
} from "./prodalzhenie-obshto";
import { obuchenie } from "./prodalzhenie-obuchenie";
import { KLUCH_NESIGUREN } from "./tipove";

const NE_RAZBRAH = /^(?:(?:ama|ni6to|oba4e|o6te|pak|ne6to) )*(?:ne (?:go |ya |vi |te )?razb(?:rah|iram)(?: ni6to| dobre| tova| mnogo| ne6to)?|obyasni(?: mi)?(?: go)?(?: pak| otnovo| po prosto)*|kakvo zna4i tova|kakvo zna4i)$/;
const PO_KRATKO = /^(?:(?:tova|e|mnogo|tvarde|dalgo|dalag|ne|ne6to|day|mi|iskam|napravi|go|moje|li|da|ima|variant) )*(?:po (?:krat[ak]\w*|kas\w*|prosto|mek\w*|stegnat\w*|lek\w*|mil\w*))(?: variant| tekst| li| moje li)?$|^(?:tova )?(?:e )?(?:mnogo |tvarde )?(?:dalgo|dalag)(?: e)?$/;
const OSHTE = /^(?:(?:day|dayte|mi|iskam|ima|li|pokaji|prati|ne6to) )*(?:o6te(?: edn[oai]| edin)?|drug[oai]?)(?: (?:tekst|post|variant|pisma))?(?: ima li)?$/;
const DRUGO_SAOB = /^(?:(?:day|dayte|mi|iskam|ima|li) )*(?:o6te (?:edno )?|drugo )saob6teni[ea]$/;
const DRUGO_PITAM = /^(?:(?:ne|pitam|iskam|za) )*drugo(?: pitam| iskam)?$/;
const NE_TOVA = /^(?:ne )*(?:ne (?:e )?tova|ne tova(?: tarsya| pitam| iskam)?)$/;
const PAK_NA_NEGO = /(?:^| )(?:(?:koga|dali|da|moga li|moje li) .*)?(?:pi6a|napi6a|zvann?a|pratya|opitam|probvam|potarsya)(?: .*)? ?pak(?: |$)|(?:^| )pak (?:da |li )?.*(?:pi6a|zvann?a|pratya|probvam|opitam|potarsya)/;
const NASTOYAVAM = /(?:^| )(?:nastoyavam|nastoya|ubedya|ubejdavam|natisna|priti6kam)(?: |$)/;
const KAKVO_DA_PISHA = /(?:^| )(?:kakvo|kak) (?:da )?(?:(?:mu|i|im|go) )?(?:da )?(?:(?:mu|i|im|go) )?(?:pi6a|napi6a|pratya|izpratya|kaja|otgovor\w*)(?: |$)/;
const SE_ZAPISVAM = /^(?:(?:kade|kak|iskam|moga li|moje li|da|az|kade da|kak da) )*(?:se (?:zapisvam|zapi6a|vklyu4vam|vklyu4a|registriram)|(?:zapisvam|vklyu4vam|registriram|zapi6ete|vklyu4ete) (?:se|me))(?: veche| ve4e| kato partnyor| li)*$/;

/** Следващото от подредения списък след последно показаното; "kray", когато са свършили. */
function sledvashto(red: string[], L: string, v: Razgovor): string | "kray" | null {
  const i = red.indexOf(L);
  return red.slice(i + 1).find(v.imaTema) ?? (i >= 0 ? "kray" : null);
}

const oshte: Pravilo = (v) => {
  const { L, c } = v;
  if (DRUGO_SAOB.test(c) && v.imaTema("saobshtenia")) return { kam: "saobshtenia" };
  if (!L || !OSHTE.test(c) || v.st.posledno === KLUCH_NESIGUREN) return null;
  if (L === "imeil")
    return {
      otg: o("Готовият имейл е един. Каже ли фирмата „да“, има и второ, с презентацията. Писмото може да допишеш с едно изречение за самата фирма.", [kam("Каза „да“: презентацията", "sa-pokana-sreshta"), kam("Мога ли да меня текста", "promyana-tekst"), kam("Всички съобщения", "saobshtenia")]),
      tema: L,
    };
  const red = eSaob(L) ? SA_REDE : ePost(L) ? POST_REDE : null;
  if (red) {
    const sled = sledvashto(red, L, v);
    const menyu = eSaob(L) ? "saobshtenia" : "postove";
    if (sled === "kray") return { otg: o("Това са всички за този случай.", kamove(v.otg(menyu), 6)), tema: menyu };
    if (sled) return { kam: sled };
  }
  // „друго“ след обикновен отговор е смяна на темата, „още“ е за същата
  const butoni = kamove(v.otg(L));
  if (butoni.length === 0) return null;
  return { otg: o(/o6te/.test(c) ? `Още за ${vKavichki(v.etiket(L))}:` : "Кажи какво търсиш или избери оттук:", [...butoni, IVAILO]), tema: L };
};

const drugoPitam: Pravilo = (v) => {
  if (!v.L || v.st.posledno === KLUCH_NESIGUREN) return null;
  if (NE_TOVA.test(v.c)) return { otg: o("Какво търсиш?", [...kamove(v.otg(v.L)), IVAILO]), tema: v.L };
  if (DRUGO_PITAM.test(v.c)) return { otg: o("Кажи какво търсиш или избери оттук:", [...kamove(v.otg(v.L)), IVAILO]), tema: v.L };
  return null;
};

const PO_PROSTO_ZA_CENATA = (): string => `Кажи му: „От ${evro(MIN_CENA)} без ДДС, на 2 части. Точната цена е в офертата, след безплатната консултация.“`;

const poKratko: Pravilo = (v) => {
  const { L } = v;
  if (!L || !PO_KRATKO.test(v.c)) return null;
  if (CENI_NA_KLIENTA.includes(L)) return { otg: o(PO_PROSTO_ZA_CENATA(), kamove(v.otg(L))), tema: L };
  const otg = v.otg(L);
  const tuk = gotoviyat(otg);
  if (!tuk && L !== "saobshtenia" && L !== "postove") {
    const parvo = nakratko(otg);
    if (v.sigurna && v.sigurna !== L) return null;
    return parvo ? { otg: o(["Накратко:", ...parvo], kamove(otg)), tema: L } : null;
  }
  // напомнянето и „след видео“ са за друг момент и не заместват първото съобщение
  const red = (eSaob(L) ? SA_REDE.slice(0, 4) : ePost(L) ? POST_REDE : []).filter((x) => x !== L && v.imaTema(x) && L !== "sa-napomnyane" && L !== "sa-sled-video");
  const naiKratak = red
    .map((kluch) => ({ kluch, blok: gotoviyat(v.otg(kluch)) }))
    .flatMap((x) => (x.blok ? [{ kluch: x.kluch, blok: x.blok }] : []))
    .sort((a, b) => a.blok.tekst.length - b.blok.tekst.length)[0];
  const SMENI = kam("Мога ли да меня текста", "promyana-tekst");
  const butoni = [v.imaTema("promyana-tekst") && SMENI, ...kamove(otg)];
  if (naiKratak && (!tuk || naiKratak.blok.tekst.length < tuk.tekst.length * 0.9))
    return { otg: o([tuk ? "По-кратък готов вариант за същото нямам. Ето най-краткия текст:" : "Ето най-краткия:", `${v.etiket(naiKratak.kluch)}.`, naiKratak.blok], butoni), tema: tuk ? L : naiKratak.kluch };
  if (eVazrazhenie(L)) return { otg: o("Това е най-краткият ми вариант. Може да го скъсиш с твои думи, без обещания, които ги няма на сайта ни.", butoni), tema: L };
  return { otg: o("Това е най-краткият ми вариант. Скъси го, но остави линка и това, че си партньор на Pro Marketing. Без обещания, които ги няма на сайта ни.", butoni), tema: L };
};

const naTiNaVie: Pravilo = ({ c, L, imaTema }) => {
  const x = /^(?:(?:day|mi|go|iskam|moje li) )*na (ti|vie|vi)$/.exec(c)?.[1];
  if (!x || !(eSaob(L) || L === "imeil")) return null;
  const kluch = x !== "ti" ? "sa-pokana-sreshta" : L === "sa-pokana-sreshta" || L === "sa-sled-da-prezentacia" ? "sa-poznat-sreshta" : "sa-poznat";
  return imaTema(kluch) ? { kam: kluch } : null;
};

const neRazbrah: Pravilo = (v) => {
  if (!NE_RAZBRAH.test(v.c)) return null;
  if (!v.L) return v.imaTema("kak-raboti") ? { kam: "kak-raboti", uvod: "Ето програмата накратко:" } : null;
  if (CENI_NA_KLIENTA.includes(v.L)) return { otg: o(PO_PROSTO_ZA_CENATA(), kamove(v.otg(v.L))), tema: v.L };
  const otg = v.otg(v.L);
  const parvo = nakratko(otg);
  return parvo ? { otg: o(["Казано накратко:", ...parvo, "Кажи ми кое не е ясно или избери оттук:"], [...kamove(otg), IVAILO]), tema: v.L } : null;
};

/** „Колко“ сама по себе си: за клиента е цената, за партньора е комисионната. */
const kolko: Pravilo = ({ c, L, grupa, imaTema }) => {
  if (/^(?:az|za men|na men|az li)(?: kolko(?: vzimam| polu4avam)?)?$/.test(c)) return imaTema("kolko-poluchavam") ? { kam: "kolko-poluchavam" } : null;
  if (!/^(?:kolko(?: struva| to4no)?|cena(?:ta)?)$/.test(c)) return null;
  const zaKlienta = eBransh(L) || eProdukt(L) || eVazrazhenie(L) || grupa === "uslugi" || grupa === "razgovor";
  const kluch = zaKlienta ? "klient-pita-cena" : c === "kolko" ? "kolko-poluchavam" : null;
  return kluch && imaTema(kluch) ? { kam: kluch } : null;
};

const sledOtkaz: Pravilo = ({ s, st, imaTema }) => {
  if (!st.otkazal || !imaTema("klient-otkaza")) return null;
  const drugi = [kam("Къде да търся клиенти", "kade-tarsya"), kam("„Малка фирма, не ми трябва“", "kp-malka-firma")];
  if (NASTOYAVAM.test(s)) return { otg: o("Не настоявай. Казал е „не“, затова не му пиши пак и не го записвай.", drugi), tema: "klient-otkaza" };
  if (!PAK_NA_NEGO.test(s)) return null;
  return {
    otg: o("След ясно „не“ не го търсиш. Каза ли само „ще помисля“, може едно напомняне.", [kam("Клиентът отказа", "klient-otkaza"), kam("Текстът за напомняне", "sa-napomnyane"), kam("Къде да търся клиенти", "kade-tarsya")]),
    tema: "klient-otkaza",
  };
};

const ZA_PISANE = ["saobshtenia", "kak-zapochvam", "vazrazhenia", "kakvo-ne-obeshtavam"];
const CHAKA_NI = ["klient-ne-vdiga", "koga-zvanite", "moite-klienti", "ot-koi-nomer", "sled-zapisa"];
/** „Какво да му пиша“ според това, за което говорим. Останалите случаи са в темата „saobshtenia“. */
const kakvoDaPisha: Pravilo = (v) => {
  if (!KAKVO_DA_PISHA.test(v.s) || (v.sigurna && !ZA_PISANE.includes(v.sigurna))) return null;
  const vazrazhenie = v.sigurni.find(eVazrazhenie);
  if (vazrazhenie) return { kam: vazrazhenie };
  if (v.st.otkazal && v.dumi <= 6) return v.imaTema("klient-otkaza") ? { otg: o("Казал е „не“, затова не му пиши пак. Мини на следващия.", [kam("Клиентът отказа", "klient-otkaza"), kam("Къде да търся клиенти", "kade-tarsya")]), tema: "klient-otkaza" } : null;
  if (/ predi (?:sre6ta|konsultaci)/.test(` ${v.s}`)) return v.imaTema("videa-otzivi") ? { kam: "videa-otzivi" } : null;
  if (/ sadrujni/.test(` ${v.s}`)) return v.imaTema("kp-sadruzhnik") ? { kam: "kp-sadruzhnik", uvod: "Ето текста:", nachisto: true } : null;
  if (v.dumi > 6 || !v.L) return null;
  if (eVazrazhenie(v.L) && !v.sigurni.some(eBransh)) {
    const otg = v.otg(v.L);
    const tekst = gotoviyat(otg);
    if (tekst) return { otg: o(["Ето текста:", tekst], otg?.butoni ?? []), tema: v.L };
  }
  if (v.L === "sa-napomnyane") return { kam: v.L, uvod: "Ето текста:", nachisto: true };
  if (CHAKA_NI.includes(v.L) && v.sigurna === "kak-zapochvam") return { kam: "saobshtenia", vapros: "какво да му пиша", kato: "klient-ne-vdiga" };
  return null;
};

/** „А за хотел“ след съобщение или пост: същото нещо, но за другия бранш. */
const sashtotoZaBransh: Pravilo = (v) => {
  if (!eBransh(v.sigurna) || v.dumi > 5 || !/^(?:za|na) /.test(v.c)) return null;
  const { L } = v;
  if (!L || !(eSaob(L) || ePost(L) || L === "imeil")) return null;
  const kluch = L === "saobshtenia" ? "sa-poznat" : ePost(L) ? "postove" : L;
  return v.imaTema(kluch) ? { kam: kluch, bransh: v.sigurna!, nachisto: true } : null;
};

const dogovor: Pravilo = ({ s, L, imaTema }) => {
  if (L === "dogovor-partnyor" && /^(?:a |i )?(?:koga .*(?:prat|podpi|dade|polu4a)|kade e|kade da go vidya)/.test(s))
    return { otg: o("Подписваме го при първата ти затворена сделка, преди първото плащане. За да започнеш, не ти трябва.", [kam("Кога получавам парите", "koga-plashtate")]), tema: L };
  const zaKlienta = eVazrazhenie(L) || L === "vazrazhenia" || L === "klient-pita-cena" || !!L?.startsWith("klient-iska-");
  return zaKlienta && /^(?:a |i )?dogovor(?:at)?(?: ima li| 6te ima li| pravite li)?$/.test(s) && imaTema("kp-dogovor-faktura") ? { kam: "kp-dogovor-faktura" } : null;
};

const registracia: Pravilo = ({ c, k, imaTema }) => {
  // казано от партньора е за него самия; „клиентът иска да започне“ е друго изречение
  if (/^(?:az )?iskam (?:i az )?da (?:zapo4na|po4na)(?: veche| ve4e| sega| rabota)?$/.test(c) && imaTema("parvi-stapki")) return { kam: "parvi-stapki" };
  return !k.vlyazal && SE_ZAPISVAM.test(c) && imaTema("registracia") ? { kam: "registracia" } : null;
};

/** „Защо“ след „под 2 500 не продаваме“. */
const zashtoCenata: Pravilo = ({ c, L }) =>
  (L === "az-kazvam-cena" || L === "otstapka") && /^za6to(?: taka| tolkova| li)?$/.test(c)
    ? { otg: o(`${evro(MIN_CENA)} без ДДС е най-малката сделка, а точната сума зависи от това какво му трябва.`, [kam("Клиентът пита за цена", "klient-pita-cena"), kam("Казва, че е скъпо", "kp-skapo"), IVAILO]), tema: L }
    : null;

const postoveNaDen: Pravilo = ({ s, L, imaTema }) =>
  ePost(L) || L === "grupi-spam" || L === "snimka-kam-posta"
    ? /kolko .*(?:puskam|posta|pati|publikuvam)/.test(s) && / na den/.test(s)
      ? { otg: o("Норма няма. Гледай правилата на всяка група и не пускай един и същ пост навсякъде наред.", [kam("Правила за групи и спам", "grupi-spam"), kam("Готови постове", "postove")]), tema: "grupi-spam" }
      : /^(?:s kakva )?snimka(?: ima li| kakva| tryabva li)?$/.test(s.replace(/^a /, "")) && imaTema("snimka-kam-posta")
        ? { kam: "snimka-kam-posta" }
        : null
    : null;

const neSeVizhda: Pravilo = ({ s, sigurna, grupa, k, imaTema }) =>
  (grupa === "klienti" || sigurna === "tehnicheski-problem") && / (?:ne se vijda|ne go vijdam|go nyama)(?: pri men| tuk)?$/.test(` ${s}`) && (grupa === "klienti" || grupa === "linkove") && k.vlyazal && imaTema("link-ne-raboti")
    ? { kam: "link-ne-raboti" }
    : null;

/** Бранш, който го няма в списъка с клиенти: помним темата му. */
const zaPomneniyaBransh: Pravilo = ({ s, st, sigurna, imaTema }) =>
  st.branshTema && (sigurna === "kakvo-prodavame" || sigurna === "koi-paket") && / (?:predloja|pomogn\w*|svar6i)(?: |$)/.test(` ${s}`) && imaTema(st.branshTema) ? { kam: st.branshTema, nachisto: true } : null;

/** Спрял нет или изгубен телефон у партньора: не е въпрос на клиента. */
const priMen: Pravilo = ({ s, sigurna, imaTema }) => {
  if (sigurna === "kp-internet-tok" && /(?:^| )(?:vka6ti|v ka6ti|u nas|u doma|pri men)(?: |$)/.test(s) && imaTema("tehnicheski-problem")) return { kam: "tehnicheski-problem" };
  return sigurna === null && /(?:^| )(?:iz|za)gub\w* (?:(?:si|mi) )?telefona?(?: |$)/.test(s) && imaTema("smyana-danni") ? { kam: "smyana-danni" } : null;
};

/** Голото „няма нужда“ е към помощника; казано за клиент, до него има още думи или вече говорим за възражения. */
const nyamaNujda: Pravilo = ({ c, L, imaTema }) => (/^nyama nujda(?: blagodarya| mersi)?$/.test(c) && !eVazrazhenie(L) && L !== "vazrazhenia" && imaTema("ne") ? { kam: "ne" } : null);

/** „За него“, „за тях“ след кратък въпрос за клиента. */
const ZA_NEGO = "(?: (?:za|na) (?:nego|neya|tyah|tova|firmata|klienta))?";
const VAPROS_ZA_FIRMATA: [RegExp, string][] = [
  [new RegExp(`^(?:(?:i|kakva e|za) )?(?:cena(?:ta)?|kolko (?:6te )?(?:(?:mu|i|y|im) )?(?:6te )?(?:struva|izliza|izleze|e))${ZA_NEGO}(?: kakva e| kolko e)?$`), "klient-pita-cena"],
  [new RegExp(`^(?:(?:pla6tane(?:to)?|moje|moga|dali|li|da|iska|iskat|pla6ta|plati|platyat|i|ima|stava) )*(?:na (?:4asti|vnoski|(?:2|dve|tri|3) (?:4asti|vnoski|pati)|izpla6tane)|razsro4en\\w*)${ZA_NEGO}(?: (?:li|moje|stava|ima))*$`), "plashtane-klient"],
  [new RegExp(`^(?:(?:koga|i|iska|iskat|ima|li|6te) )*ofert(?:a|ata|i)${ZA_NEGO}(?: (?:koga|kade|ima|li|moje|iska|iskat|pravite|stava|e))*$`), "klient-iska-oferta"],
];
const ZA_FIRMATA = ["kakvo-prodavame", "klient-iska-demo", "klient-pita-cena", "klient-iska-oferta", "plashtane-klient", "demota", "demo-na-zhivo", "test-period", "otstapka", "garancia"];
/** Говорим за фирма и питат накратко за цената, частите или офертата: „а цената за него“, „оферта кога“. */
const zaFirmata: Pravilo = ({ c, L, st, sigurna, imaTema }) => {
  // познатият сам по себе си въпрос си остава при своята тема
  if (sigurna || st.bezFirma || !L || !(ZA_FIRMATA.includes(L) || eBransh(L) || eProdukt(L) || eVazrazhenie(L))) return null;
  const kluch = VAPROS_ZA_FIRMATA.find(([re]) => re.test(c))?.[1];
  return kluch && imaTema(kluch) ? { kam: kluch } : null;
};

/**
 * „За какво става въпрос“ сама по себе си: гостът пита за програмата, а партньорът с профил поставя
 * това, което му е отговорил човекът (чатът на Севи, 30.12.2026).
 */
const zaKakvo: Pravilo = ({ s, k, st, imaTema }) =>
  !st.bezFirma && imaTema("kp-za-kakvo") && (ZA_KAKVO.test(s) || (k.vlyazal && /^za kakvo (?:to4no )?stava v[auy]pros$/.test(s))) ? { kam: "kp-za-kakvo" } : null;
/** По ред, до края: „пита за какво става въпрос“, „консултация за какво“, „какво да им кажа като питат за какво“. */
const ZA_KAKVO =
  /(?:^| )(?:(?:kaza\w*|kazva\w*|(?:po)?pita\w*|vika\w*)(?: me| mi| go| gi| da| 4e| 4ovekat| klientat)* (?:konsulta[ct]i?\w* )?za kakvo|konsulta[ct]i?\w* za kakvo|za kakvo e (?:tazi |bezplatnata )?konsulta[ct]i?\w*)(?: (?:to4no|e|stava|ide|v[auy]pros|duma|re4|konsulta[ct]i?\w*|mu|im|i|pi6a|kakvo|da|kaja|otgovorya))*$/;

const IZRICHNI: Pravilo[] = [
  zaKakvo,
  nyamaNujda,
  registracia, obuchenie, zaFirmata, priMen, sledOtkaz, naTiNaVie, poKratko, neRazbrah, kolko, zashtoCenata, oshte, drugoPitam, dogovor, postoveNaDen, neSeVizhda, zaPomneniyaBransh, kakvoDaPisha, sashtotoZaBransh,
];

export const izrichni: Pravilo = (v) => {
  for (const pravilo of IZRICHNI) {
    const h = pravilo(v);
    if (h) return h;
  }
  return null;
};

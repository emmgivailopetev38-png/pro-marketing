/* Нишката при AI обучението за хора без фирма: „каза да“, „колко струва“, „за маникюристка“, „мълчи“.
   Същите думи извън тази нишка говорят за фирма и за нейната оферта, затова правилото важи само
   докато знакът „човек без фирма“ е вдигнат (granitsa-znak.ts). */

import { OBUCHENIE_S_LINK, OBUCHENIE_SLED_DA, OBUCHENIE_VAPROS } from "@/lib/afiliat/tekstove";
import { IVAILO, kam, o } from "./blokove";
import { eObuchenie, KLUCH_MENYU as MENYU, MOETO_OT_NEGO } from "./granitsa-obuchenie";
import { kazvaBezFirma } from "./granitsa-znak";
import { eBransh, eSaob, type Hod, type Pravilo } from "./prodalzhenie-obshto";
import { KLUCH_BEZ_DEMO, KLUCH_GARANCIA } from "./temi/obuchenie-granitsi";

const REDE = [...OBUCHENIE_VAPROS, ...OBUCHENIE_SLED_DA, ...OBUCHENIE_S_LINK].map((g) => g.id);
const VAPROSI: string[] = OBUCHENIE_VAPROS.map((g) => g.id);

/** До толкова думи съобщението е продължение; по-дългото си носи темата само. */
const KRATKO = 9;
/** Прати ми още един, но по-къс: най-краткият е този за страница. */
const PO_KRATKO = /(?:^| )(?:po (?:krat|kas)\w*|(?:mnogo|tvarde) dalg\w*|dalgo e|dalag e)/;

/** Условията за фирми: демо, проба, отстъпка, гаранция. На човек без фирма не се обещават, а поканата е линкът за обучението. */
const NE_ZA_NEGO: [RegExp, string][] = [
  [/(?:^| )(?!.*(?:^| )mi plat)(?:garan\w*|(?:varna\w*|varne\w*|vra6ta\w*) .*pari|ako ne (?:mu|i|im) haresa)/, KLUCH_GARANCIA],
  [/(?:^| )(?:demo\w{0,2}|testov\w*|test|testva\w{0,2}|prob(?:a|ata|en|na|nata|ni|niya|niyat|va|vat|no)|bezplatn\w* period|testat|trial\w*|primer\w* bot\w*|video\w* s primeri)(?: |$)/, KLUCH_BEZ_DEMO],
  [/(?:^| )(?:o(?:t?st?|ct?)[auy]p[auy]?k\w*|namalen\w*|(?:po )?evtin\w*|promoci\w*|vnosk\w*|razsro\w*|(?:na|dve|tri|2|3|4)(?: \w+)? 4asti|how much|price|cost|(?:edna |nyakakva |to4na )?suma|4islo|priblizitelno|ot do kolko|celiya?t? kurs)(?: |$)|(?:^| )kakvo (?:o6te|drugo) (?:6te )?(?:pla6ta|pla6at|plati|dalji|struva)\w*|^(?:a |i )?(?:pita(?:t|ha)? |iska da znae )?(?:za )?kakvo o6te$/, "obuchenie-cena"],
  [/(?:^| )(?:vidi|vijda|poka[jz]\w*) .*(?:sistema\w*|na jivo)(?: |$)/, KLUCH_BEZ_DEMO],
  // оферта за човек без фирма не се прави: питат за цената
  [/(?:^| )(?:ofert\w*|kp|kape)(?: |$)/, "obuchenie-cena"],
];
/** Той плаща, а не на партньора му се плаща: „кога ми плащате“ е друго. */
const TOY_PLASHTA = /^(?!.*(?:^| )(?:mi|az|men|vi|pla6tam|platya)(?: |$)).*(?:^| )(?:pla6ta|pla6tat|pla6taneto|plati|platyat|plate\w*)(?: |$)/;
const SAIT = /(?:^| )(?:napravi\w*|prav(?:i|ite|im|at)|izrabot\w*|struva|iska|trabva\w*|tryabva\w*) .*sa[iy]t(?: |$)|(?:^| )sa[iy]t (?:za (?:nego|neya|tyah|4oveka)|(?:mu|y|i|im) (?:prav|naprav|iska))/;
const KARTA: [RegExp, string][] = [
  // парите за партньора: 10 % от платената сума без ДДС (решение 3 от 27.12.2026), казва го темата akademia
  [/(?:^| )(?:komision\w*|procent\w*|(?:kolko|6te|li) (?:6te )?(?:vz[ie]m\w*|polu4a(?:vam)?|izkarva\w*))(?: |$)|(?:^| )kolko (?:(?:e |sa )?za men|(?:6te )?mi (?:6te )?(?:pla6ta\w*|plat\w*|dava\w*))(?: |$)/, "akademia"],
  // сайтът, както и демото, е за фирми; „през вашия сайт“ е друго
  [SAIT, KLUCH_BEZ_DEMO],
  ...NE_ZA_NEGO,
  [/(?:^| )pomisl\w*(?: |$)/, "obuchenie-napomnyane"],
  [/(?:^| )paketi\w*(?: |$)/, "obuchenie-kakvo-e"],
  [/(?:^| )pokan(?:a|ata|ka|kata)(?: |$)/, "obuchenie-sled-da"],
  [/(?:^| )(?:ne (?:mi )?otgovarya|mal4\w*|napomn\w*|niama otgovor|nyama otgovor|ne otgovori)/, "obuchenie-napomnyane"],
  // „какво получава“ е за човека; „какво получавам“ е за партньора и си остава при парите
  [/(?:^| )kakvo (?:mu |i |im )?(?:6te )?(?:mu |i |im )?(?:predlagate|predlagame|predlaga|prodavate|imate za)(?: |$)|(?:^| )vkl[yi]?u4en\w*/, "obuchenie-kakvo-e"],
  [/(?:^| )kakvo (?:6te )?(?:polu4ava|polu4at|vkl[yi]?u4va|u4i|u4at|nau4\w*)(?: |$)/, "obuchenie-kakvo-e"],
  [/(?:^| )bezplat\w* .*(?:konsultac|razgovor|sre6t)|(?:konsultac|razgovor|sre6t)\w* .*bezplat/, "obuchenie-kakvo-e"],
  [/(?:^| )(?:kolko (?:mu |i )?(?:6te )?(?:struva|e|iska|pari)|kolko struva\w*|cen[aio]\w*|sk[auy]p\w{0,3}|bezplat\w*)(?: |$)/, "obuchenie-cena"],
  [/(?:^| )(?:izliza|abonament\w*|mese4n\w*|(?:na|vseki) mesec|\d{3,4}|kolko evro|pita\w* za pari)(?: |$)/, "obuchenie-cena"],
  [/^(?!.*(?:^| )(?:az|mi|men|pla6tam)(?: |$)).*(?:^| )taks\w*(?: |$)/, "obuchenie-cena"],
  [/^(?!.*(?:^| )(?:mi|na den)(?: |$)).*(?:^| )kolko vreme(?: |$)/, "obuchenie-kakvo-e"],
  [TOY_PLASHTA, "obuchenie-cena"],
  [/(?:^| )uslovi\w* .*pla6ta\w*(?: |$)/, "obuchenie-cena"],
  [/(?:^| )uslovi\w*(?: |$)/, MENYU],
  [/(?:^| )(?:(?:kakv\w*|kak) .*(?:konsultaci|sre6t)|kolko trae|kakvo predstavlyava)/, "obuchenie-kakvo-e"],
  [/(?:^| )(?:kaza|otgovori|pisa|napisa|otvarna)(?: mi)? (?:4e )?(?:da|iska|prati|ok|dobre)(?: |$)|(?:^| )(?:saglas\w*|interesuva se|iska (?:da mu |da i |da )?(?:go |mu |i )?(?:prat\w*|link\w*))/, "obuchenie-sled-da"],
  [/(?:^| )(?:manik\w*|friz\w*|kozmet\w*|grimyor\w*|masaj\w*|salon\w*)/, "obuchenie-vapros-saloni"],
  [/(?:^| )(?:s4etovod\w*|advokat\w*|arhitekt\w*|yurist\w*|kantor\w*)/, "obuchenie-vapros-kantora"],
  [/(?:^| )(?:post\w{0,3}|grup\w*)(?: |$)/, "obuchenie-post"],
  [/(?:^| )(?:poznat\w*|priyatel\w*|brat\w*|sestra|sased\w*)(?: |$)/, "obuchenie-poznat"],
  [/(?:^| )(?:instagram\w*|facebook\w*|feysbuk\w*|stranic\w*)(?: |$)/, "obuchenie-vapros-stranica"],
];
const CENATA_MU: [RegExp, string][] = [[TOY_PLASHTA, "obuchenie-cena"], [/(?:^| )kolko (?:6te )?(?:mu |i )?(?:6te )?(?:mu |i )?(?:struva|izliza)(?: |$)/, "obuchenie-cena"]];
/** След „моите пари“ само сигурното е за човека; останалите думи за пари са за партньора. */
const SLED_PARI: [RegExp, string][] = [...NE_ZA_NEGO, [/(?:^| )kolko (?:6te )?(?:pla6ta|pla6tat|plati|struva)(?: |$)/, "obuchenie-cena"]];
const OSHTE = /^(?:(?:day|dayte|mi|iskam|ima|li|pokaji|prati|ne6to) )*(?:o6te(?: edn[oai]| edin)?|drug[oai]?)(?: (?:tekst|variant|saob6teni[ea]))?(?: ima li)?$/;
const POSLE = /^(?:(?:i )?(?:posle|sled tova|natatak|sega)(?: kakvo)?|kakvo (?:posle|sled tova|sledva|sega))$/;
/** Същото с повече думи: „какви са стъпките след това“, „как продължава после“, „какво става след срещата“. */
const STAPKITE = /(?:^| )(?:kakvo sledva|st[auy]pkite (?:sled|posle|nata)\w*|kak prod[auy]lj\w*|(?:kakvo|kak) (?:stava|pravi\w*) (?:sled|posle)\w*|^sled (?:konsultaci|sre6t|tova)\w*)(?: |$)/;
/** Човекът вече се е записал през линка (или по стария ред е избрал час): линкът не се праща пак. */
const ZAPISA_SE = /(?:^| )(?:zapisa(?:l|la)? (?:si |se)|(?:se|si) (?:e )?zapisa(?:l|la)?|izbra (?:si )?4as|zapazi (?:si )?4as)(?: |$)/;
const KAKVO_DA_PISHA = /(?:^| )(?:kakvo|kak) (?:da )?(?:(?:mu|i|im|go) )?(?:da )?(?:(?:mu|i|im|go) )?(?:pi6a|napi6a|pratya|izpratya|kaja)(?: |$)|^(?:day|prati|iskam)(?: mi)? (?:tekst\w*|saob6teni\w*)$/;

/** „А ако няма фирма“ след бранш или след съобщенията: питат за човека, а не как се плаща на партньора. */
const NYAMA_FIRMA = /^(?:ako |toy |tya |4ovekat |ama )*(?:e )?(?:bez|nyama|ne e|nyamat)(?: svoya)? firma$/;

/** Договорът и сертификатът на човека; „получавам ли“ и „за мен“ са за партньора. */
const DOKUMENT_ZA_NEGO = /(?:^| )(?:sertifikat\w*|diplom\w*|udostovereni\w*)(?: |$)|(?:^| )dogovor\w* .*(?:za|s) (?:nego|neya|tyah|4oveka)(?: |$)|(?:^| )(?:toy|tya|4ovekat|za nego|za neya|s nego|s neya) .*dogovor\w*(?: |$)/;
const ZA_MEN = /(?:^| )(?:az|mi|men|polu4avam|podpisvam|imam|tryabva mi)(?: |$)/;
const NE_PISHE = (tema: string): Hod => ({
  otg: o("За обучението в условията това не пише, затова не обещавай. Питай Ивайло.", [{ ...IVAILO, glaven: true }, kam("Пита какво е консултацията", "obuchenie-kakvo-e"), kam("Как върви редът", MENYU)]),
  tema,
});

/** „А после“, когато линкът вече е пратен: редът за фирми обещава демо и оферта, а тук такива няма. */
const SLED_CHASA = (tema: string): Hod => ({
  otg: o("От линка си избира ден и час за безплатната консултация. Остави ли само телефона си, екипът му звъни. На нея му казват коя програма му подхожда. Мълчи ли няколко дни, прати му едно напомняне.", [
    kam("Не отговаря: напомняне", "obuchenie-napomnyane"),
    kam("Имам ли процент от това", "akademia"),
    kam("Моите клиенти", "moite-klienti"),
  ]),
  tema,
});

/** Човекът иска да учи: обучение, курс, изкуствен интелект. */
const ISKA_OBUCHENIE = /(?:^| )(?:obu4eni\w*|obu4a\w*|kurs\w*|(?:da |se )(?:u4i|u4at|nau4i|nau4at)|izkustven\w* intelekt)(?: |$)/;

/** Групите, в които говорим за клиента, а не за партньора. */
const ZA_KLIENTA = new Set(["razgovor", "uslugi", "tarsene"]);

export const obuchenie: Pravilo = (v) => {
  const { L, c, s } = v;
  if ((eBransh(L) || eSaob(L) || L === "kogo-ne" || ZA_KLIENTA.has(v.grupa ?? "")) && NYAMA_FIRMA.test(c)) return v.imaTema(MENYU) ? { kam: MENYU, nachisto: true } : null;
  // „човек без фирма иска демо“: и без нишка, и колкото и дълго да е
  if (kazvaBezFirma(s)) {
    const ne = [...NE_ZA_NEGO, ...CENATA_MU].find(([re]) => re.test(s));
    if (ne && v.imaTema(ne[1])) return { kam: ne[1], nachisto: true };
    // „фрийлансър без фирма иска обучение“: това е менюто за хора без фирма, а не фактурата на партньора
    if (ISKA_OBUCHENIE.test(s) && v.imaTema(MENYU)) return { kam: MENYU, nachisto: true };
  }
  if (v.st.bezFirma && MOETO_OT_NEGO.test(s) && v.imaTema("akademia")) return { kam: "akademia", nachisto: true };
  if (!v.st.bezFirma || v.dumi > KRATKO) return null;
  const otvori = (kluch: string | null) => (kluch && v.imaTema(kluch) ? ({ kam: kluch, nachisto: true } as const) : null);
  if (v.sigurna && v.sigurna !== L && eObuchenie(v.sigurna)) return otvori(v.sigurna);
  // след отговор за самия партньор („моите пари“) кратките думи са за него
  const zaNego = eObuchenie(L);
  if (DOKUMENT_ZA_NEGO.test(s) && !ZA_MEN.test(s)) return NE_PISHE(zaNego ? L! : MENYU);
  if (ZAPISA_SE.test(s) && !/(?:^| )(?:kak|kade|moite|pi6e)(?: |$)/.test(s)) return SLED_CHASA(zaNego ? L! : MENYU);
  if (zaNego && OSHTE.test(c)) {
    const i = REDE.indexOf(L!);
    return otvori(i >= 0 && i < REDE.length - 1 ? REDE[i + 1] : MENYU);
  }
  if (zaNego && (POSLE.test(c) || STAPKITE.test(c))) return otvori(L === MENYU || L === "akademia" ? "obuchenie-stapka-1" : L === "obuchenie-stapka-1" || VAPROSI.includes(L!) ? "obuchenie-sled-da" : null) ?? SLED_CHASA(L!);
  if (REDE.includes(L!) && PO_KRATKO.test(` ${s}`)) return VAPROSI.includes(L!) && L !== "obuchenie-vapros-stranica" ? otvori("obuchenie-vapros-stranica") : null;
  const nameren = (v.grupa === "pari" ? SLED_PARI : KARTA).find(([re]) => re.test(s));
  if (nameren) {
    const h = otvori(nameren[1]);
    return h && nameren[0] === SAIT ? { ...h, uvod: "Сайтът също е за фирми." } : h;
  }
  return zaNego && KAKVO_DA_PISHA.test(s) ? otvori(VAPROSI.includes(L!) ? L! : "obuchenie-stapka-1") : null;
};

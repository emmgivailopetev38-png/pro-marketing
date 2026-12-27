/* Нишката при AI обучението за хора без фирма: „каза да“, „колко струва“, „за маникюристка“, „мълчи“.
   Същите думи извън тази нишка говорят за фирма и за нейната оферта, затова правилото важи само
   когато последната тема е от раздела или е Академията. */

import { OBUCHENIE_S_LINK, OBUCHENIE_SLED_DA, OBUCHENIE_VAPROS } from "@/lib/afiliat/tekstove";
import { kam, o } from "./blokove";
import { eBransh, eSaob, type Hod, type Pravilo } from "./prodalzhenie-obshto";

const REDE = [...OBUCHENIE_VAPROS, ...OBUCHENIE_SLED_DA, ...OBUCHENIE_S_LINK].map((g) => g.id);
const VAPROSI: string[] = OBUCHENIE_VAPROS.map((g) => g.id);
const MENYU = "obuchenie-bez-firma";
const eObuchenie = (x: string | null): boolean => !!x && (x === "akademia" || x === MENYU || x.startsWith("obuchenie-"));

/** До толкова думи съобщението е продължение; по-дългото си носи темата само. */
const KRATKO = 9;
const ZA_FIRMA = /(?:^| )(?:s|sas|ima|imat|za) (?:svoya |edna )?firm\w*|(?:^| )(?:ekip|slujitel|personal|sobstvenik)\w*/;
/** Прати ми още един, но по-къс: най-краткият е този за страница. */
const PO_KRATKO = /(?:^| )(?:po (?:krat|kas)\w*|(?:mnogo|tvarde) dalg\w*|dalgo e|dalag e)/;

const KARTA: [RegExp, string][] = [
  // парите за партньора: процент за обученията в условията няма, това го казва Академията
  [/(?:^| )(?:komision\w*|procent\w*|(?:kolko|6te|li) (?:6te )?(?:vz[ie]m\w*|polu4\w*|izkarva\w*))(?: |$)|(?:^| )kolko (?:e |sa )?za men(?: |$)/, "akademia"],
  [/(?:^| )(?:ne (?:mi )?otgovarya|mal4\w*|napomn\w*|niama otgovor|nyama otgovor|ne otgovori)/, "obuchenie-napomnyane"],
  [/(?:^| )(?:kolko (?:mu |i )?(?:6te )?(?:struva|e|iska|pari)|kolko struva\w*|cen[ai]\w*|skapo?)(?: |$)/, "obuchenie-cena"],
  [/(?:^| )(?:(?:kakv\w*|kak) .*(?:konsultaci|sre6t)|kolko trae|kakvo predstavlyava)/, "obuchenie-kakvo-e"],
  [/(?:^| )(?:kaza|otgovori|pisa|napisa|otvarna)(?: mi)? (?:4e )?(?:da|iska|prati|ok|dobre)(?: |$)|(?:^| )(?:saglas\w*|interesuva se|iska (?:da mu |da i |da )?(?:go |mu |i )?(?:prat\w*|link\w*))/, "obuchenie-sled-da"],
  [/(?:^| )(?:manik\w*|friz\w*|kozmet\w*|grimyor\w*|masaj\w*|salon\w*)/, "obuchenie-vapros-saloni"],
  [/(?:^| )(?:s4etovod\w*|advokat\w*|arhitekt\w*|yurist\w*|kantor\w*)/, "obuchenie-vapros-kantora"],
  [/(?:^| )(?:post\w{0,3}|grup\w*)(?: |$)/, "obuchenie-post"],
  [/(?:^| )(?:poznat\w*|priyatel\w*|brat\w*|sestra|sased\w*)(?: |$)/, "obuchenie-poznat"],
  [/(?:^| )(?:instagram\w*|facebook\w*|feysbuk\w*|stranic\w*)(?: |$)/, "obuchenie-vapros-stranica"],
];
const OSHTE = /^(?:(?:day|dayte|mi|iskam|ima|li|pokaji|prati|ne6to) )*(?:o6te(?: edn[oai]| edin)?|drug[oai]?)(?: (?:tekst|variant|saob6teni[ea]))?(?: ima li)?$/;
const POSLE = /^(?:(?:i )?(?:posle|sled tova|natatak|sega)(?: kakvo)?|kakvo (?:posle|sled tova|sledva|sega))$/;
const KAKVO_DA_PISHA = /(?:^| )(?:kakvo|kak) (?:da )?(?:(?:mu|i|im|go) )?(?:da )?(?:(?:mu|i|im|go) )?(?:pi6a|napi6a|pratya|izpratya|kaja)(?: |$)|^(?:day|prati|iskam)(?: mi)? (?:tekst\w*|saob6teni\w*)$/;

/** „А ако няма фирма“ след бранш или след съобщенията: питат за човека, а не как се плаща на партньора. */
const NYAMA_FIRMA = /^(?:ako |toy |tya |4ovekat |ama )*(?:e )?(?:bez|nyama|ne e|nyamat)(?: svoya)? firma$/;

/** „А после“, когато линкът вече е пратен: редът за фирми обещава демо и оферта, а тук такива няма. */
const SLED_CHASA = (tema: string): Hod => ({
  otg: o("Щом си избере час, с него говори човек от екипа и му казва коя програма му подхожда. Мълчи ли няколко дни, прати му едно напомняне.", [
    kam("Не отговаря: напомняне", "obuchenie-napomnyane"),
    kam("Имам ли процент от това", "akademia"),
    kam("Моите клиенти", "moite-klienti"),
  ]),
  tema,
});

export const obuchenie: Pravilo = (v) => {
  const { L, c, s } = v;
  if ((eBransh(L) || eSaob(L) || L === "podhodyashti-firmi" || L === "kogo-ne") && NYAMA_FIRMA.test(c)) return v.imaTema(MENYU) ? { kam: MENYU, nachisto: true } : null;
  if (!eObuchenie(L) || v.dumi > KRATKO || ZA_FIRMA.test(s)) return null;
  const otvori = (kluch: string | null) => (kluch && v.imaTema(kluch) ? ({ kam: kluch, nachisto: true } as const) : null);
  if (v.sigurna && v.sigurna !== L && eObuchenie(v.sigurna)) return otvori(v.sigurna);
  if (OSHTE.test(c)) {
    const i = REDE.indexOf(L!);
    return otvori(i >= 0 && i < REDE.length - 1 ? REDE[i + 1] : MENYU);
  }
  if (POSLE.test(c)) return otvori(L === MENYU || L === "akademia" ? "obuchenie-stapka-1" : L === "obuchenie-stapka-1" || VAPROSI.includes(L!) ? "obuchenie-sled-da" : null) ?? SLED_CHASA(L!);
  if (REDE.includes(L!) && PO_KRATKO.test(` ${s}`)) return VAPROSI.includes(L!) && L !== "obuchenie-vapros-stranica" ? otvori("obuchenie-vapros-stranica") : null;
  const nameren = KARTA.find(([re]) => re.test(s));
  if (nameren) return otvori(nameren[1]);
  return KAKVO_DA_PISHA.test(s) ? otvori(VAPROSI.includes(L!) ? L! : "obuchenie-stapka-1") : null;
};

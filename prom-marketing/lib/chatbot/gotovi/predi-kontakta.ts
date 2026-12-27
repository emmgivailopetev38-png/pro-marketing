/* ---------------------------------------------------------------------------
   Съобщение с телефон или имейл: формата или намерението?

   Обикновено написаният номер отваря формата. Но „не ми звънете на 0888…“ е отказ
   и законът е „спрете = спира всичко“. Свободното сравнение тук не стига: то чете и
   „не, благодаря, звъннете ми на 0888…“ като „не ми звънете“. Затова отказът печели
   само при строго съвпадение и без покана или условие в същото съобщение.
--------------------------------------------------------------------------- */

import { razcheti, razdeli, sila, type Izrechenie, type Priznak } from "./razpoznai";
import type { Namerenie } from "./tipove";

export interface PrediKontakta {
  /** null: намерението печели винаги, щом е познато сигурно. */
  strogo: Priznak[] | null;
  bez: Priznak[];
}

/**
 * Строгото сравнение не прощава, а на латиница „ъ“ се пише и „u“, и „y“, „й“ и „i“, „я“ и „ia“:
 * „ne mi zvunete“, „iztriite mi nomera“, „ne jelaia da mi zvunite“.
 */
function izpisvaniya(fraza: string): string[] {
  let vsichki = [fraza];
  for (const [bukva, drugi] of [["ъ", ["u", "y"]], ["й", ["i"]], ["я", ["ia"]]] as const) {
    if (!fraza.includes(bukva)) continue;
    vsichki = vsichki.flatMap((f) => [f, ...drugi.map((d) => f.replaceAll(bukva, d))]);
  }
  return vsichki;
}

const vPriznaci = (frazi: string[]): Priznak[] => frazi.flatMap(izpisvaniya).map(razcheti).filter((p) => p.koreni.length > 0);

/** Строгите фрази и поканите на едно намерение, в скелет. null, ако то няма predKontakt. */
export function podgotviPredi(n: Namerenie): PrediKontakta | null {
  if (!n.predKontakt) return null;
  const { strogo, bez = [] } = n.predKontakt;
  // едната дума („спам!“) не стига: „имам проблем със спам, 0888…“ е запитване
  const priznaci = n.priznaci.filter((p) => p.startsWith("=") || (!p.startsWith("~") && razcheti(p).koreni.length > 1));
  return { strogo: strogo ? vPriznaci([...priznaci, ...strogo]) : null, bez: vPriznaci(bez) };
}

/* „Преди 10“ и „сутрин“ са условие кога да звъним. Но „звъняхте ми преди 2 дни“ и „всяка сутрин ми
   звъните“ разказват какво е станало. Думите долу са в скелет (skelet.ts). */
const CHISLO = /^(?:\d+|edin|edna|dva|dve|tri|4etiri|pet|6est|sedem|osem|devet|deset|edinadeset|dvanadeset|nyakolko)$/;
/** „преди 2 дни“, „след 5 обаждания“: срок или брой, а не час. */
const SROK = /^(?:dni|den|dena|sedmic[ai]|mesec[ai]?|godin[ai]|minuti?|p[auy]ti?|obajdani\w*|zv[auy]neni\w*|s[auy]ob6teni\w*|razgovor\w*|imey?li?|opita?)$/;
const KOGA = /^(?:sutrin(?:ta)?|ve4er(?:ta)?|sledobed|sledobyad|obyad|obed)$/;
/** „ч“ в скелета е 4, а „ш“ е 6: „след 20 часа“ и „преди час“ иначе минават за „след 4“. */
const CHAS_DUMA = /^[46][a-z]/;
/** Другите думи за време в `bez`: „до 17“, „днес“, „в събота“, „през деня“. */
const KOGA_OSHTE = /^(?:do|dnes|sega|dokato|v|prez)$/;
/** „Докато не ви потърся“, „докато съм жив“, „сега, нито после“ не казват час, а че ще звънне той или никой. */
const DOKATO_NE = /^(?:(?:(?:az|nie|sam|vi|se) )*ne (?:(?:az|nie|sam|vi|se) )*(?:pot[auy]rs(?:ya|ia|im)|obad(?:ya|ia|im)|kaj(?:a|em)|poiskame?|otgovor(?:ya|ia|im)|pi6(?:a|em)|zv[auy]n(?:a|em))|(?:s[auy]m|sme) jivi?)(?: |$)/;
const SEGA_NITO = /^(?:nito|ili) (?:posle|po k[auy]sno|nikoga|koga(?:to)? i da e)(?: |$)/;
const KOYA = /^(?:vsyaka|vseki|tazi|cyala|v4era|onazi)$/;
/** „звъняхте“, „писахте“, „обадихте се“, „звънна ми ваш човек“; „бихте ли“ не е минало. */
const MINALO = /^(?!bihte)(?:\w+hte|zv[auy]na(?:ha)?)$/;

/** „звъните ми в 9 вечерта“. С „не“, „да“ и „ако“ отпред не е разказ: „не искам да ми звъните преди 10“. */
const SEGASHNO = /^(?:zv[auy]nite|t[auy]rsite|obajdate)$/;
/** Който иска да го изтрием или казва „никога“, не ни дава час за обаждане. */
const ZAVINAGI = /^(?:nikoga|zavinagi|iztri\w*|zali4\w*|otpi6\w*)$/;
const SPRETE = /^(?:sprete|spri|prestanete|prestani|prekratete)$/;
const ISKANE = /^(?:iskame?|jelaya|jelaem|t[auy]rsya|t[auy]rsim|tr(?:ya|ia|a)bva)$/;
/**
 * Думите пред „искам“, с които то вече не е искане: „няма да искам“, „не съм казвал, че искам“, „кой ви каза, че искам“.
 * Голото „не … че“ не стига: „не забравяйте, че искам оферта“ е покана.
 */
const OTRECHENO_ISKANE =
  /(?:^| )(?:n(?:ya|ia|e)ma da|(?:ne (?:(?:s[auy]m|sme|vi) )*(?:kaz(?:v)?al[ai]?|pisal[ai]?|misl(?:ya|ia|im)|pomn(?:ya|ia|im))|ko[yi] (?:vi )?(?:e )?kazal?|ot ?k[auy]de (?:znaete|re6ihte)) 4e)$/;

/** Има ли някоя от тези думи пред глагола, през кратките „ми“, „ме“, „се“. */
function sledDuma(tokeni: string[], i: number, koya: RegExp): boolean {
  let j = i - 1;
  while (j >= 0 && /^(?:mi|me|ni|se)$/.test(tokeni[j])) j--;
  return j >= 0 && koya.test(tokeni[j]);
}

function razkazva(tokeni: string[]): boolean {
  return tokeni.some((t, i) => {
    if (MINALO.test(t) || ZAVINAGI.test(t)) return true;
    // „не ми пишете, звъните ми след 17“ е покана с грешка в „звънете“
    return SEGASHNO.test(t) && !sledDuma(tokeni, i, /^(?:ne|da|ako)$/) && !tokeni.slice(0, i).includes("pi6ete");
  });
}

/** Думите, в които търсим покана или условие: без разказа и без отреченото „не искам оферта“. */
function bezRazkaz(tokeni: string[]): string[] {
  const razkaz = razkazva(tokeni);
  const sprete = razkaz || tokeni.some((t) => SPRETE.test(t));
  return tokeni.filter((t, i) => {
    if (ISKANE.test(t)) return !sledDuma(tokeni, i, /^(?:ne|nito)$/) && !OTRECHENO_ISKANE.test(tokeni.slice(0, i).join(" "));
    if (CHISLO.test(t)) return !razkaz && !SROK.test(tokeni[i + 1] ?? "");
    if (razkaz && CHAS_DUMA.test(t)) return false;
    if (KOGA.test(t)) return !razkaz && !KOYA.test(tokeni[i - 1] ?? "");
    if (t === "dokato" && DOKATO_NE.test(tokeni.slice(i + 1).join(" "))) return false;
    if (t === "sega" && SEGA_NITO.test(tokeni.slice(i + 1).join(" "))) return false;
    if (KOGA_OSHTE.test(t)) return !sprete;
    return true;
  });
}

/**
 * „Повече“ и „вече“ стоят където и да е: „не звънете на 0888… повече“, „недейте повече да ми звъните“.
 * Затова се сравнява и без тях. Има ли ги в самата фраза, трябва да ги има и до нея: без „повече“
 * „не ми звъните вече два дни“ е оплакване.
 */
const POVECHE = "pove4e";
const PLAVASHTI = new Set([POVECHE, "ve4e", "molya", "izob6to", "nikoga"]);
/** „Не звънете на … повече“: най-много толкова думи между фразата и нейното „повече“. */
const DO_POVECHE = 2;

function bezPlavashti({ tokeni, nomer }: Izrechenie): Izrechenie & { mesta: number[] } {
  const mesta = tokeni.map((_, i) => i).filter((i) => !PLAVASHTI.has(tokeni[i]));
  return { tokeni: mesta.map((i) => tokeni[i]), nomer: mesta.map((i) => nomer[i]), mesta };
}

/** Строгата фраза в съобщението, без значение къде стоят „повече“ и „вече“. */
function imaYa(pr: Priznak, izr: Izrechenie, bez: ReturnType<typeof bezPlavashti>): boolean {
  if (sila(pr, izr, true) > 0) return true;
  // цялото съобщение е по-дълго от фразата: бързо „не“, защото такива фрази са хиляди
  if (pr.cyal && bez.tokeni.length > pr.koreni.length) return false;
  const koreni = pr.koreni.filter((k) => !PLAVASHTI.has(k.s));
  if (koreni.length < 2) return false;
  const gola: Priznak = { ...pr, koreni };
  if (koreni.length === pr.koreni.length) return sila(gola, bez, true) > 0;
  if (!pr.koreni.some((k) => k.s === POVECHE)) return false;
  const k = koreni.length;
  return bez.tokeni.some((_, ot) => {
    if (pr.cyal && (ot > 0 || bez.tokeni.length !== k)) return false;
    const parche = { tokeni: bez.tokeni.slice(ot, ot + k), nomer: bez.nomer.slice(ot, ot + k) };
    if (parche.tokeni.length < k || sila(gola, parche, true) === 0) return false;
    // „за повече информация“ не е „повече не звънете“
    return izr.tokeni.some((t, i) => t === POVECHE && izr.tokeni[i - 1] !== "za" && i >= bez.mesta[ot] - DO_POVECHE && i <= bez.mesta[ot + k - 1] + DO_POVECHE);
  });
}

/** Важи ли намерението, макар в съобщението да има телефон или имейл. `tekst` е без контактите. */
export function pecheliPrediKontakta(p: PrediKontakta | null, tekst: string): boolean {
  if (!p) return false;
  const izr = razdeli(tekst);
  const bez = bezPlavashti(izr);
  if (p.strogo && !p.strogo.some((pr) => imaYa(pr, izr, bez))) return false;
  const tokeni = bezRazkaz(izr.tokeni);
  const uslovie: Izrechenie = { tokeni, nomer: tokeni.map(() => 0) };
  return !p.bez.some((pr) => sila(pr, pr.cyal ? izr : uslovie, true) > 0);
}

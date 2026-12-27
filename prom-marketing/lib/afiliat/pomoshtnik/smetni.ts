/* Разборът за „Сметни ми комисионната“: вади сумите и броя сделки от написания въпрос.
   „10% ot 3900“, „3 сделки по 2500“, „ако продам за 5 хил“, „две по 2500 и една за 3900“.
   Чисти функции, без разпознаване на темата: до тук се стига чак когато темата е ясна. */

import { skelet } from "@/lib/chatbot/gotovi/skelet";
import { DDS } from "@/lib/afiliat/rules";
import { KOMISIONA, KOMISIONA_POVISHENA, komisiona, MIN_CENA, PODDRAZHKA_MESECHNO, PRAG_POVISHENA, procentZaSdelka } from "@/lib/site/targovci";

export interface Grupa {
  broi: number;
  /** Без сума („ако затворя 5 клиента“) е null. */
  suma: number | null;
  /** Колко е била сумата в левове, когато човекът е писал в левове; `suma` вече е в евро. */
  leva?: number;
  /** Колко е била сумата с ДДС (в евро), когато човекът е писал „с ДДС“; `suma` вече е без него. */
  sDds?: number;
  /** Само при смесен въпрос („3900 и 50 на месец“): тази сума е месечната. */
  mesechno?: true;
  /** „3 сделки за общо 10 000“: сумата е за всичките заедно и се брои веднъж. */
  obshtoZa?: number;
}

export interface Razbor {
  grupi: Grupa[];
  /** „2500 или 3900“: сумите се сравняват, не се събират. */
  ili: boolean;
  /** Питат само за месечното (поддръжка, такса), а не за сделката. При смесен въпрос месечните групи са отбелязани. */
  mesechno: boolean;
  /** Процентът, който човекът сам е написал: 10, 12, 15… */
  procent: number | null;
  /** „за 5-ата ми сделка“: поредният номер. */
  nomer: number | null;
  /** Поне една сума е била с ДДС и е превърната в сума без него: процентът се взима от нея. */
  sDds: boolean;
  /** Сумите са били в левове и вече са превърнати в евро. */
  leva: boolean;
  /** В един въпрос има суми и в левове, и в евро: не се смята. */
  smeseni: boolean;
}

/** Фиксираният курс: 1 € = 1,95583 лв. */
const LEVA_ZA_EVRO = 1.95583;
const doCent = (n: number): number => Math.round(n * 100) / 100;

/** „10 от 3900“: числото пред „от“ е процент само ако е един от нашите. */
const NASHI_PROCENTI = new Set([KOMISIONA, KOMISIONA_POVISHENA].map((d) => Math.round(d * 100)));
const NAI_MNOGO_SDELKI = 1000;
/** От толкова нагоре голо число е сума, под него е брой. */
const OT_TUK_E_SUMA = 100;
/** Под толкова голо число до „на месец“ е брой („доведа 3 на месец“), освен ако пише и валута. */
const OT_TUK_E_MESECHNO = 20;
/** Над толкова не е сделка, а грешка или закачка. */
const NAI_GOLYAMA_SUMA = 1_000_000;

const rechnik = (d: Record<string, number>): Map<string, number> =>
  new Map(Object.entries(d).flatMap(([dumi, n]) => dumi.split(" ").map((x) => [skelet(x), n] as const)));

const BROYKI = rechnik({
  "един една едно": 1, "два две двама": 2, "три трима": 3, "четири четирима": 4, "пет петима": 5, "шест шестима": 6, седем: 7, осем: 8, девет: 9, десет: 10,
  петнайсет: 15, петнадесет: 15, "двайсет двадесет": 20, "трийсет тридесет": 30, "петдесет петдесе": 50,
  сто: 100, двеста: 200, триста: 300, четиристотин: 400, петстотин: 500, шестстотин: 600, седемстотин: 700, осемстотин: 800, деветстотин: 900,
});
const REDNI = rechnik({
  "първата първа": 1, "втората втора": 2, "третата трета": 3, "четвъртата четвърта chetvartata": 4, "петата пета": 5, "шестата шеста": 6, "седмата седма": 7, "осмата осма": 8, "деветата девета": 9, "десетата десета": 10,
});
const HILYADA = new Set(["хил", "хиляда", "хиляди", "хилки", "хилядарки", "бон", "бона", "к", "hilqdi"].map(skelet));
const EVRO = /^(?:e[uv]ro|eur)$/;
const LEVA = /^(?:lv|lev|leva)$/;
const ePari = (d: string): boolean => EVRO.test(d) || LEVA.test(d);
/** „2 месеца“, „90 дни“, „на 2 части“, „1 час“: тези числа не са нито брой, нито сума. */
const NE_SE_BROYAT = /^(?:den|dni|dena|mesec\w*|godin\w*|sedmic\w*|4as\w*|proces\w*|pati|put\w*|minut\w*|vnosk\w*|tran6\w*|pla6tan\w*)$/;
const SDELKA = /^(?:sdelk|klient|firm|paket|prodajb|4ove[kc]|hora|du6i|sobstveni|ma6in|biznes|prodad)/;
const PREDLOG_SUMA = /^(?:po|za|ot|na)$/;

const PODDRAZHKA = /^(?:podr[aj]|taksa|abonament)/;
/** След тези думи започва друга част от въпроса: „3900 и поддръжка 50“. */
const DDS_DUMA = skelet("ддс");
const NOVA_CHAST = /^(?:i|a|plus|s|sas|sus|otdelno)$/;
/** „Затворих 4 сделки“, „досега имам 4“: вече са минали и само местят поредния номер. */
const VECHE = /^(?:imam|zatvorih|zatvoril[ai]?|napravih|napravil[ai]?|dosega|ve4e)$/;

type Zveno = { n: number } | { d: string };

const MESETSI = "януари|февруари|март|април|май|юни|юли|август|септември|октомври|ноември|декември";
const VALUTA = "\\s*(?:евро|evro|euro|eur|лв|лева|lv|leva)";
/** Датите и годините не са суми: „на 15.01.2027“, „в 2027“, „2027 г.“. „Сделка за 2030 евро“ си е сума. */
const bezDati = (x: string): string =>
  x
    .replace(/(?<!\d)\d{1,2}\.\d{1,2}\.20\d\d(?!\d)/g, " ")
    .replace(new RegExp(`(?<![\\p{L}\\d])((?:в|във|през|v|vav|vuv|prez|${MESETSI})\\s+)20(?:2[4-9]|3[0-5])(?!\\d|[.,]\\d|${VALUTA})`, "gu"), "$1 ")
    .replace(new RegExp(`(?<!\\d)(?<!(?:за|по|za|po)\\s)20(?:2[4-9]|3[0-5])(?=\\s*(?:г|год|година|g|god|godina)(?!\\p{L}))`, "gu"), " ");

const KRAI = "(\\d{3,}|\\d+(?:[.,]\\d)?\\s?(?:хил|к|hil|k)(?!\\p{L})\\S*)";
/** „От 2500 до 3900“, „между 2500 и 3900“, „2500-3900“: двата края се смятат поотделно. */
const razdeliDiapazon = (x: string): string =>
  x
    .replace(new RegExp(`(?<![\\p{L}\\d])(?:между|mejdu|mezhdu)\\s+${KRAI}((?:${VALUTA})?)\\s+(?:и|i)\\s+(?=${KRAI})`, "gu"), "$1$2 или ")
    .replace(new RegExp(`(?<![\\d.,])${KRAI}((?:${VALUTA})?)\\s*(?:[-\\u2010-\\u2015/]|(?<=\\s)(?:до|do)(?=\\s))\\s*(?=${KRAI})`, "gu"), "$1$2 или ");

/** Редът от числа и думи; думите са в скелет, за да минава и шльокавицата. */
function zvena(tekst: string): { red: Zveno[]; nomer: number | null } {
  let nomer: number | null = null;
  let chist = bezDati(tekst.toLowerCase().replace(/[\u00a0\u202f]/g, " "))
    .replace(/%/g, " процента ")
    .replace(/€/g, " евро ")
    // „5-ата“, „5ta“, „10-о“: поредният номер не е брой
    .replace(/(\d+)\s?-?(?:ата|та|тата|ти|ата|ata|ta|ti|о)(?![\p{L}\d])/gu, (_, n: string) => {
      nomer = nomer ?? Number(n);
      return " ";
    })
    // „7-ма“, „2-ра“; без тире само пред една сделка: „2ма клиенти“ и „2-ма души“ са брой
    .replace(/(\d+)(?:-(?:ва|ра|ма|va|ra|ma)(?![\p{L}\d])(?!\s+(?:клиенти|души|човека|собственици|klienti|du6i|dushi|choveka))|(?:ва|ра|ма|va|ra|ma)(?=\s+(?:сделка|клиент|sdelka|klient)(?!\p{L})))/gu, (_, n: string) => {
      nomer = nomer ?? Number(n);
      return " ";
    })
    // „2 500“, „3.900“, „10,000“ са едно число
    .replace(/(^|[^\d.,])(\d{1,3})((?:[ .,']\d{3})+)(?![\d])/g, (_, p: string, a: string, b: string) => p + a + b.replace(/\D/g, ""));
  chist = razdeliDiapazon(chist);
  const red: Zveno[] = [];
  for (const x of chist.match(/\d+(?:[.,]\d{1,2})?(?!\d)|\d+|\p{L}+/gu) ?? []) {
    if (/^\d/.test(x)) red.push({ n: Number(x.replace(",", ".")) });
    else {
      const d = skelet(x);
      const r = REDNI.get(d);
      if (r !== undefined) nomer = nomer ?? r;
      else if (BROYKI.has(d)) red.push({ n: BROYKI.get(d)! });
      else if (d) red.push({ d });
    }
  }
  return { red: hilyadi(red), nomer };
}

/** „5 хил“, „3,5 хиляди“, „хиляда и петстотин“, „2 хиляди и 500“ → едно число. */
function hilyadi(red: Zveno[]): Zveno[] {
  const out: Zveno[] = [];
  for (let i = 0; i < red.length; i++) {
    const x = red[i];
    const sled = red[i + 1];
    const eHilyada = (z: Zveno | undefined): boolean => !!z && "d" in z && HILYADA.has(z.d);
    let n: number | null = null;
    if ("n" in x && x.n < 1000 && eHilyada(sled)) {
      n = x.n * 1000;
      i++;
    } else if (eHilyada(x) && "d" in x && x.d === skelet("хиляда")) n = 1000;
    if (n === null) {
      out.push(x);
      continue;
    }
    const iDuma = red[i + 1];
    const j = iDuma && "d" in iDuma && iDuma.d === "i" ? i + 2 : i + 1;
    const ostatak = red[j];
    if (ostatak && "n" in ostatak && ostatak.n >= OT_TUK_E_SUMA && ostatak.n < 1000) {
      n += ostatak.n;
      i = j;
    }
    out.push({ n: Math.round(n * 100) / 100 });
  }
  return out;
}

/** Кои числа са месечни. Връща местата им в реда; всичко друго е от сделката. */
function mesechnite(red: Zveno[], duma: (i: number) => string): Set<number> {
  const chisla = red.flatMap((z, i) => ("n" in z ? [i] : []));
  const out = new Set<number>();
  red.forEach((_, i) => {
    const naMesec = /^mese4n/.test(duma(i)) || (duma(i) === "na" && duma(i + 1) === "mesec");
    if (!naMesec && !PODDRAZHKA.test(duma(i))) return;
    const predi = chisla.filter((x) => x < i).at(-1);
    const sled = chisla.find((x) => x > i);
    const mejdu = predi === undefined ? [] : red.slice(predi + 1, i).map((_, j) => duma(predi + 1 + j));
    // „50 евро на месец“ гледа назад; „3900 и поддръжка 50“ гледа напред
    const napred = sled !== undefined && (predi === undefined || mejdu.some((d) => NOVA_CHAST.test(d)));
    const cel = napred ? sled : predi;
    if (cel !== undefined) out.add(cel);
  });
  return out;
}

/** Коя сума е с ДДС: важи първото казано след нея („2500 или 3900 с ДДС“, „4680 с ДДС и 50 на месец“), а „с ДДС е 4680“ е за всичко след него. */
function sDdsLi(dumi: string[]): (myasto: number) => boolean {
  const kazano = dumi.flatMap((d, i) => {
    if (d !== DDS_DUMA) return [];
    const predi = dumi.slice(Math.max(0, i - 2), i);
    if (predi.includes("bez")) return [{ i, s: false }];
    return predi.at(-1) === "s" || predi.some((x) => /^vkl/.test(x)) ? [{ i, s: true }] : [];
  });
  // на мястото на числата в `dumi` стои празно
  const predSumite = kazano.length === 1 && !dumi.slice(0, kazano[0].i).includes("") ? kazano[0] : undefined;
  return (myasto) => (kazano.find((x) => x.i > myasto) ?? predSumite)?.s ?? false;
}

export function razberi(vapros: string): Razbor {
  const { red, nomer: redenNomer } = zvena(vapros);
  let nomer = redenNomer;
  const duma = (i: number): string => {
    const z = red[i];
    return z && "d" in z ? z.d : "";
  };
  const chislo = (i: number): number => {
    const z = red[i];
    return z && "n" in z ? z.n : 0;
  };
  const ima = (re: RegExp): boolean => red.some((z) => "d" in z && re.test(z.d));
  const imaMesechno = ima(PODDRAZHKA) || ima(/^mese4n/) || red.some((_, i) => duma(i) === "na" && duma(i + 1) === "mesec");
  const mesechni = mesechnite(red, duma);

  const grupi: Grupa[] = [];
  /** Местата на групите, чиято сума е месечна. */
  const mesechnaGrupa: boolean[] = [];
  /** Мястото на сумата на всяка група: след него се търси „с ДДС“ или „без ДДС“. */
  const mesta: number[] = [];
  let procent: number | null = null;
  /** Прочетен брой, който още чака сумата си: „3 сделки по…“. */
  let chaka: number | null = null;
  /** Колко суми са дошли със свой брой: „2 сделки: 2500 и 3900“ има само един брой за всичките. */
  let sBroi = 0;
  const preskochi = new Set<number>();
  const dobaviSuma = (suma: number, i: number): void => {
    if (suma > NAI_GOLYAMA_SUMA) return;
    if (chaka !== null) sBroi++;
    const obshto = duma(i - 1) === "ob6to";
    grupi.push(obshto && chaka !== null ? { broi: 1, suma, obshtoZa: chaka } : { broi: chaka ?? 1, suma });
    mesechnaGrupa.push(mesechni.has(i));
    mesta.push(i);
    chaka = null;
  };
  /** „Затворих 4 сделки, колко взимам от 3900“: четирите са минали, питат за петата. */
  const veche = (i: number): boolean => {
    const kray = SDELKA.test(duma(i + 2)) ? i + 2 : i + 1;
    if (!/^(?:sdelk|zatvoren)/.test(duma(kray)) || ![1, 2, 3].some((n) => VECHE.test(duma(i - n)))) return false;
    const suma = red.findIndex((_, j) => j > kray && chislo(j) >= OT_TUK_E_SUMA);
    return suma > 0 && red.slice(kray + 1, suma).some((_, j) => !/^(?:po|za|ot|na|ob6to|ednata|drugata|vs[iy]a\w*)$/.test(duma(kray + 1 + j)));
  };

  red.forEach((z, i) => {
    if (!("n" in z) || z.n <= 0 || preskochi.has(i)) return;
    const n = z.n;
    const sled = duma(i + 1);
    const po4 = red[i + 2];
    // „10 % от“, „10 от 3900“
    if (/^procent/.test(sled) || (NASHI_PROCENTI.has(n) && sled === "ot" && !!po4 && "n" in po4 && po4.n >= OT_TUK_E_SUMA)) {
      procent = procent ?? n;
      return;
    }
    // „3 вноски по 1300“ е една сделка за 3900
    if (/^(?:vnosk|tran6|pla6tan)/.test(sled) && duma(i + 2) === "po" && chislo(i + 3) >= OT_TUK_E_SUMA) {
      preskochi.add(i + 3);
      if (grupi.length === 0) dobaviSuma(n * chislo(i + 3), i);
      return;
    }
    if (NE_SE_BROYAT.test(sled) || /^4ast/.test(sled)) return;
    if (veche(i)) {
      nomer = nomer ?? n + 1;
      return;
    }
    const eBroi = SDELKA.test(sled) || SDELKA.test(duma(i + 2)) && sled !== "i" && !PREDLOG_SUMA.test(sled) && !ePari(sled);
    const sPari = ePari(sled);
    if (n >= OT_TUK_E_SUMA && !eBroi) return dobaviSuma(n, i);
    const eMesechna = mesechni.has(i) && !eBroi && (n >= OT_TUK_E_MESECHNO || PREDLOG_SUMA.test(duma(i - 1)));
    if (sPari || eMesechna || (duma(i - 1) === "ot" && procent !== null && !eBroi)) return dobaviSuma(n, i);
    if (!Number.isInteger(n) || n > NAI_MNOGO_SDELKI) return;
    chaka = n;
  });

  // „по 2500 за 3 сделки“: броят е казан след сумата
  if (chaka !== null) {
    if (grupi.length === 0) grupi.push({ broi: chaka, suma: null });
    else if (grupi.length === 1 && grupi[0].broi === 1 && !grupi[0].obshtoZa) {
      if (red.some((_, i) => duma(i) === "ob6to" && chislo(i + 1) === grupi[0].suma)) grupi[0].obshtoZa = chaka;
      else grupi[0].broi = chaka;
    }
  }

  const ili = ima(/^ili$/);
  // „2 сделки: 2500 и 3900“: сумите са точно колкото сделките, всяка е една
  if (!ili && grupi.length > 1 && sBroi === 1 && grupi[0].broi === grupi.length) grupi[0].broi = 1;

  // Една сума и дума за месечно: питат за месечното. При няколко суми всяка е за себе си.
  const sSuma = grupi.filter((x) => x.suma !== null).length;
  const mesechno = imaMesechno && (sSuma <= 1 || mesechnaGrupa.every(Boolean));
  if (!mesechno) grupi.forEach((x, i) => mesechnaGrupa[i] && (x.mesechno = true));

  // „2500 евро колко са в лева“ е сума в евро; „5000 лева колко са в евро“ е в левове
  const sledChislo = (re: RegExp): boolean => red.some((z, i) => "n" in z && re.test(duma(i + 1)));
  const vEvro = sledChislo(EVRO);
  const smeseni = vEvro && sledChislo(LEVA);
  const leva = !vEvro && ima(LEVA);
  const vEvroGrupi = leva ? grupi.map((g) => (g.suma === null ? g : { ...g, suma: doCent(g.suma / LEVA_ZA_EVRO), leva: g.suma })) : grupi;
  const eSDds = sDdsLi(red.map((_, i) => duma(i)));
  const bezDds = vEvroGrupi.map((g, i) => (g.suma === null || !eSDds(mesta[i]) ? g : { ...g, suma: doCent(g.suma / (1 + DDS)), sDds: g.suma }));

  return { grupi: bezDds, ili, mesechno, procent, nomer, sDds: bezDds.some((g) => g.sDds !== undefined), leva, smeseni };
}

export interface Smetnato {
  broi: number;
  suma: number;
  /** Сумата е била под минимума и е вдигната до него. */
  podMinimuma: boolean;
  komisiona: number;
  /** Колко от сделките са на всеки процент. */
  poProcent: { procent: number; broi: number; komisiona: number }[];
}

/**
 * Комисионната за всяка група. Процентът върви с поредния номер на сделката: от петата е по-висок.
 * `zatvoreni` са вече затворените сделки на човека. Месечното е винаги на основния процент.
 */
export function smetniGrupi(r: Razbor, zatvoreni = 0): Smetnato[] {
  const parvi = r.nomer ?? zatvoreni + 1;
  let nomer = parvi;
  return r.grupi.map((g) => {
    if (r.ili) nomer = parvi;
    const mesechna = r.mesechno || !!g.mesechno;
    const iskana = g.suma ?? (mesechna ? PODDRAZHKA_MESECHNO : MIN_CENA);
    // „4 сделки за общо 6 000“ са по 1 500 на сделка: минимумът е на сделка и тогава всяка се смята от него
    const podMinimuma = !mesechna && iskana / (g.obshtoZa ?? 1) < MIN_CENA;
    const broi = mesechna ? g.broi : (g.obshtoZa ?? g.broi);
    const cyalo = g.obshtoZa && !podMinimuma && !mesechna ? iskana : null;
    const suma = podMinimuma ? MIN_CENA : cyalo !== null ? doCent(cyalo / broi) : iskana;
    const naVisokiya = mesechna ? 0 : Math.min(broi, Math.max(0, nomer + broi - PRAG_POVISHENA));
    const naOsnovniya = broi - naVisokiya;
    if (!mesechna) nomer += broi;
    const poProcent = [
      { procent: KOMISIONA, broi: naOsnovniya },
      { procent: procentZaSdelka(PRAG_POVISHENA), broi: naVisokiya },
    ]
      .filter((x) => x.broi > 0)
      .map((x) => ({ ...x, komisiona: cyalo !== null ? komisiona((cyalo * x.broi) / broi, x.procent) : doCent(komisiona(suma, x.procent) * x.broi) }));
    return { broi, suma, podMinimuma, komisiona: Math.round(poProcent.reduce((s, x) => s + x.komisiona, 0) * 100) / 100, poProcent };
  });
}

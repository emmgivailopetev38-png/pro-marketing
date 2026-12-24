/* ---------------------------------------------------------------------------
   Разпознаване на намерение без модел: признаци, точки и тежест.

   Всяко намерение носи признаци (думи и фрази). Съобщението и признаците минават
   през един и същ скелет (skelet.ts), после всяко намерение получава точки:
     • дума, съвпаднала точно                        1
     • дума с дребна правописна грешка               0,7
     • фраза от две думи                             2,5 · от три: 4
     • всеки още един съвпаднал признак              +0,25 (най-много +0,5)
   Печели най-високата тежест сред сигурните (≥ 1 точка); ако сигурни няма,
   печелят най-много точки сред плахите (≥ 0,7). Под 0,7 е „не разбрах“.
--------------------------------------------------------------------------- */

import { cenaZamyana, dumi, razlika, SAM_GLAGOL, skelet } from "./skelet";
import type { Namerenie } from "./tipove";

/** Под това е „не разбрах“. */
export const PRAG = 0.7;
/** От това нагоре съвпадението е сигурно и тежестта решава. */
export const SIGURNO = 1;

const TOCHNO = 1;
const S_GRESHKA = 0.7;
/** Скелетът на „не“. */
const NE = "ne";
const DA = "da";

/* ── Отрицанието ─────────────────────────────────────────────────────────────
   „Не искам чат, звъннете ми“ не е „не ми звънете“. Фраза, която започва с отричане,
   важи само:
     1) в едно просто изречение: думите ѝ не се събират през запетая, точка или нов ред;
     2) ако между отричането (или „да“) и следващата ѝ дума няма друг глагол:
        „не забравяйте да ми звъннете“ и „не искам да чакам звъннете ми“ са покани. */
const OTRICHA = /^(?:ne|nede(?:y|yte)|nemo(?:y|yte)|nyama|otkazvame?)$/;
/** Местоименията и пълнежът, които може да стоят след „не“, без да сменят какво се отрича. */
const PALNEZH = new Set(
  dumi(
    "ми ме ни ви се си го я ги им аз ние вие те моля повече вече изобщо въобще никога пак просто точно наистина хич никак никой някой " +
      "постоянно непрекъснато отново всеки ден толкова така molia nie vie",
  ),
);
const KANI_PREZ_NE = /^(?:zabrav|propus|4aka)/;
const ZNAK = /[,.;:!?…\n\r]+|\s[-–—]+\s|[–—]+/;
/** „тел. 0888…“, „г. Русе“: точката е от съкращение, а не край на изречение. */
const SAKRASHTENIE = /(^|[^\p{L}])(тел|моб|бр|гр|ул|г|tel|mob)\./giu;
/** „Ами не, сега не става“: само пълнеж пред „не“. */
const UVOD = new Set(["ami", "ama", "abe", "a", "e", "o", "mi", "ok", "dobre", NE]);
/** Запетаята след „не“ тук е излишна: „не, ме интересува“, „не, благодаря“. */
const SLED_NE = new Set(["mi", "me", "ni", "se", "vi", "go", "ya", "blagodarya", "mersi"]);
/** „Не искам, да ми звъните“ и нов ред след „недейте“: запетаята пред „да“ е правописна грешка. */
const PRED_DA = /^(?:iskame?|jela(?:ya|ia|em)|nede(?:y|yte)|nemo(?:y|yte)|nujda|nujno|otkazvame?)$/;
const SAMO_MOLYA = /^(?:molya|molia)(?: (?:vi|te))?$/;
/** „Не искам, наистина, да ми звъните“: вметнатото е късо и само не иска нищо. */
const DO_VMETNATO = 4;
const ISKA_NESHTO = /^(?:iska|jela|predpo4ita|moje|dobre|tryabva|ne$)/;
/** „Не бих искал“ е учтивото „не искам“. */
const BIH = /^bih(?:me)?$/;
const USLOVNO: Record<string, string> = { iskal: "iskam", iskala: "iskam", iskali: "iskame", jelal: "jelaya", jelala: "jelaya", jelali: "jelaem" };
/** „Недейте вечер да ми звъните“: кога, казано между забраната и „да“. Важи само там, не и пред глагола. */
const KOGA_PRED_DA = new Set(
  dumi("вечер вечерта сутрин сутринта нощем денем следобед обед сега днес утре често рядко всяка всяко всеки в през неделя събота уикенда почивните празниците седмицата деня нощта без нужда причина повод за напред занапред"),
);
/** След „не искам, благодаря“: кани ни, пита или иска друго. „Намерих друг“ и „вече имам“ само обясняват отказа. */
const KANI_ILI_PITA =
  /^(?:zv[auy]n(?:ete|i)|obad(?:ete|i)|(?:na)?pi6(?:ete|i)|(?:iz)?prat(?:ete|i)|(?:iz)?pra6ta(?:yte|y)|(?:po)?t[auy]rs(?:ete|i)|kolko|kak|kakvo|kakva|kakvi|kak[auy]v|koga|k[auy]de|koy|koya|za6to|li|ofert\w*|cen[ai]\w*|sre6t\w*|demo|konsultaci\w*|v[auy]pros\w*)$/;
const ISKA_DRUGO = /^(?:iska\w*|jela\w*|predpo4ita\w*|interesuva\w*|tr(?:ya|ia|a)bva\w*)$/;
const iskaOshte = (d: string[]): boolean =>
  d.some((t, i) => KANI_ILI_PITA.test(t) || (ISKA_DRUGO.test(t) && d[i - 1] !== NE && d[i - 2] !== NE));
/** „Не искам, благодаря“: благодарността накрая не се отрича, а затваря отказа. */
const UCHTIVO = /^(?:blagodarya|mersi)$/;
/** „Не искам, благодаря, приятен ден“: след благодарността може да има само сбогуване. */
const SBOGUVANE = new Set(dumi("приятен хубав лек лека успешен ден вечер нощ и на ви всичко добро хубаво успех успехи довиждане чао поздрави желая все пак извинете съжалявам"));

/** Съобщението: думите в скелет и в кое просто изречение е всяка. */
export interface Izrechenie {
  tokeni: string[];
  /** Номерът на простото изречение за всяка дума. */
  nomer: number[];
}

/** „Не бих искал да ми звъните“ → „не искам да ми звъните“. „Бих искал“ и „не бихте ли искали“ не се пипат. */
function bezBih(d: string[]): string[] {
  const i = d.findIndex((t) => BIH.test(t));
  if (i < 0) return d;
  let l = i - 1;
  while (l >= 0 && PALNEZH.has(d[l])) l--;
  let r = i + 1;
  while (r < d.length && PALNEZH.has(d[r])) r++;
  const iskam = USLOVNO[d[r] ?? ""];
  if (d[l] !== NE || !iskam) return d;
  return d.flatMap((t, j) => (j === i ? [] : j === r ? [iskam] : [t]));
}

/** Думите между знаците. Вметнатото между „не искам“ и „да ми звъните“ отива след тях. */
function parcheta(tekst: string): string[][] {
  const p = tekst.replace(SAKRASHTENIE, "$1$2 ").split(ZNAK).map(dumi).filter((d) => d.length > 0).map(bezBih);
  for (let i = 0; i < p.length - 2; i++) {
    if (!PRED_DA.test(p[i][p[i].length - 1])) continue;
    const j = [i + 2, i + 3].find((x) => p[x]?.[0] === DA);
    if (j === undefined) continue;
    const vmetnato = p.slice(i + 1, j);
    if (vmetnato.some((d) => d.length > DO_VMETNATO || d.some((t) => ISKA_NESHTO.test(t)))) continue;
    p.splice(i + 1, vmetnato.length + 1, p[j], ...vmetnato);
  }
  return p;
}

export function razdeli(tekst: string): Izrechenie {
  const tokeni: string[] = [];
  const nomer: number[] = [];
  let n = 0;
  let sledMolya = false;
  for (const d of parcheta(tekst)) {
    const eMolya = SAMO_MOLYA.test(d.join(" "));
    const predi = tokeni[tokeni.length - 1] ?? "";
    const sledNe =
      (predi === NE && (SLED_NE.has(d[0]) || tokeni.every((t) => UVOD.has(t)))) ||
      (tokeni[tokeni.length - 2] === NE && SLED_NE.has(predi)) ||
      (d[0] === DA && PRED_DA.test(predi));
    // „недейте, моля, да ми звъните“: вметнатото „моля“ не дели изречението
    if (!sledNe && !eMolya && !sledMolya) n++;
    sledMolya = eMolya;
    for (const t of d) {
      tokeni.push(t);
      nomer.push(n);
    }
  }
  return { tokeni, nomer };
}

interface Koren {
  s: string;
  /** Признакът е завършвал със „*“: хваща всяка дума, която започва така. */
  nachalo: boolean;
  /** Признакът е завършвал с „!“: само точно, без прошка за грешки („дебил“ не е „дебит“). */
  tochno: boolean;
}

export interface Priznak {
  koreni: Koren[];
  slab: boolean;
  /** Признакът е започвал с „=“: важи само ако това е цялото съобщение („да“, „не“). */
  cyal: boolean;
}

export interface Podgotveno {
  n: Namerenie;
  priznaci: Priznak[];
  bez: Priznak[];
}

export interface Kandidat {
  p: Podgotveno;
  tochki: number;
}

/** Един запис от базата („не ми звънете!“, „=стоп“) в скелет. */
export function razcheti(zapis: string): Priznak {
  const slab = zapis.startsWith("~");
  const cyal = zapis.startsWith("=");
  const koreni: Koren[] = [];
  for (const duma of (slab || cyal ? zapis.slice(1) : zapis).trim().split(/\s+/)) {
    const nachalo = duma.endsWith("*");
    const tochno = duma.endsWith("!");
    // „24/7“ или „e-mail“ дават по няколко думи в скелета; звездата важи за последната
    const chasti = dumi(nachalo || tochno ? duma.slice(0, -1) : duma);
    chasti.forEach((s, i) => koreni.push({ s, nachalo: nachalo && i === chasti.length - 1, tochno }));
  }
  return { koreni, slab, cyal };
}

/** Признаците се превръщат в скелет веднъж, при зареждане на базата. */
export function podgotvi(n: Namerenie): Podgotveno {
  return {
    n,
    priznaci: n.priznaci.map(razcheti).filter((p) => p.koreni.length > 0),
    bez: (n.bez ?? []).map(razcheti).filter((p) => p.koreni.length > 0),
  };
}

/** Колко грешки прощаваме според дължината: късите думи само точно. */
function prosteno(dalzhina: number): number {
  if (dalzhina <= 3) return 0;
  if (dalzhina === 4) return 0.5;
  if (dalzhina <= 7) return 1;
  return 2;
}

/** „Звъняхте“, „обаждахте“, „пишехме“. */
const MINALO = /h[tm]e$/;

/** Точно тази дума. Отделно от `sravni`, за да не смята грешките, когато те не се прощават. */
const eTochno = (k: Koren, duma: string): boolean =>
  // „съм“ на латиница е и „sam“, и „sym“. Обратното не важи: „съм“ не е „сам“.
  (k.nachalo ? duma.startsWith(k.s) : duma === k.s) || (k.s === SAM_GLAGOL && !k.nachalo && (duma === "sam" || duma === "sym"));

/** Една и съща дума, в която само „й“ или „ъ“ са написани другояче на латиница: „iztriite“ е „изтрийте“. */
const sashtaDuma = (k: Koren, duma: string): boolean => eTochno(k, duma) || (k.s.length > 3 && razlika(k.s, duma, 0.5) <= 0.5);

/** 1 = точно, 0,7 = с дребна грешка, 0 = не е тази дума. */
function sravni(k: Koren, duma: string, otricha = false): number {
  if (eTochno(k, duma)) return TOCHNO;
  if (k.tochno) return 0;
  // след отричане миналото време не е заповед с грешка: „не ми се обаждахте“ не е „не ми се обаждайте“
  if (otricha && !k.nachalo && MINALO.test(duma) !== MINALO.test(k.s)) return 0;
  const L = k.s.length;
  const t = prosteno(L);
  if (t === 0) return 0;
  // грешките рядко са в първата буква; това пази от „сена“ вместо „цена“
  if (cenaZamyana(k.s[0], duma[0]) >= 1) return 0;
  if (!k.nachalo) return razlika(k.s, duma, t) <= t ? S_GRESHKA : 0;
  for (const d of [L, L - 1, L + 1]) {
    if (d < 1 || d > duma.length) continue;
    if (razlika(k.s, duma.slice(0, d), t) <= t) return S_GRESHKA;
  }
  return 0;
}

/**
 * Отрича ли фразата точно това, което пише в признака? `zaeti` са думите от прозореца, които тя е
 * заела, а `ot` е мястото на отричането в него. Правилата са описани горе, при OTRICHA.
 */
function otrichaTova(prozorec: string[], nomer: number[], zaeti: Set<number>, ot: number, sDa: boolean): boolean {
  const mesta = [...zaeti].sort((a, b) => a - b);
  if (nomer[mesta[0]] !== nomer[mesta[mesta.length - 1]]) return false;
  // „не може ли да ми звъннете“ пита, а не отрича
  if (prozorec.some((t, i) => t === "li" && i > mesta[0] && i < mesta[mesta.length - 1] && !zaeti.has(i))) return false;
  // „недей да забравяш да ми звъннеш“, „не искам да чакам да ми звъннете“ са покани
  if (prozorec.some((t, i) => KANI_PREZ_NE.test(t) && i > mesta[0] && i < mesta[mesta.length - 1] && !zaeti.has(i))) return false;
  /** Първата дума след това място, която не е пълнеж, от фразата ли е. */
  const vazhi = (i: number): boolean => {
    let j = i + 1;
    while (j < prozorec.length && PALNEZH.has(prozorec[j])) j++;
    if (sDa && i === ot) {
      // „недейте вечер да ми звъните“: обстоятелството пред „да“ не сменя какво се забранява
      let q = j;
      while (q < prozorec.length && (KOGA_PRED_DA.has(prozorec[q]) || PALNEZH.has(prozorec[q]))) q++;
      if (prozorec[q] === DA && zaeti.has(q)) j = q;
    }
    const sled = mesta.filter((m) => m > i);
    // „недейте да ми“: след „да“ във фразата има само местоимение, то трябва да е преди глагола
    return sled.length === 0 || (sled.some((m) => !PALNEZH.has(prozorec[m])) ? zaeti.has(j) : sled[0] < j);
  };
  return vazhi(ot) && (!sDa || prozorec.some((t, i) => t === DA && vazhi(i)));
}

/**
 * Силата на един признак в съобщението; 0, ако го няма.
 * Думите на фразата трябва да са близо една до друга (до две чужди думи помежду им),
 * в какъвто и да е ред: „колко ще ми струва“ е „колко струва“.
 * При `stroga` думите трябва да са една след друга, в същия ред („не искам“), и без
 * правописна грешка: иначе забраната „рекламации“ сваля и „реклами“.
 * Една дума от съобщението брои само веднъж: „съм“ не е „сам съм“.
 * „Не“ отрича това, което идва след него: фраза, която започва с „не“, се търси от самото „не“
 * нататък. Иначе „сега не ползвам CRM“ се чете като „не сега“.
 * През знак и през друг глагол отричането не минава: виж OTRICHA и `otrichaTova`. Само „благодаря“
 * в края стои и след друг глагол: „не искам среща, благодаря“ е „не, благодаря“.
 * Признак с „=“ иска съобщението да е точно тези думи и нищо друго.
 */
export function sila(pr: Priznak, { tokeni, nomer }: Izrechenie, stroga: boolean): number {
  const k = pr.koreni.length;
  if (pr.cyal) {
    if (tokeni.length !== k) return 0;
    for (let i = 0; i < k; i++) if (!sashtaDuma(pr.koreni[i], tokeni[i])) return 0;
    return 1.5 * k - 0.5;
  }
  const shirina = stroga ? k : k + 2;
  const otricha = !stroga && k > 1 && OTRICHA.test(pr.koreni[0].s);
  const sDa = otricha && pr.koreni.some((x) => x.s === DA);
  const uchtivo = otricha && UCHTIVO.test(pr.koreni[k - 1].s);
  let nai = 0;
  for (let ot = 0; ot < tokeni.length; ot++) {
    // строгите фрази са хиляди: без първата дума няма смисъл да се гледа нататък
    if (stroga && !eTochno(pr.koreni[0], tokeni[ot])) continue;
    const prozorec = tokeni.slice(ot, ot + shirina);
    if (prozorec.length < k) break;
    if (!stroga && k > 1 && pr.koreni[0].s === NE && prozorec[0] !== NE) continue;
    const zaeti = new Set<number>();
    let sbor = 0;
    let ima = true;
    let otrichane = 0;
    let posledna = 0;
    for (let i = 0; i < k && ima; i++) {
      let q = 0;
      if (stroga) q = eTochno(pr.koreni[i], prozorec[i]) ? TOCHNO : 0;
      else {
        let koya = -1;
        for (let j = 0; j < prozorec.length; j++) {
          const s = zaeti.has(j) ? 0 : sravni(pr.koreni[i], prozorec[j], otricha);
          if (s > q) {
            q = s;
            koya = j;
          }
        }
        if (i === 0) otrichane = koya;
        posledna = koya;
        zaeti.add(koya);
      }
      if (q === 0) ima = false;
      sbor += q;
    }
    if (ima && uchtivo) {
      // „не искам, благодаря, звъннете ми“ продължава с друго, а „…, благодаря, намерих друг“ само обяснява отказа
      const n = nomer[ot + posledna];
      const ostatak = tokeni.filter((_, i) => nomer[i] > n);
      if (ostatak.some((t) => !SBOGUVANE.has(t)) && iskaOshte(ostatak)) continue;
      // „не работи линкът, благодаря“ е проблем, а „не знам какво ми трябва, благодаря“ не е „не ми трябва“
      let j = otrichane + 1;
      while (PALNEZH.has(prozorec[j])) j++;
      if (prozorec[j] === "raboti" || (k > 2 && !zaeti.has(j))) continue;
    } else if (ima && otricha && !otrichaTova(prozorec, nomer.slice(ot, ot + shirina), zaeti, otrichane, sDa)) continue;
    if (ima) nai = Math.max(nai, (sbor / k) * (1.5 * k - 0.5));
  }
  return nai;
}

function ocheni(p: Podgotveno, izr: Izrechenie): number {
  for (const b of p.bez) if (sila(b, izr, true) > 0) return 0;
  let nai = 0;
  let silni = 0;
  let slabi = 0;
  for (const pr of p.priznaci) {
    const s = sila(pr, izr, false);
    if (s === 0) continue;
    if (pr.slab) slabi++;
    else {
      silni++;
      if (s > nai) nai = s;
    }
  }
  // слаб признак сам не стига; два заедно дават плах отговор
  if (silni === 0) return slabi >= 2 ? PRAG : 0;
  return nai + Math.min(0.5, 0.25 * (silni - 1 + slabi));
}

/* „Клиент ми каза не ми звънете повече“, „ако клиентът напише спрете“: чужди думи, а не отказ към нас. */
const KLIENT = /^(?:klient|pacient|kupuva4|potrebitel|posetitel)\w*$/;
const NYAKOY = /^(?:4ovek(?:at|a)?|nyakoy|horata?|lii?d\w*)$/;
const KAZVA = /^(?:kaj(?:e|at)|kaz(?:a|va|vat|aha|al[aio]?)|pi6(?:e|at)|pisa(?:ha|l[aio]?)?|napi6(?:e|at)|napisa(?:ha|l[aio]?)?)$/;
/** За „някой“ само предположение: „някой ми каза да не ви вярвам, спрете“ си е отказ. */
const BI_KAZAL = /^(?:kaj(?:e|at)|napi6(?:e|at))$/;

/** Съобщението без чуждите думи: от „клиентът каза“ до края на простото изречение (или на следващото, ако тук свършва). */
function bezChuzhdiDumi({ tokeni, nomer }: Izrechenie): Izrechenie | null {
  for (let i = 0; i < tokeni.length; i++) {
    const kazva = KLIENT.test(tokeni[i]) ? KAZVA : NYAKOY.test(tokeni[i]) ? BI_KAZAL : null;
    if (!kazva) continue;
    for (let j = i + 1; j <= i + 4 && j < tokeni.length && nomer[j] === nomer[i]; j++) {
      if (!kazva.test(tokeni[j])) continue;
      let kray = j + 1;
      while (kray < tokeni.length && nomer[kray] === nomer[j + 1]) kray++;
      const ostava = (_: unknown, x: number) => x <= j || x >= kray;
      return { tokeni: tokeni.filter(ostava), nomer: nomer.filter(ostava) };
    }
  }
  return null;
}

/* „Не ми пишете тук, звъннете ми“ отказва канала, а не нас. Кани ли ни някое изречение да му звъннем,
   изреченията, които отказват само писането, не са отказ. „Не ми пишете, не ми звънете“ си остава отказ. */
const PISANE = /^(?:(?:na)?pi6|(?:iz)?pra6t|i?me[yi]l|s[auy]ob6t)/;
const DRUG_OTKAZ = /^(?:zv[auy]n|obaj|obad|(?:po)?t[auy]rs|bezpoko|zanimav|tormoz|iztri|(?:pre)?mahn|zali4|otpi6|spam|s[auy]dya)/;
const POVELITELNO = /^(?:zv[auy]n(?:ete|i)|obad(?:ete|i))$/;
const NA_MEN = /^(?:mi|ni|se)$/;
/** Пред поканата без знак: „и звънете ми“ и „повече звънете ми“ продължават отричането. */
const PRODALZHAVA = /^(?:ne|da|i|ili|nito|nede.*|nemo.*)$/;
const OTRICHA_NESHTO = /(?:^| )(?:ne|nito|nyama|nikoga|stiga|sprete|spri|nede\w*|nemo\w*|otkaz\w*)(?: |$)|pove4e$/;
const KANI =
  /(?:^| )(?:(?:mi|ni) zv[auy]n(?:ete|i)|zv[auy]n(?:ete|i) (?:mi|ni)|obad(?:ete|i) (?:(?:mi|ni) )?se|(?:po)?t[auy]rs(?:ete|i) (?:me|ni)|4akam obajdane|(?:iskame?|jela(?:ya|em)|predpo4itame?|moje(?:te)?|neka|dobre) (?:\w+ ){0,3}(?:zv[auy]n(?:[ei]te|i6)|obad(?:ite|i6)|obajda(?:te|6|ne)|govorim|pogovorim|razgovaryame|razgovor|4uem|telefona))(?: |$)/;

function bezOtkazanoPisane({ tokeni, nomer }: Izrechenie): Izrechenie | null {
  const izrecheniya: string[][] = [];
  tokeni.forEach((t, i) => {
    const predi = tokeni[i - 1] ?? "";
    const pokana = POVELITELNO.test(t) && NA_MEN.test(tokeni[i + 1] ?? "") && !PALNEZH.has(predi) && !PRODALZHAVA.test(predi);
    if (i === 0 || nomer[i] !== nomer[i - 1] || pokana) izrecheniya.push([]);
    izrecheniya[izrecheniya.length - 1].push(t);
  });
  const kani = (d: string[]): boolean => KANI.test(d.join(" ")) && !OTRICHA_NESHTO.test(d.join(" "));
  if (!izrecheniya.some(kani)) return null;
  const ostavat = izrecheniya.filter((d) => kani(d) || !d.some((t) => PISANE.test(t)) || d.some((t) => DRUG_OTKAZ.test(t)));
  if (ostavat.length === izrecheniya.length) return null;
  return { tokeni: ostavat.flat(), nomer: ostavat.flatMap((d, i) => d.map(() => i)) };
}

/** Всички намерения с поне PRAG точки, най-вероятното отпред. */
export function klasirai(tekst: string, podgotveni: Podgotveno[]): Kandidat[] {
  let izr = razdeli(tekst);
  if (izr.tokeni.length === 0) return [];
  // стои ли отказът само в думите на клиента, търсим темата в останалото
  const bezChuzhdi = bezChuzhdiDumi(izr);
  if (bezChuzhdi) {
    const cyaloto = izr;
    if (podgotveni.some((p) => p.n.spri && ocheni(p, cyaloto) >= PRAG && ocheni(p, bezChuzhdi) < PRAG)) izr = bezChuzhdi;
  }
  const zaOtkaz = bezOtkazanoPisane(izr) ?? izr;
  const kandidati: Kandidat[] = [];
  for (const p of podgotveni) {
    const tochki = ocheni(p, p.n.spri ? zaOtkaz : izr);
    if (tochki >= PRAG) kandidati.push({ p, tochki });
  }
  const imaSigurni = kandidati.some((k) => k.tochki >= SIGURNO);
  return kandidati.sort((a, b) => {
    if (imaSigurni) {
      // сигурните пред плахите; сред сигурните решава тежестта, после точките
      const sa = a.tochki >= SIGURNO ? 1 : 0;
      const sb = b.tochki >= SIGURNO ? 1 : 0;
      if (sa !== sb) return sb - sa;
      if (sa === 1 && a.p.n.tezhest !== b.p.n.tezhest) return b.p.n.tezhest - a.p.n.tezhest;
    }
    if (a.tochki !== b.tochki) return b.tochki - a.tochki;
    return b.p.n.tezhest - a.p.n.tezhest;
  });
}

/** За тестовете на базата: скелетът на един признак, както го вижда двигателят. */
export function skeletNaPriznak(zapis: string): string {
  return skelet(zapis.replace(/^[~=]/, "").replace(/[*!]/g, ""));
}

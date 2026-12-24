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

/** 1 = точно, 0,7 = с дребна грешка, 0 = не е тази дума. */
function sravni(k: Koren, duma: string): number {
  if (k.nachalo ? duma.startsWith(k.s) : duma === k.s) return TOCHNO;
  // „съм“ на латиница е и „sam“, и „sym“. Обратното не важи: „съм“ не е „сам“.
  if (k.s === SAM_GLAGOL && !k.nachalo && (duma === "sam" || duma === "sym")) return TOCHNO;
  if (k.tochno) return 0;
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
 * Силата на един признак в съобщението; 0, ако го няма.
 * Думите на фразата трябва да са близо една до друга (до две чужди думи помежду им),
 * в какъвто и да е ред: „колко ще ми струва“ е „колко струва“.
 * При `stroga` думите трябва да са една след друга, в същия ред („не искам“), и без
 * правописна грешка: иначе забраната „рекламации“ сваля и „реклами“.
 * Една дума от съобщението брои само веднъж: „съм“ не е „сам съм“.
 * „Не“ отрича това, което идва след него: фраза, която започва с „не“, се търси от самото „не“
 * нататък. Иначе „сега не ползвам CRM“ се чете като „не сега“.
 * Признак с „=“ иска съобщението да е точно тези думи и нищо друго.
 */
export function sila(pr: Priznak, tokeni: string[], stroga: boolean): number {
  const k = pr.koreni.length;
  if (pr.cyal) {
    if (tokeni.length !== k) return 0;
    for (let i = 0; i < k; i++) if (sravni(pr.koreni[i], tokeni[i]) !== TOCHNO) return 0;
    return 1.5 * k - 0.5;
  }
  const shirina = stroga ? k : k + 2;
  let nai = 0;
  for (let ot = 0; ot < tokeni.length; ot++) {
    const prozorec = tokeni.slice(ot, ot + shirina);
    if (prozorec.length < k) break;
    if (!stroga && k > 1 && pr.koreni[0].s === NE && prozorec[0] !== NE) continue;
    const zaeti = new Set<number>();
    let sbor = 0;
    let ima = true;
    for (let i = 0; i < k && ima; i++) {
      let q = 0;
      if (stroga) q = sravni(pr.koreni[i], prozorec[i]) === TOCHNO ? TOCHNO : 0;
      else {
        let koya = -1;
        for (let j = 0; j < prozorec.length; j++) {
          const s = zaeti.has(j) ? 0 : sravni(pr.koreni[i], prozorec[j]);
          if (s > q) {
            q = s;
            koya = j;
          }
        }
        zaeti.add(koya);
      }
      if (q === 0) ima = false;
      sbor += q;
    }
    if (ima) nai = Math.max(nai, (sbor / k) * (1.5 * k - 0.5));
  }
  return nai;
}

function ocheni(p: Podgotveno, tokeni: string[]): number {
  for (const b of p.bez) if (sila(b, tokeni, true) > 0) return 0;
  let nai = 0;
  let silni = 0;
  let slabi = 0;
  for (const pr of p.priznaci) {
    const s = sila(pr, tokeni, false);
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

/** Всички намерения с поне PRAG точки, най-вероятното отпред. */
export function klasirai(tekst: string, podgotveni: Podgotveno[]): Kandidat[] {
  const tokeni = dumi(tekst);
  if (tokeni.length === 0) return [];
  const kandidati: Kandidat[] = [];
  for (const p of podgotveni) {
    const tochki = ocheni(p, tokeni);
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

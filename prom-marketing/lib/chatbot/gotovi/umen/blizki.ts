/* ---------------------------------------------------------------------------
   Близки намерения при празно класиране: „цнеа“, „рклеми“.

   Прошката е с една стъпка по-голяма от тази на ядрото, затова резултатът само се предлага.
   Най-близкото е отказ или действие („сперте“) → връща се само то, със `zabraneno`.
--------------------------------------------------------------------------- */

import { razdeli, sila, SIGURNO, type Izrechenie, type Podgotveno, type Priznak } from "../razpoznai";
import { razlika } from "../skelet";

const NAI_MNOGO = 3;
/** В дълго съобщение една изкривена дума не стига, за да гадаем. */
const NAI_MNOGO_DUMI = 6;
const NAI_KASA = 4;
/** Точките на близко са под прага на ядрото (0,7). */
const TAVAN = 0.69;
/** Да предложим „Нещо не е наред“ или „English“ заради сгрешена буква е обидно или нелепо. */
const NE_SE_PREDLAGA = new Set(["obida", "en"]);

/** Колко грешки прощаваме; до пет букви само разменени (виж `blizost`). */
function prosteno(dalzhina: number): number {
  if (dalzhina < 6) return 1;
  return dalzhina < 9 ? 2 : 2.5;
}

const podredeni = (d: string): string => [...d].sort().join("");
const GLASNA = /[aeiouy]/g;
/** При повече от една грешка съгласните трябва да са същите: „рклеми“ е „реклами“, а „калории“ не е „камери“. */
const sashtiSaglasni = (a: string, b: string): boolean => podredeni(a.replace(GLASNA, "")) === podredeni(b.replace(GLASNA, ""));
/** „Не ми трябват рклеми“: отказаната тема не се предлага. */
const OTRICHA = /^(?:ne|nyama[mt]?|nito|bez|nede(?:y|yte)|nemo(?:y|yte)|stiga)$/;

/** Близост на две думи: 1 = еднакви, 0 = различни. */
function blizost(k: Priznak["koreni"][number], duma: string): number {
  if (k.s === duma || (k.nachalo && duma.startsWith(k.s))) return 1;
  const L = k.s.length;
  if (k.tochno || L < NAI_KASA || duma.length < NAI_KASA) return 0;
  // първата буква рядко е сгрешена; разменена с втората може
  if (k.s[0] !== duma[0] && !(k.s[0] === duma[1] && k.s[1] === duma[0])) return 0;
  const t = prosteno(L);
  const sravni = (d: string): number => {
    if (L < 6 && podredeni(k.s) !== podredeni(d)) return 0;
    const r = razlika(k.s, d, t);
    return r <= t && (r <= 1 || sashtiSaglasni(k.s, d)) ? 1 - r / L : 0;
  };
  if (!k.nachalo) return sravni(duma);
  return Math.max(...[L - 1, L, L + 1].filter((n) => n >= NAI_KASA && n <= duma.length).map((n) => sravni(duma.slice(0, n))), 0);
}

/** Близостта на цял признак: думите му една до друга, в какъвто и да е ред („ми изтрите“). */
function blizostNaPriznak(pr: Priznak, izr: Izrechenie, poznati: ReadonlySet<string>): number {
  const { tokeni } = izr;
  const k = pr.koreni.length;
  // каквото ядрото познава сигурно, е най-близкото
  if (!pr.slab && sila(pr, izr, false) >= SIGURNO) return 1;
  if (pr.slab || k > tokeni.length || (pr.cyal && k !== tokeni.length)) return 0;
  // правилно написана дума от базата не е сгрешена друга дума
  const ocenka = (x: Priznak["koreni"][number], duma: string): number => {
    const v = blizost(x, duma);
    return v < 1 && poznati.has(duma) ? 0 : v;
  };
  const b = pr.koreni.map((x) => tokeni.map((duma) => ocenka(x, duma)));
  if (b.some((red) => red.every((v) => v === 0))) return 0;
  let nai = 0;
  for (let ot = 0; ot + k <= tokeni.length; ot++) {
    const svobodni = new Set(Array.from({ length: k }, (_, i) => ot + i));
    let sbor = 0;
    for (const red of b) {
      const koya = [...svobodni].reduce((a, j) => (red[j] > red[a] ? j : a), [...svobodni][0]);
      if (red[koya] === 0) {
        sbor = 0;
        break;
      }
      svobodni.delete(koya);
      sbor += red[koya];
    }
    nai = Math.max(nai, sbor / k);
  }
  return nai;
}

const rechnici = new WeakMap<Podgotveno[], Set<string>>();
function rechnik(podgotveni: Podgotveno[]): Set<string> {
  let r = rechnici.get(podgotveni);
  if (!r) {
    r = new Set(podgotveni.flatMap((p) => p.priznaci.flatMap((pr) => pr.koreni.map((k) => k.s))));
    rechnici.set(podgotveni, r);
  }
  return r;
}

/** `zabraneno`: най-близкото е отказ или тежест 3; викащият връща ядрото, а такова никога не се предлага. */
export function blizki(tekst: string, podgotveni: Podgotveno[], nai = NAI_MNOGO): { kluch: string; tochki: number; zabraneno?: true }[] {
  const izr = razdeli(tekst);
  if (izr.tokeni.length === 0 || izr.tokeni.length > NAI_MNOGO_DUMI) return [];
  const poznati = rechnik(podgotveni);
  const red = podgotveni
    .map((p) => ({ p, b: Math.max(0, ...p.priznaci.map((pr) => blizostNaPriznak(pr, izr, poznati))) }))
    .filter((x) => x.b > 0)
    .sort((a, b) => b.b - a.b);
  if (red.length === 0) return [];
  const zabranen = ({ p: { n } }: (typeof red)[number]): boolean => n.tezhest === 3 || n.spri === true || n.bezForma === true;
  const tochki = (b: number): number => Math.round(b * TAVAN * 100) / 100;
  // при равна близост забраненото е първо
  const parvi = red.filter((x) => x.b === red[0].b);
  const lost = parvi.find(zabranen);
  if (lost) return [{ kluch: lost.p.n.kluch, tochki: tochki(lost.b), zabraneno: true }];
  const mozhe = ({ p: { n, bez } }: (typeof red)[number]): boolean =>
    (n.tezhest === 1 || n.tezhest === 2) && !NE_SE_PREDLAGA.has(n.kluch) && !bez.some((b) => sila(b, izr, true) > 0);
  // „здрваей“ е поздрав: щом най-близкото не се предлага, не гадаем с по-далечно
  if (!parvi.some(mozhe) || izr.tokeni.some((t) => OTRICHA.test(t))) return [];
  return red
    .filter((x) => !zabranen(x) && mozhe(x))
    .slice(0, nai)
    .map((x) => ({ kluch: x.p.n.kluch, tochki: tochki(x.b) }));
}

/* Уточняване между близки намерения, избор след него и отговор на повторен въпрос. */

import { SIGURNO, type Kandidat } from "../razpoznai";
import { dumi, razlika, skelet } from "../skelet";
import type { Buton, Sastoyanie } from "../tipove";
import { K_DRUGO, K_UTOCHNI } from "./kluchove";
import type { Tekstove2 } from "./tekstove";

/** Колко точки делят двама плахи, за които още питаме. */
export const RAZLIKA_ZA_VAPROS = 0.15;
const NAI_MNOGO_IZBORI = 3;
const NAI_MNOGO_DUMI = 3;
/** Дробите: 0,85 − 0,7 е малко над 0,15. */
const DROB = 1e-9;

/** Може ли намерението да се предложи: тема или въпрос, никога отказ или действие. */
export function sePredlaga({ p: { n } }: Kandidat): boolean {
  return (n.tezhest === 1 || n.tezhest === 2) && !n.spri && !n.bezForma;
}

/** Поне двама плахи с тежест 1–2 и разлика до 0,15 → ключовете им (до три); иначе null. */
export function zaUtochnenie(red: Kandidat[], s: Sastoyanie): string[] | null {
  const parvi = red[0];
  // два пъти подред не се пита; при плахо действие или любезност отговаря ядрото
  if (!parvi || s.posledno === K_UTOCHNI || parvi.tochki >= SIGURNO || !sePredlaga(parvi)) return null;
  const blizo = red.filter((k) => sePredlaga(k) && parvi.tochki - k.tochki <= RAZLIKA_ZA_VAPROS + DROB);
  return blizo.length >= 2 ? blizo.slice(0, NAI_MNOGO_IZBORI).map((k) => k.p.n.kluch) : null;
}

/** „Обучение с ваучер“, „сайт и реклами“: свързаните думи са едно искане, а не избор. */
const SVARZVA = new Set(dumi("и или с със за в във на от към плюс"));

/** Двама сигурни с еднакви точки и тежест в съобщение до три думи („реклами салон“) → ключовете им; иначе null. */
export function tyasnoUtochnenie(red: Kandidat[], tekst: string): string[] | null {
  const parvi = red[0];
  if (!parvi || parvi.tochki < SIGURNO || !sePredlaga(parvi)) return null;
  const d = dumi(tekst);
  if (d.length > NAI_MNOGO_DUMI || d.some((t) => SVARZVA.has(t))) return null;
  const ednakvi = red.filter((k) => sePredlaga(k) && k.p.n.tezhest === parvi.p.n.tezhest && Math.abs(k.tochki - parvi.tochki) < DROB);
  return ednakvi.length >= 2 ? ednakvi.slice(0, NAI_MNOGO_IZBORI).map((k) => k.p.n.kluch) : null;
}

const PO_RED: RegExp[] = [
  /^(?:1|p[auy]rv(?:o|a|i|oto|ata|iya|iyat|ia|iat))$/,
  /^(?:2|vtor(?:o|a|i|oto|ata|iya|iyat|ia|iat))$/,
  /^(?:3|tret(?:o|a|i|oto|ata|iya|iyat|ia|iat))$/,
];
const POSLEDNOTO = /^posledn(?:o|oto|ata|iya|iyat)$/;
const DRUGO = /^(?:ne )?(?:(?:ne6to )?drugo(?:to)?|nito (?:edno(?:to)?|edna(?:ta)?|edin|dvete)|nikoe|ni6to ot tova)$/;
/** Около избора: „ами първото“, „да, второто“, „за 2“, „номер 1“. „Не“ не е тук: „не, първото“ е неясно. */
const OKOLO = new Set(dumi("а ами ама е ок да за добре номер вариант моля"));
const NAI_KAS_ETIKET_S_GRESHKA = 6;

/** „Първото“, „2“, „друго“ или написан етикет → ключ, "drugo" или null. */
export function izborOtTekst(tekst: string, drugi: string[], etiket: (k: string) => string): string | null {
  const vsichki = dumi(tekst);
  if (vsichki.length === 0 || drugi.length === 0) return null;
  const golo = (d: string[]): string => d.filter((t) => !OKOLO.has(t)).join(" ");

  // етикетът може да е и по-дълъг от три думи
  const cyalo = vsichki.join(" ");
  const nadpisi = drugi.map((k) => ({ k, s: skelet(etiket(k)) })).filter((x) => x.s !== "");
  const napisano = golo(vsichki);
  const ednakav =
    nadpisi.find((x) => x.s === cyalo) ??
    nadpisi.find((x) => napisano !== "" && golo(x.s.split(" ")) === napisano) ??
    nadpisi.find((x) => x.s.length >= NAI_KAS_ETIKET_S_GRESHKA && razlika(x.s, cyalo, 1) <= 1);
  if (ednakav) return ednakav.k;

  if (vsichki.length > NAI_MNOGO_DUMI) return null;
  if (DRUGO.test(napisano)) return K_DRUGO;
  if (POSLEDNOTO.test(napisano)) return drugi[drugi.length - 1];
  const koe = PO_RED.findIndex((r) => r.test(napisano));
  return koe >= 0 ? (drugi[koe] ?? null) : null;
}

const TELEFON: Buton = { tekst: "Остави телефон", deistvie: { vid: "forma" } };

/** До три предложения и изход към човек. Нито едно не е главно: „да“ не бива да избира вместо човека. */
function predlozheniya(kluchove: string[], etiket: (k: string) => string): Buton[] {
  const izbori = [...new Set(kluchove)].map((k): Buton => ({ tekst: etiket(k), kam: k })).filter((b) => b.tekst !== "");
  return [...izbori.slice(0, NAI_MNOGO_IZBORI), { ...TELEFON }];
}

export function sglobiUtochnenie(kluchove: string[], etiket: (k: string) => string, t: Tekstove2): { tekst: string; butoni: Buton[] } {
  return { tekst: t.utochniNyakolko, butoni: predlozheniya(kluchove, etiket) };
}

export function sglobiPovtor(drugi: string[], etiket: (k: string) => string, t: Tekstove2): { tekst: string; butoni: Buton[] } {
  return { tekst: t.povtor, butoni: predlozheniya(drugi, etiket) };
}

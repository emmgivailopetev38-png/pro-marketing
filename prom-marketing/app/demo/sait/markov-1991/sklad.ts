"use client";

import { useSyncExternalStore } from "react";
import { DOSTAVKA, P, PRODUKTI, type Produkt } from "./danni";

/* Една обща количка за витрината, кутиите и чата (без localStorage: живее само докато страницата е отворена).
   Отстъпките на кутиите, абонамента и промото са ПРИМЕРНИ (не са от сайта им). Цените на продуктите са техните. */

export type Sastav = { id: string; kol: number };
export type Paket = { id: string; ime: string; kratko: string; sastav: Sastav[]; otstapka: number; snimka: string; proba?: boolean };

/** kol = брой за „br“/„tarelka“, грамове за „kg“. */
export const PAKETI: Paket[] = [
  { id: "koleda", ime: "Коледна кутия Марков 1991", kratko: "Сухите мезета за празничната трапеза, с бабе за Коледа", otstapka: 0.08, snimka: "p-lukanka", sastav: [{ id: "lukanka", kol: 2 }, { id: "sudzhuk", kol: 2 }, { id: "sushen-vrat", kol: 500 }, { id: "delikatesen-shpek", kol: 500 }, { id: "tsarska-slanina", kol: 500 }, { id: "babe", kol: 500 }] },
  { id: "skara8", ime: "Кутия за скара за 8 души", kratko: "Кебапчета, кюфтета, кърначе, наденица и врат", otstapka: 0.1, snimka: "p-kebapche", sastav: [{ id: "kebapche", kol: 2 }, { id: "kyufte", kol: 2 }, { id: "karnache", kol: 1 }, { id: "surova-nadenitsa", kol: 1000 }, { id: "svinski-vrat", kol: 1500 }] },
  { id: "skara4", ime: "Кутия за скара за 4 души", kratko: "Една тарелка кебапчета, една кюфтета, наденица и врат", otstapka: 0.08, snimka: "p-kyufte", sastav: [{ id: "kebapche", kol: 1 }, { id: "kyufte", kol: 1 }, { id: "surova-nadenitsa", kol: 500 }, { id: "svinski-vrat", kol: 1000 }] },
  { id: "severozapad", ime: "Кутия Северозапад", kratko: "Луканка, суджук, петрохан, пастърма и сланина", otstapka: 0.1, snimka: "p-sudzhuk", sastav: [{ id: "lukanka", kol: 1 }, { id: "sudzhuk", kol: 1 }, { id: "petrohan", kol: 1 }, { id: "sushen-vrat", kol: 300 }, { id: "tsarska-slanina", kol: 300 }] },
  { id: "frizer", ime: "Кутия за фризера", kratko: "Месо за около месец: кайма, врат, кебапчета, кюфтета", otstapka: 0.12, snimka: "p-kayma", sastav: [{ id: "kayma", kol: 2000 }, { id: "svinski-vrat", kol: 2000 }, { id: "kebapche", kol: 2 }, { id: "kyufte", kol: 2 }, { id: "surova-nadenitsa", kol: 1000 }] },
  { id: "proba", ime: "Кутия за проба", kratko: "За първа поръчка: луканка, шпек и царска сланина", otstapka: 0.08, snimka: "p-shpek", proba: true, sastav: [{ id: "lukanka", kol: 1 }, { id: "delikatesen-shpek", kol: 200 }, { id: "tsarska-slanina", kol: 200 }] },
];
export const PK = Object.fromEntries(PAKETI.map((p) => [p.id, p])) as Record<string, Paket>;

export const PROMO = { id: "tsarska-slanina", otstapka: 0.1 };
export const ABONAMENT_OTSTAPKA = 0.1;
export const SAM_NIVA = [
  { broi: 3, otstapka: 0.05 },
  { broi: 5, otstapka: 0.1 },
];

export type Red =
  | { kluch: string; tip: "produkt"; id: string; kol: number }
  | { kluch: string; tip: "paket"; id: string; kol: number; abonament?: boolean }
  | { kluch: string; tip: "sam"; kol: number; sastav: Sastav[]; otstapka: number }
  | { kluch: string; tip: "karta"; kol: number; stoinost: number };

type Sast = { redove: Red[]; hlyab: boolean; ai: boolean; posledno: string; downsell: "skrit" | "pokazan" | "veche" };
let s: Sast = { redove: [], hlyab: false, ai: false, posledno: "", downsell: "skrit" };
const slushateli = new Set<() => void>();
function smeni(n: Partial<Sast>) {
  s = { ...s, ...n };
  slushateli.forEach((f) => f());
}
const abonirai = (f: () => void) => {
  slushateli.add(f);
  return () => slushateli.delete(f);
};
const PRAZNO = s;
export function useKolichka() {
  return useSyncExternalStore(abonirai, () => s, () => PRAZNO);
}

export const kr = (x: number) => Math.round(x * 100) / 100;
/** Цената на кутиите се закръгля надолу до 10 цента. */
const kr10 = (x: number) => Math.floor(x * 10 + 1e-6) / 10;

export function cenaProdukt(p: Produkt, kol: number, sPromo = true) {
  const baza = p.ed === "kg" ? (p.cena * kol) / 1000 : p.cena * kol;
  const promo = sPromo && p.id === PROMO.id ? 1 - PROMO.otstapka : 1;
  return kr(baza * promo);
}
export function sborSastav(sastav: Sastav[]) {
  return kr(sastav.reduce((a, x) => a + cenaProdukt(P[x.id], x.kol, false), 0));
}
export function cenaPaket(pk: Paket, abonament = false) {
  const stara = sborSastav(pk.sastav);
  const nova = kr10(stara * (1 - pk.otstapka - (abonament ? ABONAMENT_OTSTAPKA : 0)));
  return { stara, nova, spestyavash: kr(stara - nova) };
}
export function nivoSam(broi: number) {
  return [...SAM_NIVA].reverse().find((n) => broi >= n.broi)?.otstapka ?? 0;
}
export function cenaRed(r: Red): number {
  if (r.tip === "produkt") return cenaProdukt(P[r.id], r.kol);
  if (r.tip === "paket") return kr(cenaPaket(PK[r.id], r.abonament).nova * r.kol);
  if (r.tip === "sam") return kr10(sborSastav(r.sastav) * (1 - r.otstapka));
  return r.stoinost * r.kol;
}
export function imaTeglo(r: Red) {
  if (r.tip === "produkt") return P[r.id].ed === "kg";
  if (r.tip === "karta") return false;
  const sastav = r.tip === "paket" ? PK[r.id].sastav : r.sastav;
  return sastav.some((x) => P[x.id].ed === "kg");
}
export function imeRed(r: Red) {
  if (r.tip === "produkt") return P[r.id].ime;
  if (r.tip === "paket") return PK[r.id].ime + (r.abonament ? " · всеки месец" : "");
  if (r.tip === "sam") return `Твоята кутия · ${r.sastav.length} артикула`;
  return `Подаръчна карта ${r.stoinost} €`;
}
export function samoKaravana(redove: Red[]) {
  return redove.some((r) => r.tip === "produkt" && P[r.id].samoKaravana);
}

export function smetka(redove: Red[]) {
  const sbor = kr(redove.reduce((a, r) => a + cenaRed(r), 0));
  const broi = redove.reduce((a, r) => a + (r.tip === "produkt" && P[r.id].ed === "kg" ? 1 : r.kol), 0);
  const doBezplatna = kr(Math.max(0, DOSTAVKA.bezplatnaNad - sbor));
  return { sbor, broi, doBezplatna, bezplatna: sbor >= DOSTAVKA.bezplatnaNad, teglo: redove.some(imaTeglo) };
}

/** Upsell: продукти, чиято цена е най-близо до липсващото до безплатна доставка (за предпочитане малко над него). */
export function predlozhenia(redove: Red[], kolko = 3) {
  const { doBezplatna } = smetka(redove);
  if (doBezplatna <= 0) return [];
  const veche = new Set(redove.filter((r) => r.tip === "produkt").map((r) => r.id));
  return PRODUKTI.filter((p) => !veche.has(p.id) && !p.samoKaravana && p.snimka)
    .map((p) => {
      const kol = p.ed === "kg" ? Math.max(p.min ?? 200, Math.ceil(((doBezplatna * 1000) / p.cena) / (p.stapka ?? 100)) * (p.stapka ?? 100)) : 1;
      const kolOk = p.ed === "kg" ? Math.min(kol, 1500) : kol;
      const c = cenaProdukt(p, kolOk);
      return { p, kol: kolOk, c, razlika: c >= doBezplatna ? c - doBezplatna : (doBezplatna - c) * 3 };
    })
    .sort((a, b) => a.razlika - b.razlika)
    .slice(0, kolko);
}

export const pocetnaKol = (p: Produkt) => (p.ed === "kg" ? p.min ?? 200 : 1);

export function dobaviProdukt(id: string, kol = pocetnaKol(P[id])) {
  const ima = s.redove.find((r) => r.tip === "produkt" && r.id === id);
  const redove = ima
    ? s.redove.map((r) => (r === ima ? { ...r, kol: r.kol + kol } : r))
    : [...s.redove, { kluch: "p-" + id, tip: "produkt" as const, id, kol }];
  smeni({ redove, posledno: P[id].ime });
}
export function dobaviPaket(id: string, abonament = false) {
  const kluch = `k-${id}${abonament ? "-a" : ""}`;
  const ima = s.redove.find((r) => r.kluch === kluch);
  const redove = ima ? s.redove.map((r) => (r === ima ? { ...r, kol: r.kol + 1 } : r)) : [...s.redove, { kluch, tip: "paket" as const, id, kol: 1, abonament }];
  smeni({ redove, posledno: PK[id].ime });
}
export function dobaviSam(sastav: Sastav[]) {
  const kluch = "sam-" + Date.now();
  smeni({ redove: [...s.redove, { kluch, tip: "sam", kol: 1, sastav, otstapka: nivoSam(sastav.length) }], posledno: "Твоята кутия" });
}
export function dobaviKarta(stoinost: number) {
  const kluch = "karta-" + stoinost;
  const ima = s.redove.find((r) => r.kluch === kluch);
  const redove = ima ? s.redove.map((r) => (r === ima ? { ...r, kol: r.kol + 1 } : r)) : [...s.redove, { kluch, tip: "karta" as const, kol: 1, stoinost }];
  smeni({ redove, posledno: `Подаръчна карта ${stoinost} €` });
}
/** Downsell: махнеш ли голяма кутия, веднъж и тихо предлагаме кутията за проба. */
export function predloziProba() {
  if (s.downsell !== "skrit" || s.redove.some((r) => r.tip === "paket" && r.id === "proba")) return;
  smeni({ downsell: "pokazan" });
}
export function skriiDownsell() {
  smeni({ downsell: "veche" });
}
function golyamaKutiya(r: Red) {
  return r.tip === "paket" && !PK[r.id].proba && cenaRed(r) >= 40;
}
export function promeniKol(kluch: string, posoka: 1 | -1) {
  const r = s.redove.find((x) => x.kluch === kluch);
  if (!r) return;
  if (posoka === -1 && r.kol === 1 && golyamaKutiya(r)) predloziProba();
  let kol = r.kol;
  if (r.tip === "produkt" && P[r.id].ed === "kg") {
    const p = P[r.id];
    kol = r.kol + posoka * (p.stapka ?? 100);
    if (kol < (p.min ?? 200)) kol = 0;
  } else kol = r.kol + posoka;
  smeni({ redove: kol <= 0 ? s.redove.filter((x) => x !== r) : s.redove.map((x) => (x === r ? ({ ...x, kol } as Red) : x)) });
}
export function mahni(kluch: string) {
  const r = s.redove.find((x) => x.kluch === kluch);
  if (r && golyamaKutiya(r)) predloziProba();
  smeni({ redove: s.redove.filter((x) => x.kluch !== kluch) });
}
export function izprazni() {
  smeni({ redove: [], hlyab: false });
}
export function setHlyab(v: boolean) {
  smeni({ hlyab: v });
}
export function setAi(v: boolean) {
  smeni({ ai: v });
}

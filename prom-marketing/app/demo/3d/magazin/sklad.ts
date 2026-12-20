"use client";

import { useSyncExternalStore } from "react";
import { K, P, cenaKutiya, cenaRed } from "./danni";

/* Количката на демото: живее само в паметта на страницата. Нищо не се записва и не се изпраща. */

export type Artikul = { klyuch: string; ime: string; opis: string; cena: number };

let artikuli: Artikul[] = [];
const slushateli = new Set<() => void>();
const PRAZNO: Artikul[] = [];

function promeni(nov: Artikul[]) {
  artikuli = nov;
  for (const f of slushateli) f();
}

export function dobaviProdukt(id: string, kol: number) {
  const p = P[id];
  const klyuch = `p:${id}`;
  const star = artikuli.find((a) => a.klyuch === klyuch);
  const obshto = (star ? Number(star.opis.split("|")[0]) : 0) + kol;
  const cena = cenaRed({ id, kol: obshto });
  const opis = `${obshto}|${p.ed}`;
  const a: Artikul = { klyuch, ime: p.ime, opis, cena };
  promeni(star ? artikuli.map((x) => (x.klyuch === klyuch ? a : x)) : [...artikuli, a]);
}

export function dobaviKutiya(id: string) {
  const k = K[id];
  const klyuch = `k:${id}:${artikuli.length}`;
  promeni([...artikuli, { klyuch, ime: k.ime, opis: "1|kutiya", cena: cenaKutiya(k).nova }]);
}

export function mahni(klyuch: string) {
  promeni(artikuli.filter((a) => a.klyuch !== klyuch));
}

export function izchisti() {
  promeni([]);
}

export function useKolichka() {
  return useSyncExternalStore(
    (f) => {
      slushateli.add(f);
      return () => slushateli.delete(f);
    },
    () => artikuli,
    () => PRAZNO,
  );
}

export function opisTekst(a: Artikul) {
  const [kol, ed] = a.opis.split("|");
  const n = Number(kol);
  if (ed === "kutiya") return "1 кутия";
  if (ed === "br") return `${n} бр.`;
  return n >= 1000 ? `${(n / 1000).toLocaleString("bg-BG")} кг` : `${n} г`;
}

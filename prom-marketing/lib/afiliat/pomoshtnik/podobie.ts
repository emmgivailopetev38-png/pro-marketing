/* Втори поглед към въпроса, независим от признаците: колко от думите му са думите на темата.

   Признакът е фраза и съвпада или не. Тук се сравнява целият въпрос с целия речник на темата
   (tf-idf): рядката дума тежи, думата от всяка втора тема не казва нищо. Двете рядко грешат по
   един и същ начин, затова разминаването им значи „попитай“, а не „отговори уверено“. */

import type { Podgotveno } from "@/lib/chatbot/gotovi/razpoznai";
import { dumi } from "@/lib/chatbot/gotovi/skelet";
import type { Tema } from "./tipove";

/** По началото на думата „продажба“ и „продажбите“ са едно. */
const KOREN = 5;
/** Думата от етикета казва за темата повече от дума в един признак. */
const TEZHEST_ETIKET = 3;
/** Темите с много признаци имат повече думи; колко им се отнема за това. */
const DALZHINA = 0.4;

const koren = (d: string): string => d.slice(0, KOREN);

export interface Podobie {
  /** Темите, най-близката отпред. Само тези с обща дума. */
  red: { kluch: string; tochki: number }[];
  /** Колко е близка темата спрямо най-близката (0 до 1) и коя поред е. */
  na: (kluch: string) => { chast: number; myasto: number };
}

export function napraviPodobie(temi: Tema[], podgotveni: Podgotveno[]) {
  const rechnici = temi.map((x, i) => {
    const broi = new Map<string, number>();
    const dobavi = (d: string, n: number) => broi.set(koren(d), (broi.get(koren(d)) ?? 0) + n);
    for (const p of podgotveni[i].priznaci) for (const d of new Set(p.koreni.map((k) => k.s))) dobavi(d, 1);
    for (const d of new Set(dumi(x.etiket))) dobavi(d, TEZHEST_ETIKET);
    return { kluch: x.kluch, tezhest: x.tezhest, broi };
  });
  const vKolko = new Map<string, number>();
  for (const r of rechnici) for (const d of r.broi.keys()) vKolko.set(d, (vKolko.get(d) ?? 0) + 1);
  const ryadkost = (d: string): number => Math.log(temi.length / (vKolko.get(d) ?? temi.length));

  const vektori = rechnici
    .filter((r) => r.tezhest > 0)
    .map((r) => {
      const v = new Map([...r.broi].map(([d, n]) => [d, (1 + Math.log(n)) * ryadkost(d)] as const));
      const dalzhina = Math.sqrt([...v.values()].reduce((n, x) => n + x * x, 0));
      return { kluch: r.kluch, v, delitel: dalzhina ** DALZHINA };
    });

  return (tokeni: string[]): Podobie => {
    const tarseni = [...new Set(tokeni.map(koren))].filter((d) => vKolko.has(d));
    const red = vektori
      .map((x) => ({ kluch: x.kluch, tochki: tarseni.reduce((n, d) => n + (x.v.get(d) ?? 0) * ryadkost(d), 0) / x.delitel }))
      .filter((x) => x.tochki > 0)
      .sort((a, b) => b.tochki - a.tochki);
    return {
      red,
      na: (kluch) => {
        const myasto = red.findIndex((x) => x.kluch === kluch);
        return myasto < 0 ? { chast: 0, myasto: red.length } : { chast: red[myasto].tochki / red[0].tochki, myasto };
      },
    };
  };
}

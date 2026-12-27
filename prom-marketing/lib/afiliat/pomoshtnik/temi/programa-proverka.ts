/* Общото за programa.test.ts и pari.test.ts: примерните хора и правилата за всеки отговор. Само за тестове. */

import { expect } from "vitest";
import { GOST, NACHALO, pomoshtnik, type Chisla, type Kontekst, type Tema } from "../index";
import type { Otgovor } from "../tipove";

const CHISLA: Chisla = { klienti: 3, vPregovori: 1, zatvoreni: 1, procent: 10, nachisleno: 250, izplateno: 0, zaIzplashtane: 250, posledni: [], linkove: 2, klikove: 7 };
export const VLYAZAL: Kontekst = {
  vlyazal: true, ime: "Мария", imeCyalo: "Мария Примерова", grad: "Русе",
  linkPrezentacia: "https://promarketing.pw/r/primer1", linkNachalo: "https://promarketing.pw/r/primer2", chisla: CHISLA,
};
export const sChisla = (c: Partial<Chisla>): Kontekst => ({ ...VLYAZAL, chisla: { ...CHISLA, ...c } });
export const BEZ_CHISLA: Kontekst = { ...VLYAZAL, chisla: null };
export const NOV = sChisla({ klienti: 0, vPregovori: 0, zatvoreni: 0, nachisleno: 0, zaIzplashtane: 0, klikove: 0 });
export const HORA: [string, Kontekst][] = [["гост", GOST], ["влязъл без числа", BEZ_CHISLA], ["нов", NOV], ["с числа", VLYAZAL], ["с 5 сделки", sChisla({ zatvoreni: 5, procent: 12, nachisleno: 1300, izplateno: 1300, zaIzplashtane: 0 })]];

export const temaNa = (tekst: string, k: Kontekst = GOST): string => pomoshtnik.otgovori({ tekst }, NACHALO, k).tema;

/** Каквото човек чете, без готовите текстове за пращане. */
export const chete = (otg: Otgovor): string =>
  otg.blokove
    .flatMap((b) => (b.vid === "tekst" ? [b.tekst] : b.vid === "spisak" ? b.redove : b.vid === "chisla" ? b.redove.map((r) => `${r.etiket}: ${r.stoinost}`) : []))
    .join("\n");

const ZABRANENO = /[—–]|Petev\.ai|гарант|да се чуем ли|undefined|null|NaN|комисиона(?!л)|ще изкараш|ще спечелиш|Telegram|Profitshare|админ/i;

export function proveriOtgovor(x: Tema, otg: Otgovor): void {
  const tekst = chete(otg);
  expect(otg.blokove.some((b) => b.vid === "tekst" && b.tekst.length > 0), x.kluch).toBe(true);
  expect(tekst.split(/\s+/).length, `${x.kluch}: ${tekst}`).toBeLessThanOrEqual(100);
  expect(tekst, x.kluch).not.toMatch(ZABRANENO);
  expect(otg.butoni.length, x.kluch).toBeGreaterThanOrEqual(2);
  expect(otg.butoni.length, x.kluch).toBeLessThanOrEqual(6);
  expect(otg.butoni.filter((b) => b.glaven).length, x.kluch).toBeLessThanOrEqual(1);
  for (const b of otg.butoni) {
    expect(b.tekst.length, b.tekst).toBeLessThanOrEqual(30);
    expect(!!b.kam !== !!b.deistvie, b.tekst).toBe(true);
    expect(b.kam, `${x.kluch} води към себе си`).not.toBe(x.kluch);
  }
}

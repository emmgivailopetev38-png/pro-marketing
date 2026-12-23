import type { DemoKontakt } from "@/app/demo/demo-kontakt";
import type { Targovec } from "./tipove";

/* Търговците на екипа. За партньорско демо контактът идва от страницата: otKontakt(kontakt). */

export const TEODOR: Targovec = {
  ime: "Теодор",
  celoIme: "Теодор Стоев",
  telefon: "0878 555 890",
  tel: "+359878555890",
  viber: "viber://chat?number=%2B359878555890",
};

export const IVAYLO: Targovec = {
  ime: "Ивайло",
  celoIme: "Ивайло Петев",
  telefon: "0877 399 963",
  tel: "+359877399963",
  viber: "viber://chat?number=%2B359877399963",
};

export const otKontakt = (k: DemoKontakt): Targovec => ({ ime: k.ime, celoIme: k.ime, telefon: k.telefon, tel: k.tel, viber: k.viber });

/** „viber://forward“ с готов текст и линка накрая. */
export const viberPreprati = (tekst: string, url: string) => `viber://forward?text=${encodeURIComponent(`${tekst} ${url}`)}`;

import type { Targovec } from "./tipove";

/* Търговците на екипа. Внася се САМО от екипно демо: import { TEODOR } from "@/components/demo-kit/targovci".
   За партньорско демо контактът идва от страницата: otKontakt(kontakt) от ./kontakt. За друг търговец подай свой обект Targovec. */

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

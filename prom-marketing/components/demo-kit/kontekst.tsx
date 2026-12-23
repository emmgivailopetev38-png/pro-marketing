"use client";

import { createContext, useContext } from "react";
import { NADPISI, type Nadpisi } from "./nadpisi";

/* Тухлите взимат оттук обръщението („ти“ или „Вие“) и пътя до друг екран. Извън DemoStranica: „Вие“ и нищо за отваряне. */

export type Kit = {
  n: Nadpisi;
  /** Отваря екран от ekrani[] по id, например след „Одобри“ → „Поръчките“. */
  otvori: (ekran: string) => void;
};

export const KitKontekst = createContext<Kit>({ n: NADPISI.vie, otvori: () => {} });
export const useKit = () => useContext(KitKontekst);

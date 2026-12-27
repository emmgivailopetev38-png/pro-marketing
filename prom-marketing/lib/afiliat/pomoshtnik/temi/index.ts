/* Цялата база на помощника. При пълно равенство печели по-горната тема. */

import type { Tema } from "../tipove";
import { BRANSHOVE } from "./branshove";
import { KLIENTI } from "./klienti";
import { LINKOVE } from "./linkove";
import { OBSHTI } from "./obshti";
import { OBUCHENIE_TEMI } from "./obuchenie-bez-firma";
import { OBUCHENIE_GRANITSI } from "./obuchenie-granitsi";
import { PARI } from "./pari";
import { PRODUKT } from "./produkt";
import { PROGRAMA } from "./programa";
import { RAZGOVOR } from "./razgovor";
import { SAOBSHTENIA_TEMI } from "./saobshtenia";
import { TARSENE } from "./tarsene";
import { USLUGI_TEMI } from "./uslugi";

export const TEMI: Tema[] = [
  ...PROGRAMA,
  ...PARI,
  ...LINKOVE,
  ...KLIENTI,
  ...OBUCHENIE_TEMI,
  ...OBUCHENIE_GRANITSI,
  ...SAOBSHTENIA_TEMI,
  ...TARSENE,
  ...RAZGOVOR,
  ...USLUGI_TEMI,
  ...BRANSHOVE,
  ...PRODUKT,
  ...OBSHTI,
];

/* ---------------------------------------------------------------------------
   Закон 3: „спрете“ спира всичко. Първата проверка на обвивката.
   `yadroZa` и `zakon` са заготовка, пишат се от П15а. Файлът се пипа само с проверка.
--------------------------------------------------------------------------- */

import type { Dvigatel, Razbor } from "../dvigatel";
import type { Rezultat, Sastoyanie, Vhod } from "../tipove";
import { zaYadroto } from "./sastoyanie";

/** Защо обвивката отстъпва на ядрото; null = слоевете може да отговарят. */
export type Zakon = null | "kontakt" | "predKontakt" | "spri" | "bezForma" | "namek" | "tezhest3" | "otkaz-v-reda" | "tiho";

/** Заготовка, пише се от П15а. */
export function zakon(_r: Razbor): Zakon {
  return null;
}

/** „Стига вече“, „да спрете“, „не ви искам“. Заготовка, пише се от П15а. */
export function namekZaOtkaz(_tekst: string): boolean {
  return false;
}

/**
 * Резултатът на ядрото, по който се води отказът. П15а добавя изключението за поправка с отказ
 * в остатъка („не това питах, спрете“).
 */
export function yadroZa(yadro: Dvigatel, vhod: Vhod, s: Sastoyanie): Rezultat {
  return yadro.otgovori(vhod, zaYadroto(s));
}

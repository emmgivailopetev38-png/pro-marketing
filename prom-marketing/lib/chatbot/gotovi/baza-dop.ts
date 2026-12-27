/* ---------------------------------------------------------------------------
   Новите намерения живеят в отделни файлове (baza-praktichni.ts, baza-vazrazheniya.ts,
   baza-branshove2.ts) и влизат в базата на точно място: при равни точки печели
   намерението, което е по-нагоре, затова редът има значение.
--------------------------------------------------------------------------- */

import type { Namerenie } from "./tipove";

export interface Dopalnenie {
  vaprosi?: Namerenie[];
  temi?: Namerenie[];
  branshove?: Namerenie[];
  lyubeznosti?: Namerenie[];
}

/** Проверочните изречения, които всеки файл с нови намерения изнася като PROVERKA_<ИМЕ>. */
export interface ProverkaDop {
  /** [изречение, ключ] */
  po: [string, string][];
  proverka: [string, string | string[]][];
  /** [изречение, ключът, който НЕ бива да излезе] */
  neE: [string, string][];
  izvan: string[];
}

/** Новите влизат точно ПРЕД тези намерения: в края на въпросите, на браншовете и на общите теми. */
export const KOTVI_DOP = { vaprosi: "kibersigurnost", branshove: "novak", temi: "rabota" } as const;

/** Любезностите отиват най-отзад. Липсва ли котвата (малка база в тест), групата също отива отзад. */
export function sasDopalneniya(namereniya: Namerenie[], ...dop: Dopalnenie[]): Namerenie[] {
  const izhod = [...namereniya];
  for (const grupa of ["vaprosi", "branshove", "temi"] as const) {
    const novi = dop.flatMap((d) => d[grupa] ?? []);
    const kade = izhod.findIndex((n) => n.kluch === KOTVI_DOP[grupa]);
    izhod.splice(kade < 0 ? izhod.length : kade, 0, ...novi);
  }
  return [...izhod, ...dop.flatMap((d) => d.lyubeznosti ?? [])];
}

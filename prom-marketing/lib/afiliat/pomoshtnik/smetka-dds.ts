/* „4 680 € с ДДС са 3 900 € без ДДС“: казва се отпред, преди комисионната. */

import { evro } from "@/lib/site/targovci";
import type { Grupa } from "./smetni";

/** Без точка накрая, за да може изречението да продължи. */
export const sDdsNachalo = (grupi: Grupa[]): string =>
  grupi.flatMap((g) => (g.sDds === undefined || g.suma === null ? [] : [`${evro(g.sDds)} с ДДС са ${evro(g.suma)} без ДДС`])).join(", ");

export const sDdsRed = (grupi: Grupa[]): string | null => {
  const x = sDdsNachalo(grupi);
  return x ? `${x}. Процентът е от сумата без ДДС.` : null;
};

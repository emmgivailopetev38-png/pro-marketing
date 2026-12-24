/** Регистърът на образците (24.12.2026). */
import type { DogovorVid, KlientVid, Obrazec } from "../tipove";
import { AI_INSTALACIA } from "./ai-instalacia";
import { AKADEMIA_FL } from "./akademia-fl";
import { MESECHNI } from "./mesechni";
import { OBUCHENIE_FIRMA } from "./obuchenie-firma";
import { SISTEMA } from "./sistema";

export const OBRAZCI: Record<DogovorVid, Obrazec> = {
  ai_instalacia: AI_INSTALACIA,
  sistema: SISTEMA,
  mesechni: MESECHNI,
  akademia_fl: AKADEMIA_FL,
  obuchenie_firma: OBUCHENIE_FIRMA,
};

export const obrazec = (vid: DogovorVid): Obrazec => OBRAZCI[vid];

/** Образците, които този клиент може да подпише. Физическо лице без ЕИК получава само akademia_fl. */
export const obrazciZa = (klient: KlientVid): Obrazec[] => Object.values(OBRAZCI).filter((o) => o.klienti.includes(klient));

/** Заготовката не се одобрява и не се изпраща: авторът сменя версията, когато текстът е готов. */
export const eZagotovka = (o: Obrazec): boolean => o.versia.includes("zagotovka");

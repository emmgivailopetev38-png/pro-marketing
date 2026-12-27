/* Входът към помощника: прозорецът внася само оттук. Влиза в браузъра, без сървърен код. */

import { napraviPomoshtnik } from "./dvigatel";
import { TEMI } from "./temi";

export const pomoshtnik = napraviPomoshtnik(TEMI);

export type { Pomoshtnik } from "./dvigatel";
export {
  BEZ_LINK,
  GOST,
  GOST_PROFIL,
  GRUPI,
  KLUCH_DANNI,
  KLUCH_DOPALNENIE,
  KLUCH_NERAZBRAN,
  KLUCH_NESIGUREN,
  KLUCH_POZDRAV,
  NACHALO,
  NAI_DALAG_VAPROS,
} from "./tipove";
export type {
  Blok,
  Buton,
  Chisla,
  Deistvie,
  Dopalnenie,
  Grupa,
  KlientKratko,
  Kontekst,
  NovOtgovor,
  Otgovor,
  PratiRezultat,
  Predlozhenie,
  Rezultat,
  Sastoyanie,
  Tema,
  Vhod,
  ZaDnevnika,
  Zaredeno,
} from "./tipove";

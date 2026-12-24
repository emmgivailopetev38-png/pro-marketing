/* Чатът на сайта с готови отговори: един двигател за браузъра и за сървъра. */
import { BAZA } from "./baza";
import { napraviDvigatel } from "./dvigatel";

export const chat = napraviDvigatel(BAZA);

export { edinVid, izvadiKontakt, NAI_DALAG_ZA_KONTAKT } from "./dvigatel";

export { NACHALO, KLUCH_NERAZBRAN, KLUCH_KONTAKT } from "./tipove";
export type { Buton, Deistvie, Rezultat, Sastoyanie, Vhod } from "./tipove";

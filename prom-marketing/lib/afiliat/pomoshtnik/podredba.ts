/* Коя от познатите теми отговаря, когато въпросът носи няколко. */

import { SIGURNO, type Kandidat } from "@/lib/chatbot/gotovi/razpoznai";
import { skelet } from "@/lib/chatbot/gotovi/skelet";
import type { Tema } from "./tipove";

export const KLUCH_ZAPISVANE = "zapishi-klient";

/** С толкова точки повече въпросът печели пред действието: „ще ми идва ли нещо, когато клиент смени статуса“ пита за известията. */
const PREVES = 2;
/** „Имам познат с хотел, става ли“: пита дали фирмата е подходяща, а не как да я запише. */
const PODHODYASHT = /(?:^| )(?:stava li|podhodya6t[aoi]? li(?: e| sa)?|podhojda li|vaji li|6te stane li|ima li smisal)(?: za (?:vas|tyah|nego|neya))?$/;
const SAM_ZAPISVA = /(?:^| )(?:zapi[6s]|vpi[6s]|v[auy]ve[jd])/;

/** Клиентът вече е навит: тук се записва, каквато и фирма да има. */
const GOTOV_E = /(?:^| )(?:kaza da|navit\w*|saglas\w*|zvan\w*|govorih s (?:nego|neya|tyah)|iska (?:da )?(?:mu |i |go |ya |gi )*(?:zvan\w*|(?:po)?t[auy]rs\w*|sre6ta|konsultaci\w*))(?: |$)/;

/** Тежестта решава сред сигурните, освен когато друга тема е съвпаднала много по-пълно. */
export function podredi(red: Kandidat[], tekst: string, temaNa: (k: Kandidat) => Tema): Kandidat[] {
  if (red.length < 2 || red[0].tochki < SIGURNO) return red;
  const napred = (k: Kandidat | undefined): Kandidat[] => (k ? [k, ...red.filter((x) => x !== k)] : red);
  const parva = temaNa(red[0]);
  if (parva.kluch === KLUCH_ZAPISVANE) {
    const s = skelet(tekst);
    const bransh = PODHODYASHT.test(s) && !SAM_ZAPISVA.test(s) ? red.find((x) => x.tochki >= SIGURNO && temaNa(x).kluch.startsWith("bransh-")) : undefined;
    if (bransh) return napred(bransh);
    // „имам познат с хотел“: първо какво да му каже, записването остава като бутон
    const poznatBransh = !SAM_ZAPISVA.test(s) && !GOTOV_E.test(s) ? red.find((x) => x.tochki >= SIGURNO && temaNa(x).kluch.startsWith("bransh-") && temaNa(x).kluch !== "bransh-drug") : undefined;
    if (poznatBransh) return napred(poznatBransh);
  }
  // „какво е това чатбот“ пита за чатбота, а не за програмата
  if (parva.kluch === "kak-raboti") {
    const produkt = red.find((x) => x.tochki >= SIGURNO && temaNa(x).kluch.startsWith("pr-"));
    if (produkt && / kakvo (?:e|sa) (?:tova|toya|tazi|tezi)? ?/.test(` ${skelet(tekst)}`)) return napred(produkt);
  }
  if (parva.tezhest !== 3) return red;
  const vapros = red.filter((x) => temaNa(x).tezhest === 2).sort((a, b) => b.tochki - a.tochki)[0];
  return vapros && vapros.tochki >= red[0].tochki + PREVES ? napred(vapros) : red;
}

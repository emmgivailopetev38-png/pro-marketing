/* „А Петър?“: човекът пита за свой клиент по име. Имената идват от профила му и остават в отговора;
   в състоянието на разговора и в дневника не влизат. */

import { razlika, skelet } from "@/lib/chatbot/gotovi/skelet";
import { kam, o, tochki } from "./blokove";
import type { KlientKratko, Kontekst, Otgovor, Sastoyanie, Tema } from "./tipove";

export const KLUCH_MOITE = "moite-klienti";

/** „Салон Пример“: първата дума е вид фирма, а не име. Сама тя значи бранш. */
const VID_FIRMA = new Set(
  skelet("салон хотел автосервиз сервиз ресторант магазин фирма студио бар кафе клиника кабинет къща вила агенция кантора аптека пекарна строителна счетоводна фитнес школа център клиент собственик ателие").split(" "),
);
const PREDI_IMETO = /^(?:(?:kakvo stava s(?:as)?|kak e|kade e|dokade e|dokade stigna|kakvo stana s(?:as)?|za|s|sas|pri|klienta|klientat|ot) )+/;
const NAI_MNOGO_DUMI = 4;
const NAI_KASO_IME = 3;

const ednakvi = (a: string, b: string): boolean => a === b || (a.length >= 5 && b.length >= 5 && razlika(a, b, 0.5) <= 0.5);

function nameri(c: string, posledni: KlientKratko[], zaKlienti: boolean): KlientKratko[] {
  const tarseno = c.replace(PREDI_IMETO, "").trim();
  if (tarseno.length < NAI_KASO_IME || tarseno.split(" ").length > NAI_MNOGO_DUMI) return [];
  const cyalo = posledni.filter((x) => ednakvi(skelet(x.ime), tarseno));
  if (cyalo.length > 0) return cyalo;
  if (VID_FIRMA.has(tarseno) && !zaKlienti) return [];
  return posledni.filter((x) => {
    const parva = skelet(x.ime).split(" ")[0];
    return parva.length >= NAI_KASO_IME && ednakvi(parva, tarseno);
  });
}

/** `c` е въпросът в скелет, без „а“ и „ами“ отпред. */
export function klientPoIme(c: string, k: Kontekst, s: Sastoyanie, zaKlienti: boolean, moite: Tema | undefined): Otgovor | null {
  const chisla = k.chisla;
  if (!k.vlyazal || !chisla || !moite) return null;
  const nameren = nameri(c, chisla.posledni, zaKlienti);
  if (nameren.length === 0) return null;
  if (nameren.length > 1)
    return o(["Имаш повече от един такъв клиент. Напиши цялото име:", tochki(nameren.map((x) => x.ime))], [kam("Моите клиенти", KLUCH_MOITE)]);
  const klient = nameren[0];
  // редът и бутоните по статуса са тези от „Моите клиенти“, само за този човек
  const otg = moite.otgovor({ ...k, chisla: { ...chisla, posledni: [klient] } }, s, "");
  const red = otg.blokove.find((b) => b.vid === "spisak");
  if (!red || red.vid !== "spisak") return null;
  return o([...red.redove, klient.vid === "sreshta" && "Денят и часът са в „Моите клиенти“."], otg.butoni);
}

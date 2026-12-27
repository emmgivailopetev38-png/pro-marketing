/* Кои теми приличат на написаното: за предложенията, докато човек пише, и за „не разбрах“. */

import { klasirai, type Podgotveno } from "@/lib/chatbot/gotovi/razpoznai";
import { dumi, skelet } from "@/lib/chatbot/gotovi/skelet";
import type { Podobie } from "./podobie";
import { izpravi } from "./razgovorno";
import type { Predlozhenie, Tema } from "./tipove";

/** От толкова знака нагоре предлагаме. */
const OT_ZNAKA = 3;
/** Над толкова знака човекът разказва и не търси тема: не предлагаме. */
const DO_ZNAKA = 120;
/** Колко от края се гледа: там е въпросът, а разпознаването на дълъг текст при всяко натискане бави. */
const ZA_TARSENE = 80;
/** Под толкова общото е от случайна дума: по-добре трите най-търсени теми. */
const NAI_MALKO_BLIZO = 8;
/** Думите в етикетите, по които темите не се различават. */
const OBSHTI_DUMI = new Set(dumi("как какво какъв каква какви кога къде кой кои колко дали мога може да ли на за от се си ми ме ти съм има имам искам след през при или което това моят моя мой моите дай"));

interface Opisana {
  tema: Tema;
  etiket: string;
  priznaci: string[];
  dumiEtiket: string[];
}

export const predlozhenie = (t: Tema): Predlozhenie => ({ kluch: t.kluch, etiket: t.etiket });

export function napraviPredlagach(temi: Tema[], podgotveni: Podgotveno[], poKluch: Map<string, Tema>, podobie: (tokeni: string[]) => Podobie) {
  const opisani: Opisana[] = temi
    .filter((t) => t.grupa !== null)
    .map((t) => ({
      tema: t,
      etiket: skelet(t.etiket),
      priznaci: t.priznaci.map((p) => skelet(p.replace(/^[~=]/, "").replace(/[*!]/g, ""))),
      dumiEtiket: dumi(t.etiket).filter((d) => !OBSHTI_DUMI.has(d)),
    }));

  /** Темите, чийто речник е най-близо до написаното. */
  const poPodobie = (tekst: string, n: number): Tema[] =>
    podobie(dumi(izpravi(tekst))).red.filter((x) => x.tochki > NAI_MALKO_BLIZO).map((x) => poKluch.get(x.kluch)!).filter((t) => t.grupa !== null).slice(0, n);

  /** Темите, в чийто етикет има дума от написаното (или нейно начало); най-много общи думи отпред. */
  function poDumi(tekst: string, vsichki: boolean): Tema[] {
    const tarseni = dumi(tekst).filter((d) => d.length >= OT_ZNAKA && !OBSHTI_DUMI.has(d));
    if (tarseni.length === 0) return [];
    return opisani
      .map((x) => ({
        tema: x.tema,
        broi: tarseni.filter((d) => x.dumiEtiket.some((e) => e.startsWith(d) || (e.length >= 4 && d.startsWith(e.slice(0, Math.max(4, e.length - 2)))))).length,
      }))
      .filter((x) => (vsichki ? x.broi === tarseni.length : x.broi > 0))
      .sort((a, b) => b.broi - a.broi)
      .map((x) => x.tema);
  }

  function saberi(n: number, ...redove: Tema[][]): Predlozhenie[] {
    const izbrani: Tema[] = [];
    for (const t of redove.flat()) {
      if (izbrani.length >= n) break;
      if (t.grupa !== null && !izbrani.includes(t)) izbrani.push(t);
    }
    return izbrani.map(predlozhenie);
  }

  return {
    /** Докато човек пише. */
    predlozhi(napisano: string, n = 4): Predlozhenie[] {
      if (napisano.length > DO_ZNAKA) return [];
      const tekst = napisano.length > ZA_TARSENE ? napisano.slice(-ZA_TARSENE).replace(/^\S*\s+/, "") : napisano;
      const s = skelet(tekst);
      if (tekst.trim().length < OT_ZNAKA || !s) return [];
      const kandidati = klasirai(izpravi(tekst), podgotveni).flatMap((k) => poKluch.get(k.p.n.kluch) ?? []);
      const zapochvat = [
        ...opisani.filter((x) => x.etiket.startsWith(s)),
        ...opisani.filter((x) => x.priznaci.some((p) => p.startsWith(s))),
      ].map((x) => x.tema);
      return saberi(n, kandidati, zapochvat, poDumi(tekst, true));
    },
    /** За „не разбрах“: първо по речника на темите, после по дума от етикета. */
    blizki: (tekst: string, n: number): Predlozhenie[] => saberi(n, poPodobie(tekst, n), poDumi(tekst, false)),
  };
}

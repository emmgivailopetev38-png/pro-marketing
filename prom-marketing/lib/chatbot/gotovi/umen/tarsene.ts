/* ---------------------------------------------------------------------------
   Търсене в страниците на сайта, само с думите от индекса (stranici.ts).

   Пуска се, когато нито едно намерение не съвпадне. Затова е строго: страница излиза само
   при поне една дума или фраза без съмнение. Дребна грешка в единствената дума не стига,
   иначе „ерес“ би довело страница, която няма нищо общо.
--------------------------------------------------------------------------- */

import { razcheti, razdeli, sila } from "../razpoznai";
import type { StranicaZapis } from "./stranici";

/** Под толкова точки страницата не се предлага. */
const PRAG_STRANICA = 1;
const NAI_MNOGO_STRANICI = 3;
/** Всяко следващо съвпадение на същата страница добавя толкова, но общо до ТАВАН. */
const DOBAVKA = 0.25;
const TAVAN = 0.5;
/** Над толкова знака човек разказва, а не търси. Двигателят реже на същото място. */
const NAI_DALAG_TEKST = 600;

export interface NamerenaStranica {
  adres: string;
  etiket: string;
  tochki: number;
}

/** До 3 страници с поне 1 точка, най-близката първа. При равни точки важи редът в индекса. */
export function napraviTarsachka(stranici: StranicaZapis[]): (tekst: string) => NamerenaStranica[] {
  // скелетът на думите се смята при първото търсене: повечето разговори стигат без него
  let gotovi: { z: StranicaZapis; priznaci: ReturnType<typeof razcheti>[] }[] | null = null;

  return (tekst) => {
    const izr = razdeli(tekst.slice(0, NAI_DALAG_TEKST));
    if (izr.tokeni.length === 0) return [];
    gotovi ??= stranici.map((z) => ({ z, priznaci: z.dumi.map(razcheti).filter((p) => p.koreni.length > 0) }));

    const namereni: NamerenaStranica[] = [];
    for (const { z, priznaci } of gotovi) {
      let nai = 0;
      let broi = 0;
      for (const pr of priznaci) {
        const tochki = sila(pr, izr, false);
        if (tochki === 0) continue;
        broi++;
        if (!pr.slab && tochki > nai) nai = tochki;
      }
      if (nai < PRAG_STRANICA) continue;
      namereni.push({ adres: z.adres, etiket: z.etiket, tochki: nai + Math.min(TAVAN, DOBAVKA * (broi - 1)) });
    }
    return namereni.sort((a, b) => b.tochki - a.tochki).slice(0, NAI_MNOGO_STRANICI);
  };
}

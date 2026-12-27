/* Бутон със слоен ключ: клетка, болка, стъпка на водача или „Друго имах предвид“.
   Ключовете на ядрото не минават оттук. */

import { branshOtZa } from "@/lib/site/priziv";
import type { Dvigatel } from "../dvigatel";
import type { Buton, Rezultat, Sastoyanie } from "../tipove";
import { TELEFON } from "./butoni-kletki";
import { imaVodach, stavaKam } from "./chisti";
import { K_DRUGO, K_KOE_E_ZA_MEN, K_UTOCHNI, otAspektKluch, otBolkaKluch, otVodachKluch, vodachKluch } from "./kluchove";
import { butoniZaKletka } from "./kontekst";
import { sledvashto, zaYadroto } from "./sastoyanie";
import type { Znaniya } from "./tipove";
import { vodachStapka } from "./vodach";

/** Паметта за предишния избор, която нов отговор изчиства. */
export const BEZ_IZBORA = { vodach: undefined, drugi: undefined, pak: undefined, otp: undefined } as const;

/** Отговорът на слоения ключ или null, ако няма такъв (тогава отговаря ядрото). `z` е минал през chistiZnaniya. */
export function otSloenKluch(kam: string, s: Sastoyanie, yadro: Dvigatel, z: Znaniya): Rezultat | null {
  const izhod = (kluch: string, tekst: string, butoni: Buton[], promeni: Partial<Sastoyanie>): Rezultat => ({
    namerenie: kluch,
    tekst,
    butoni,
    sastoyanie: sledvashto(s, { ...BEZ_IZBORA, posledno: kluch, nerazbrani: 0, ...promeni }),
    tochki: 0,
  });

  const izbor = kam === K_KOE_E_ZA_MEN ? {} : otVodachKluch(kam);
  if (izbor) {
    if (!imaVodach(yadro, z)) return null;
    const st = vodachStapka(izbor, z, yadro);
    // непознат бранш връща на първия въпрос: важи чаканата стъпка, а не натиснатият ключ
    const bransh = st.chaka === vodachKluch({}) ? s.bransh : (st.bransh ?? null);
    return izhod(st.chaka ?? kam, st.tekst, st.butoni, { bransh, ...(st.chaka ? { vodach: st.chaka } : {}), ...(st.tema ? { tema: st.tema } : {}) });
  }
  if (!stavaKam(kam, yadro, z)) return null;

  if (kam === K_DRUGO) {
    const { otgovor, butoni } = z.tekstove.drugo;
    // след уточняване и след първото „друго“ предложените вече са отхвърлени
    const predlozheni = s.posledno === K_DRUGO || s.posledno === K_UTOCHNI ? [] : (s.drugi ?? []).filter((k) => yadro.poKluch.has(k));
    if (predlozheni.length === 0) return izhod(kam, otgovor, butoni, {});
    const izbori = predlozheni.map((k): Buton => ({ tekst: yadro.poKluch.get(k)!.n.etiket, kam: k }));
    return izhod(kam, otgovor, [...izbori, TELEFON], { drugi: predlozheni });
  }

  const a = otAspektKluch(kam);
  const kletka = a && z.aspekti[a.tema][a.aspekt];
  if (a && kletka) {
    const n = yadro.poKluch.get(a.tema)?.n;
    // като в ядрото: бранш без демо сваля стария, за да не стигне „салон“ до записването на адвокат
    const bransh = n?.bransh ?? (n?.bezBransh ? null : s.bransh);
    return izhod(kam, kletka.otgovor, butoniZaKletka(a.tema, kletka, yadro, z), { tema: a.tema, aspekt: a.aspekt, bransh });
  }
  const b = otBolkaKluch(kam);
  const bolka = b && z.bolki[b.bransh]?.[b.usluga];
  if (b && bolka) return izhod(kam, bolka.otgovor, butoniZaKletka(b.usluga, bolka, yadro, z), { tema: b.usluga, aspekt: undefined, bransh: branshOtZa(b.bransh) });
  return null;
}

/** Натиснат ключ на ядрото: отговорът е неговият, сменя се само запомненото. */
export function pametSledButon(kam: string, y: Rezultat, s: Sastoyanie, z: Znaniya): Sastoyanie {
  const eTema = Object.prototype.hasOwnProperty.call(z.temi, kam);
  // „Колко струва?“ и после „а за чатбот?“ пита за цената; натисната тема започва наново
  const aspekt = Object.prototype.hasOwnProperty.call(z.aspektOt, kam) ? z.aspektOt[kam] : undefined;
  return sledvashto({ ...s, ...zaYadroto(y.sastoyanie) }, { ...BEZ_IZBORA, ...(eTema ? { tema: kam, aspekt: undefined } : aspekt ? { aspekt } : {}) });
}

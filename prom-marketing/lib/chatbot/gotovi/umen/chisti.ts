/* Маха от знанията всичко, което сочи ключ, липсващ в базата: клетка, бутон, тема, аспект.
   Така обвивката върви и с друга база (тестовете на прозореца), без мъртви бутони. */

import type { DemoBransh } from "@/lib/site/priziv";
import type { Dvigatel } from "../dvigatel";
import type { Buton } from "../tipove";
import type { Kletka } from "./kontekst";
import { K_DRUGO, K_KOE_E_ZA_MEN, otAspektKluch, otBolkaKluch, otVodachKluch } from "./kluchove";
import type { Znaniya } from "./tipove";
import { vodachStapka } from "./vodach";

const ima = (o: object, k: string): boolean => Object.prototype.hasOwnProperty.call(o, k);
const podbor = <T>(o: Record<string, T>, stava: (k: string) => boolean): Record<string, T> => Object.fromEntries(Object.entries(o).filter(([k]) => stava(k)));

export const imaVodach = (yadro: Dvigatel, z: Znaniya): boolean => vodachStapka({}, z, yadro).butoni.length > 0;

/** Има ли какво да отговори този ключ: намерение, клетка, болка, стъпка на водача или „друго“. */
export function stavaKam(kam: string, yadro: Dvigatel, z: Znaniya): boolean {
  if (yadro.poKluch.has(kam)) return true;
  if (kam === K_DRUGO) return z.tekstove.drugo.otgovor !== "";
  if (kam === K_KOE_E_ZA_MEN || otVodachKluch(kam)) return imaVodach(yadro, z);
  const a = otAspektKluch(kam);
  if (a) return ima(z.aspekti, a.tema) && z.aspekti[a.tema][a.aspekt] !== undefined;
  const b = otBolkaKluch(kam);
  return b !== null && ima(z.bolki[b.bransh] ?? {}, b.usluga);
}

export function chistiZnaniya(yadro: Dvigatel, z: Znaniya): Znaniya {
  const poznat = (k: string): boolean => yadro.poKluch.has(k);
  // първо самите клетки, после бутоните: бутон може да сочи към друга клетка
  const osnova: Znaniya = {
    ...z,
    temi: podbor(z.temi, poznat),
    aspektOt: podbor(z.aspektOt, poznat),
    aspekti: podbor(z.aspekti, poznat),
    bolki: Object.fromEntries(Object.entries(z.bolki).filter(([b]) => poznat(b)).map(([b, u]) => [b, podbor(u, poznat)])),
    poChas: podbor(z.poChas, poznat),
  };
  const butoni = (b: Buton[]): Buton[] => b.filter((x) => x.kam === undefined || stavaKam(x.kam, yadro, osnova));
  const kletki = <T extends Partial<Record<string, Kletka>>>(o: T): T =>
    Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v?.butoni ? { ...v, butoni: butoni(v.butoni) } : v])) as T;
  return {
    ...osnova,
    aspekti: Object.fromEntries(Object.entries(osnova.aspekti).map(([k, v]) => [k, kletki(v)])),
    bolki: Object.fromEntries((Object.keys(osnova.bolki) as DemoBransh[]).map((b) => [b, kletki(osnova.bolki[b] ?? {})])),
    tekstove: { ...z.tekstove, drugo: { ...z.tekstove.drugo, butoni: butoni(z.tekstove.drugo.butoni) } },
  };
}

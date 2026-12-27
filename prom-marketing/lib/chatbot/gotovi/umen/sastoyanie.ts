/* ---------------------------------------------------------------------------
   Състоянието на разговора: четене, чистене и следващата стъпка.

   Правилото: полетата на обвивката ЛИПСВАТ, когато са празни. Сравненията и записът
   в браузъра стъпват на това. Границите тук и в sastoyanieSchema (zapis.ts) са едни и същи.
--------------------------------------------------------------------------- */

import { branshOtZa } from "@/lib/site/priziv";
import type { Aspekt, Sastoyanie } from "../tipove";
import { eKluch2, NAI_DALAG_KLUCH, OTP_RE, TEMA_RE, VODACH_RE } from "./kluchove";
import { ASPEKTI_SPISAK } from "./temi";

export const NAI_DRUGI = 3;
export const NAI_TEMA_NA = 6;
export const NAI_PAK = 9;

const niz = (v: unknown): v is string => typeof v === "string" && v.length > 0;
const tsyalo = (v: unknown, ot: number, vkl: number): v is number => typeof v === "number" && Number.isInteger(v) && v >= ot && v <= vkl;
const poShablon = (v: unknown, re: RegExp): v is string => niz(v) && v.length <= NAI_DALAG_KLUCH && re.test(v);

/** Чете състояние от паметта на браузъра или от заявка: поле по поле, каквото не става, отпада. */
export function chistoSastoyanie(v: unknown): Sastoyanie {
  const o = (typeof v === "object" && v !== null && !Array.isArray(v) ? v : {}) as Record<string, unknown>;
  const tema = poShablon(o.tema, TEMA_RE) ? o.tema : undefined;
  const aspekt = (ASPEKTI_SPISAK as readonly unknown[]).includes(o.aspekt) ? (o.aspekt as Aspekt) : undefined;
  const drugi = Array.isArray(o.drugi) ? o.drugi.filter((k): k is string => niz(k) && eKluch2(k)).slice(0, NAI_DRUGI) : [];
  return {
    posledno: niz(o.posledno) && eKluch2(o.posledno) ? o.posledno : null,
    bransh: branshOtZa(niz(o.bransh) ? o.bransh : null),
    nerazbrani: tsyalo(o.nerazbrani, 0, 1000) ? o.nerazbrani : 0,
    ...(tema ? { tema } : {}),
    // възрастта е на темата или на аспекта; без тях няма какво да остарява
    ...((tema || aspekt) && tsyalo(o.temaNa, 1, NAI_TEMA_NA) ? { temaNa: o.temaNa } : {}),
    ...(tema && o.temaOt === "s" ? { temaOt: "s" as const } : {}),
    ...(aspekt ? { aspekt } : {}),
    ...(drugi.length > 0 ? { drugi } : {}),
    ...(tsyalo(o.pak, 1, NAI_PAK) ? { pak: o.pak } : {}),
    ...(poShablon(o.otp, OTP_RE) ? { otp: o.otp } : {}),
    ...(poShablon(o.vodach, VODACH_RE) ? { vodach: o.vodach } : {}),
  };
}

/** Само трите полета, които ядрото познава. */
export function zaYadroto(s: Sastoyanie): Sastoyanie {
  return { posledno: s.posledno, bransh: s.bransh, nerazbrani: s.nerazbrani };
}

/** При отказ и при „тихо“: от паметта на обвивката не остава нищо. */
export function bezSloeve(s: Sastoyanie): Sastoyanie {
  return zaYadroto(s);
}

/**
 * Състоянието след този отговор: `osnova` + `promeni`, без празните полета, с остаряла тема.
 *   • поле, което го НЯМА в `promeni`, се пренася от `osnova` (и drugi, pak, otp, vodach);
 *   • поле, подадено като `undefined`, се маха: `{ drugi: undefined }`, `{ vodach: undefined }`;
 *   • подадена `tema` е прясна (подай я и когато само я ползваш); без нея темата старее с 1
 *     и на седмото съобщение отпада заедно с аспекта си;
 *   • подаден `aspekt` без тема не подмладява старата тема, но самият той остава;
 *   • подадено `temaNa` важи дословно (темата да не остарее на тази стъпка).
 */
export function sledvashto(osnova: Sastoyanie, promeni: Partial<Sastoyanie>): Sastoyanie {
  const s: Sastoyanie = { ...osnova, ...promeni };
  const novaTema = Boolean(promeni.tema);
  const novAspekt = Boolean(promeni.aspekt);
  if (novaTema && !("temaOt" in promeni)) delete s.temaOt;
  if (!("temaNa" in promeni)) {
    if (novaTema || (novAspekt && !s.tema)) delete s.temaNa;
    else if (s.tema || s.aspekt) {
      const na = (osnova.temaNa ?? 0) + 1;
      if (na <= NAI_TEMA_NA) s.temaNa = na;
      else {
        delete s.tema;
        delete s.temaNa;
        if (!novAspekt) delete s.aspekt;
      }
    }
  }
  if (s.pak !== undefined) s.pak = Math.min(s.pak, NAI_PAK);
  // маха празните, твърде дългите и всичко, което сървърът не би приел
  return chistoSastoyanie(s);
}

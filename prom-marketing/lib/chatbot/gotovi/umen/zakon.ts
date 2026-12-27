/* ---------------------------------------------------------------------------
   Закон 3: „спрете“ спира всичко. Първата проверка на обвивката.

   Отказ, контакт в съобщението, predKontakt и действие (тежест 3) заобикалят всеки
   слой: човекът вижда дословно отговора на ядрото. Грешка в тази посока струва един
   по-общ отговор, а грешка в другата продава на човек, който е отказал.
   Файлът се пипа само с проверка.
--------------------------------------------------------------------------- */

import type { Dvigatel, Razbor } from "../dvigatel";
import { NAI_DALAG_TEKST, NAI_DALAG_ZA_KONTAKT } from "../dvigatel";
import { bezKontakti } from "../kontakt";
import { SIGURNO, type Kandidat } from "../razpoznai";
import type { Rezultat, Sastoyanie, Vhod } from "../tipove";
import { blizki } from "./blizki";
import { kaniNi, namekZaOtkaz } from "./namek";
import { ePopravka } from "./popravka";
import { zaYadroto } from "./sastoyanie";

export { namekZaOtkaz } from "./namek";

/** Защо обвивката отстъпва на ядрото; null = слоевете може да отговарят. */
export type Zakon = null | "kontakt" | "predKontakt" | "spri" | "bezForma" | "namek" | "tezhest3" | "otkaz-v-reda" | "tiho";

const otkazva = (k: Kandidat | undefined): boolean => k !== undefined && (k.p.n.spri === true || k.p.n.bezForma === true);

/** Отказът на самото ядро. */
const otkazNaYadroto = (r: Rezultat): "spri" | "bezForma" | null => (r.spri ? "spri" : r.bezForma ? "bezForma" : null);

/** Какво още знае обвивката освен разбора. Без него се гледа само разборът (така се питат частите на `dve`). */
export interface OshteZaZakona {
  /** Написаното докрай: ядрото реже на 600 знака, а „спрете“ често е накрая. */
  surov?: string;
  /** Намеренията на ядрото: при празно класиране най-близкото може да е отказ. */
  podgotveni?: Dvigatel["podgotveni"];
}

/** Толкова знака преди мястото, на което ядрото е отрязало, се четат пак: отказът може да е срязан през средата. */
const ZASTAPVANE = 40;

/** Намек в това, което ядрото е прочело, или в опашката след него. */
function namekvaOtkaz(r: Razbor, surov: string): boolean {
  if (namekZaOtkaz(r.tekst)) return true;
  if (surov.length <= NAI_DALAG_TEKST) return false;
  const opashka = bezKontakti(surov.slice(0, NAI_DALAG_ZA_KONTAKT)).slice(NAI_DALAG_TEKST - ZASTAPVANE);
  return namekZaOtkaz(opashka.replace(/^\S+/, ""));
}

/**
 * Редът има значение: „otkaz-v-reda“ и „namek“ са преди „tezhest3“, за да може водачът да приеме голото
 * „офертите“ (тежест 3) и пак да не мине покрай отказ в същото съобщение.
 *
 * Намекът важи и при сигурен победител: „салон, спрете“ и „цената? стига вече“ са познати като салон и цена,
 * но човекът е казал „спрете“. Изключение е поканата („не искам да чакам, звъннете ми утре“): тежест 3,
 * слоевете пак не я пипат, а удобното време остава за формата.
 */
export function zakon(r: Razbor, { surov = "", podgotveni }: OshteZaZakona = {}): Zakon {
  if (r.kak === "kontakt") return "kontakt";
  if (r.predi) return "predKontakt";
  const otkaz = otkazNaYadroto(r.rezultat);
  if (otkaz) return otkaz;
  const parvi = r.red[0];
  // и плах: познатото наполовина „спрете“ пак е отказ
  if (otkazva(parvi)) return parvi.p.n.spri ? "spri" : "bezForma";
  if (r.red.some((k) => k.tochki >= SIGURNO && otkazva(k))) return "otkaz-v-reda";
  const deystvie = parvi?.p.n.tezhest === 3;
  if (namekvaOtkaz(r, surov) && !(deystvie && kaniNi(r.tekst))) return "namek";
  if (deystvie) return "tezhest3";
  // ядрото не познава нищо, а най-близкото е отказ: сгрешено „изтрите ме“
  if (!parvi && podgotveni && r.tekst) {
    const nai = blizki(r.tekst, podgotveni, 1)[0];
    const n = nai && podgotveni.find((p) => p.n.kluch === nai.kluch)?.n;
    if (n && (n.spri || n.bezForma)) return "namek";
  }
  return null;
}

/** Законът за съобщението, като се гледа и резултатът от `yadroZa`: той може да е отказ, когато целият текст не е. */
export function zakonZa(y: Rezultat, r: Razbor, oshte?: OshteZaZakona): Zakon {
  return otkazNaYadroto(y) && !otkazNaYadroto(r.rezultat) ? otkazNaYadroto(y) : zakon(r, oshte);
}

/** Мести ли законът запомненото от обвивката: при отказ, намек и predKontakt не остава нищо. */
export const eOtkazvasht = (z: Zakon): boolean => z === "spri" || z === "bezForma" || z === "namek" || z === "predKontakt";

/**
 * Контакт, до който има и отказ („не, благодаря, звъннете ми на 0888…“) или намек без покана („не ща, 0888…“):
 * темата се чисти и за формата не се вади нищо друго.
 */
export function otkazDoKontakta(r: Razbor, surov = ""): boolean {
  return r.red.some((k, i) => (i === 0 || k.tochki >= SIGURNO) && otkazva(k)) || (namekvaOtkaz(r, surov) && !kaniNi(r.tekst));
}

/**
 * „Не това питах, спрете“ ядрото не разбира, а без увода е чист отказ: тогава важи остатъкът.
 * Посоката е само към повече отказ. `y` е отговорът на ядрото за цялото съобщение.
 */
export function sOstataka(yadro: Dvigatel, vhod: Vhod, s: Sastoyanie, y: Rezultat): Rezultat {
  if ("kam" in vhod || y.spri) return y;
  const ostatak = ePopravka(vhod.tekst.slice(0, NAI_DALAG_ZA_KONTAKT))?.ostatak;
  if (!ostatak) return y;
  const o = yadro.otgovori({ tekst: ostatak }, zaYadroto(s));
  return o.spri || (o.bezForma && !y.bezForma) ? o : y;
}

/** Резултатът на ядрото, по който се води отказът. */
export function yadroZa(yadro: Dvigatel, vhod: Vhod, s: Sastoyanie): Rezultat {
  return sOstataka(yadro, vhod, s, yadro.otgovori(vhod, zaYadroto(s)));
}

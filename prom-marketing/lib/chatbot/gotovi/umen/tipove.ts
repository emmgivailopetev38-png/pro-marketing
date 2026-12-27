/* ---------------------------------------------------------------------------
   Договорът на обвивката „umen“ около двигателя с готови отговори.

   Тя връща ДВА резултата. `pokazano` е за балона, бутоните и дневника. `yadro` е
   отговорът на стария двигател и САМО по него се решава отказът (eOtkazSledOtkaz,
   oshteVazhi, eOtkaz, oshteOtkaz, zaZapis, izvesti).
--------------------------------------------------------------------------- */

import type { DemoBransh } from "@/lib/site/priziv";
import type { Aspekt, Buton, Rezultat, Sastoyanie, Tezhest, Vhod } from "../tipove";
import type { Kletka } from "./kontekst";
import type { Naucheno } from "./naucheno";
import type { StranicaZapis } from "./stranici";
import type { Tekstove2 } from "./tekstove";
import type { Tema } from "./temi";
import type { VodachDanni } from "./vodach";
import type { Zakachka } from "./zakachki";
import type { Zakon } from "./zakon";

/** Кога е сега в София: 1 = понеделник, минутите са от полунощ. */
export interface Sega {
  den: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  minuti: number;
}

/** Всичко извън текста и състоянието. Обвивката сама не гледа нито часовник, нито мрежа. */
export interface Sreda {
  naucheni?: Naucheno[];
  sega?: Sega;
  /** Човекът вече е поискал да не го търсим: `pokazano` е дословно ядрото, и за бутон. */
  tiho?: boolean;
}

export interface Otgovor2 {
  yadro: Rezultat;
  pokazano: Rezultat;
}

export interface Umen {
  /** Резултатът на ядрото, по който се води отказът. Не зависи от средата. */
  yadroZa(vhod: Vhod, s?: Sastoyanie): Rezultat;
  reshi(vhod: Vhod, s?: Sastoyanie, sreda?: Sreda): Otgovor2;
  /** = reshi(...).pokazano */
  otgovori(vhod: Vhod, s?: Sastoyanie, sreda?: Sreda): Rezultat;
  /** За админа: защо е отговорено така. */
  obyasni(vhod: Vhod, s?: Sastoyanie, sreda?: Sreda): Obyasnenie;
  /** Поздравът за страницата. Във фаза 1 е един и същ навсякъде. */
  pozdravZa(pat: string | null): { otgovor: string; butoni: Buton[]; sastoyanie: Sastoyanie };
  /** Бутоните под отговора с този ключ (и слоен). */
  butoniNa(kluch: string, s: Sastoyanie): Buton[];
  kluchove: string[];
}

export interface Obyasnenie {
  rezultat: Rezultat;
  yadro: Rezultat;
  zakon: Zakon;
  /** Текстът, по който е търсено. */
  tekst: string;
  kandidati: { kluch: string; etiket: string; tezhest: Tezhest; tochki: number; siguren: boolean }[];
  blizki: { kluch: string; tochki: number }[];
  stranici: { adres: string; etiket: string; tochki: number }[];
  naucheno: null | { id: string; pravilo: "cyalo" | "dumi" };
  chasti: string[];
}

/** Данните на обвивката. Клетка, бутон или вход към липсващ ключ се изхвърля мълчаливо от napraviUmen. */
export interface Znaniya {
  temi: Record<string, Tema>;
  aspektOt: Record<string, Aspekt>;
  aspekti: Record<string, Partial<Record<Aspekt, Kletka>>>;
  /** Бранш → услуга → клетка. */
  bolki: Partial<Record<DemoBransh, Record<string, Kletka>>>;
  stranici: StranicaZapis[];
  vodach: VodachDanni;
  tekstove: Tekstove2;
  /** Само ключът „kontakt“. */
  poChas: Record<string, { v: string; izvan: string }>;
  zakachki: Zakachka[];
}

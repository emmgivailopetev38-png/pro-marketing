import type {
  Klient,
  Obobshtenie,
  PromoSast,
  Red,
  Sabitie,
  Slot,
} from "./danni";
import type { Razgovor } from "./useRazgovor";

export type EkranId =
  | "spisak"
  | "obazhdania"
  | "zayavki"
  | "analiz"
  | "promocii";

export const EKRANI: { id: EkranId; ime: string; zaKogo: string }[] = [
  { id: "obazhdania", ime: "Обаждания", zaKogo: "агентът, сутринта" },
  { id: "zayavki", ime: "Заявки", zaKogo: "офисът" },
  { id: "analiz", ime: "Анализ", zaKogo: "ти, в 8:00" },
  { id: "spisak", ime: "Списък за утре", zaKogo: "търговците, вечерта" },
  { id: "promocii", ime: "Промоции", zaKogo: "офисът, когато се сменят" },
];

/** Всичко, което екраните четат и могат да сменят. Състоянието живее в ZayavkiDemo. */
export type Sistema = {
  namaleno: boolean;
  razgovor: Razgovor;

  agent: Record<string, boolean>;
  smeniKlient: (id: string, naAgent: boolean) => void;

  promo: PromoSast;
  setPromo: (p: PromoSast) => void;

  obazhdania: Klient[];
  slotove: Slot[];
  obshto: number;
  denKrai: number;
  ms: number;
  teche: boolean;
  pusnato: boolean;
  pusniSutrinta: () => void;
  pauza: () => void;
  pusniPak: () => void;
  napravoKraya: () => void;
  izbrano: string | null;
  izberi: (id: string) => void;

  redove: Red[];
  potvardeni: string[];
  potvardi: (ids: string[]) => void;
  izpratiTargovec: (klientId: string, r: Red[]) => void;
  targovski: Record<string, Red[]>;

  sabitiaAgent: Sabitie[];
  choveshki: Sabitie[];
  ob: Obobshtenie;

  idi: (e: EkranId) => void;
};

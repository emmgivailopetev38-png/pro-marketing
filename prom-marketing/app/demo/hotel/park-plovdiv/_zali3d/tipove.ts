/* Договорът между 3D залите (_zali3d) и страницата (_sait).
   Капацитетите и площите са от сайта на хотела (parkhotelplovdiv.com, 16.12.2026).
   Размерите в метри са наше допускане (няма план) — в 3D пише „схема, не точен план“. */

export type ZalaKey = "puldin" | "ulpia";
export type PodredbaKey = "kino" | "p" | "klas";

export interface Ekstri {
  /** проектор + екран 2,50 × 3,50 m */
  proektor: boolean;
  /** озвучаване и микрофон на подиума */
  mikrofoni: boolean;
  /** флипчарт / бяла дъска */
  flipchart: boolean;
  /** маса за кафе-пауза до входа */
  kafe: boolean;
}

export interface ZalaInfo {
  key: ZalaKey;
  ime: string;
  plosht: number;
  /** дължина × ширина в метри (допускане, плошта съвпада) */
  razmer: { d: number; sh: number };
  kapacitet: Record<PodredbaKey, number>;
  opisanie: string;
  /** снимки в /public/demo/park-plovdiv/ */
  snimki: Record<PodredbaKey, string>;
  /** кадри от самия 3D модел: стоят, докато залата се зареди, и остават, ако няма WebGL */
  kadri: Record<PodredbaKey, string>;
}

export const PODREDBI: Record<PodredbaKey, { ime: string; kratko: string }> = {
  kino: { ime: "Киносалон", kratko: "редове столове към екрана" },
  p: { ime: "П-образно", kratko: "масите в П, всички се виждат" },
  klas: { ime: "Класна стая", kratko: "маси и столове в редове" },
};

export const ZALI: Record<ZalaKey, ZalaInfo> = {
  puldin: {
    key: "puldin",
    ime: "Пълдин",
    plosht: 140,
    razmer: { d: 14, sh: 10 },
    kapacitet: { kino: 80, p: 30, klas: 35 },
    opisanie: "Най-голямата зала в конферентния център. За семинар, обучение, пресконференция, презентация, бизнес среща и коктейл.",
    snimki: {
      kino: "/demo/park-plovdiv/puldin-kino.jpg",
      p: "/demo/park-plovdiv/puldin-p.jpg",
      klas: "/demo/park-plovdiv/puldin-klas.jpg",
    },
    kadri: {
      kino: "/demo/park-plovdiv/3d-puldin-kino.jpg",
      p: "/demo/park-plovdiv/3d-puldin-p.jpg",
      klas: "/demo/park-plovdiv/3d-puldin-klas.jpg",
    },
  },
  ulpia: {
    key: "ulpia",
    ime: "Улпия",
    plosht: 52,
    razmer: { d: 8, sh: 6.5 },
    kapacitet: { kino: 40, p: 30, klas: 20 },
    opisanie: "Слънчева зала с дневна светлина и отлична акустика. За семинар, обучение, презентация, бизнес среща и брифинг.",
    snimki: {
      kino: "/demo/park-plovdiv/ulpia-kino.jpg",
      p: "/demo/park-plovdiv/ulpia-1.jpg",
      klas: "/demo/park-plovdiv/ulpia-klas.jpg",
    },
    kadri: {
      kino: "/demo/park-plovdiv/3d-ulpia-kino.jpg",
      p: "/demo/park-plovdiv/3d-ulpia-p.jpg",
      klas: "/demo/park-plovdiv/3d-ulpia-klas.jpg",
    },
  },
};

export interface Zali3DProps {
  zala: ZalaKey;
  podredba: PodredbaKey;
  /** колко гости: в 3D се виждат min(gosti, kapacitet) места, излишните не се рисуват */
  gosti: number;
  ekstri: Ekstri;
  /** всяко увеличение пуска наново влизането през вратата */
  vlez: number;
  /** вика се, когато влизането свърши (или веднага при prefers-reduced-motion) */
  onGotovo?: () => void;
  className?: string;
}

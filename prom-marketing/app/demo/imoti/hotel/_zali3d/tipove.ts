/* Договорът между 3D залите (_zali3d) и страницата (_sait).
   Хотелът е примерен: капацитетите и площите са примерни.
   Размерите в метри са наше допускане (няма план) — в 3D пише „схема, не точен план“. */

export type ZalaKey = "evropa" | "balkan";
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
  /** снимки в /public/demo/imoti-hotel/ */
  snimki: Record<PodredbaKey, string>;
}

export const PODREDBI: Record<PodredbaKey, { ime: string; kratko: string }> = {
  kino: { ime: "Киносалон", kratko: "редове столове към екрана" },
  p: { ime: "П-образно", kratko: "масите в П, всички се виждат" },
  klas: { ime: "Класна стая", kratko: "маси и столове в редове" },
};

export const ZALI: Record<ZalaKey, ZalaInfo> = {
  evropa: {
    key: "evropa",
    ime: "Европа",
    plosht: 140,
    razmer: { d: 14, sh: 10 },
    kapacitet: { kino: 80, p: 30, klas: 35 },
    opisanie: "Голямата зала на хотела. За семинар, презентация или коктейл.",
    snimki: {
      kino: "/demo/imoti-hotel/evropa-kino.jpg",
      p: "/demo/imoti-hotel/evropa-p.jpg",
      klas: "/demo/imoti-hotel/evropa-klas.jpg",
    },
  },
  balkan: {
    key: "balkan",
    ime: "Балкан",
    plosht: 52,
    razmer: { d: 8, sh: 6.5 },
    kapacitet: { kino: 40, p: 30, klas: 20 },
    opisanie: "Светла зала с дневна светлина. За среща или обучение на екипа.",
    snimki: {
      kino: "/demo/imoti-hotel/balkan-kino.jpg",
      p: "/demo/imoti-hotel/balkan-1.jpg",
      klas: "/demo/imoti-hotel/balkan-klas.jpg",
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

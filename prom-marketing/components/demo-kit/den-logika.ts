import type { Sabitie } from "./tipove";

/* Чистата логика на „един ден“: без React и без таймери, за да се тества. */

export type FazaDen = "chaka" | "varvi" | "pauza" | "gotovo";
export type SastoyanieDen = { faza: FazaDen; /** колко събития са станали */ broi: number };
export type DeistvieDen = "pusni" | "takt" | "pauza" | "prodalzhi" | "kraya" | "otnachalo";

export const DEN_NACHALO: SastoyanieDen = { faza: "chaka", broi: 0 };
export const NAI_MNOGO_MS = 30_000;
const PO_PODRAZBIRANE = 1600;

export function denStapka(s: SastoyanieDen, d: DeistvieDen, obshto: number): SastoyanieDen {
  switch (d) {
    case "pusni":
      return obshto ? { faza: "varvi", broi: 0 } : { faza: "gotovo", broi: 0 };
    case "takt": {
      if (s.faza !== "varvi") return s;
      const broi = Math.min(s.broi + 1, obshto);
      return { faza: broi >= obshto ? "gotovo" : "varvi", broi };
    }
    case "pauza":
      return s.faza === "varvi" ? { ...s, faza: "pauza" } : s;
    case "prodalzhi":
      return s.faza === "pauza" ? { ...s, faza: "varvi" } : s;
    case "kraya":
      return { faza: "gotovo", broi: obshto };
    case "otnachalo":
      return DEN_NACHALO;
  }
}

/** Колко ms се чака ПРЕДИ всяко събитие. Първото идва бързо, целият ден се свива до 30 s. */
export function izchakvaniya(sabitia: readonly Pick<Sabitie, "ms">[], naiMnogo = NAI_MNOGO_MS): number[] {
  const surovi = sabitia.map((_, i) => (i === 0 ? 500 : (sabitia[i - 1].ms ?? PO_PODRAZBIRANE)));
  const sbor = surovi.reduce((a, b) => a + b, 0);
  const k = sbor > naiMnogo ? naiMnogo / sbor : 1;
  return surovi.map((x) => Math.floor(x * k));
}

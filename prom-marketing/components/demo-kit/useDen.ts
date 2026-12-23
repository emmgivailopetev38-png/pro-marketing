"use client";

import { useEffect, useMemo, useReducer } from "react";
import { DEN_NACHALO, denStapka, izchakvaniya, type DeistvieDen, type SastoyanieDen } from "./den-logika";
import { useMalkoDvizhenie } from "./kuki";
import type { Sabitie } from "./tipove";

/* Двигателят на „един ден“: събития с час, които идват едно по едно, общо до 30 s, без цикъл.
   Ползвай `minali` за всичко на екрана (разговори, лента, бройки): така числата идват от един масив.
   При намалено движение целият ден е готов от началото. */

export function useDen<T extends Sabitie>(sabitia: readonly T[]) {
  const malko = useMalkoDvizhenie();
  const obshto = sabitia.length;
  const [s, d] = useReducer((x: SastoyanieDen, a: DeistvieDen) => denStapka(x, a, obshto), DEN_NACHALO);
  const pauzi = useMemo(() => izchakvaniya(sabitia), [sabitia]);
  const { faza, broi } = malko ? ({ faza: "gotovo", broi: obshto } as SastoyanieDen) : s;

  useEffect(() => {
    if (faza !== "varvi") return;
    const t = window.setTimeout(() => d("takt"), pauzi[broi] ?? 0);
    return () => window.clearTimeout(t);
  }, [faza, broi, pauzi]);

  return {
    faza,
    broi,
    obshto,
    gotovo: faza === "gotovo",
    malko,
    minali: sabitia.slice(0, broi),
    posledno: broi ? sabitia[broi - 1] : null,
    /** Часът за лентата на рамката. */
    chas: sabitia[Math.max(0, broi - 1)]?.chas ?? "",
    pusni: () => d("pusni"),
    spri: () => d("pauza"),
    prodalzhi: () => d("prodalzhi"),
    kraya: () => d("kraya"),
    otnachalo: () => d("otnachalo"),
  };
}

/** Това от useDen, което им трябва на рамката и на бутоните. */
export type Den = Omit<ReturnType<typeof useDen>, "minali" | "posledno">;

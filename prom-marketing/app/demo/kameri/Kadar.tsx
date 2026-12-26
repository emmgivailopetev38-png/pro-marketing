"use client";

import { useEffect, useRef } from "react";
import type { KadarOpis } from "./danni";
import { SHIR, VIS, nepodvizhen } from "./dvijenie";
import { risuvai } from "./risuvai";
import { kameraPo } from "./smetki";
import st from "./ekrani.module.css";

/** Един неподвижен рисуван кадър: за събитията, касите, чата и малките картинки. */
export function Kadar({ opis, alt, mini = false, samoRamki = false }: { opis: KadarOpis; alt: string; mini?: boolean; samoRamki?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = ref.current;
    const c = el?.getContext("2d");
    const k = kameraPo(opis.kamera);
    if (!el || !c || !k) return;
    const nachertai = () => {
      const mashtab = Math.min(3, ((el.clientWidth || SHIR) / SHIR) * Math.min(2, window.devicePixelRatio || 1));
      el.width = Math.round(SHIR * mashtab);
      el.height = Math.round(VIS * mashtab);
      c.setTransform(mashtab, 0, 0, mashtab, 0, 0);
      risuvai(c, nepodvizhen(k.vid, opis.opashka, opis.minavat ?? 0), {
        obekt: k.obekt.id,
        raft: opis.raft,
        rabotnik: opis.rabotnik,
        chekmedje: opis.chekmedje,
        bezVrazka: opis.bezVrazka,
        maneken: opis.maneken ?? "popraven",
        mini,
        samoRamki,
        shrift: getComputedStyle(el).fontFamily,
      });
    };
    nachertai();
    const ro = new ResizeObserver(nachertai);
    ro.observe(el);
    void document.fonts?.ready.then(nachertai);
    return () => ro.disconnect();
  }, [opis, mini, samoRamki]);

  return <canvas ref={ref} width={SHIR} height={VIS} className={st.kadar} role="img" aria-label={alt} />;
}

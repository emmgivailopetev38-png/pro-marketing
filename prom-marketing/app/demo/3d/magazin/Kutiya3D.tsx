"use client";

import { useContext, useEffect, useRef } from "react";
import { K } from "./danni";
import { Greshka3D } from "./Lenivo3D";
import { napraviKutiya } from "./_tri/kutiya";
import st from "./stil.module.css";

/* 3D кутията-подарък: бордо картон със злато, името на капака, вътре продуктите от избраната кутия
   в хартиена стърготина. Сменяш кутията, капакът се затваря и пак се отваря с новите. */

export default function Kutiya3D({ kutiya }: { kutiya: string }) {
  const kont = useRef<HTMLDivElement>(null);
  const greshka = useContext(Greshka3D);
  const api = useRef<ReturnType<typeof napraviKutiya> | null>(null);
  const pokazan = useRef(kutiya);

  useEffect(() => {
    if (!kont.current) return;
    let k: ReturnType<typeof napraviKutiya>;
    try {
      k = napraviKutiya(kont.current, pokazan.current, greshka);
    } catch {
      greshka(); // няма WebGL
      return;
    }
    api.current = k;
    return () => {
      api.current = null;
      k.osvobodi();
    };
  }, [greshka]);

  useEffect(() => {
    if (pokazan.current === kutiya) return;
    pokazan.current = kutiya;
    api.current?.smeni(kutiya);
  }, [kutiya]);

  return <div ref={kont} className={st.kutiya3d} data-3d="kutiya" role="img" aria-label={`3D кутията „${K[kutiya].ime}“ с отворен капак и продуктите вътре. Плъзни, за да я завъртиш.`} />;
}

"use client";

import { useContext, useEffect, useRef } from "react";
import { PK } from "./sklad";
import { Greshka3D } from "./Lenivo3D";
import { napraviKutiya } from "./_tri/kutiya";
import st from "./sekcii.module.css";

/* 3D кутията-подарък: твърд картон в лилаво и злато, логото на капака, вътре продуктите от избраната
   кутия в хартиена стърготина. Сменяш кутията, капакът се затваря и пак се отваря с новите. */

export default function Kutiya3D({ paket }: { paket: string }) {
  const kont = useRef<HTMLDivElement>(null);
  const greshka = useContext(Greshka3D);
  const api = useRef<ReturnType<typeof napraviKutiya> | null>(null);
  const pokazan = useRef(paket);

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
    if (pokazan.current === paket) return;
    pokazan.current = paket;
    api.current?.smeni(paket);
  }, [paket]);

  return <div ref={kont} className={st.kutiya3d} role="img" aria-label={`3D кутията „${PK[paket].ime}“ с отворен капак и продуктите вътре. Плъзни, за да я завъртиш.`} />;
}

"use client";

import { useContext, useEffect, useRef } from "react";
import { Greshka3D } from "./Lenivo3D";
import { napraviKarta } from "./_tri/karta";
import st from "./sekcii.module.css";

/* 3D картата: дървен макет с релеф, пътят Видин – София и трите ни места. Върти се с пръст хоризонтално. */

export default function Karta3D() {
  const kont = useRef<HTMLDivElement>(null);
  const greshka = useContext(Greshka3D);
  useEffect(() => {
    if (!kont.current) return;
    try {
      const k = napraviKarta(kont.current, greshka);
      return () => k.osvobodi();
    } catch {
      greshka(); // няма WebGL
    }
  }, [greshka]);
  return <div ref={kont} className={st.karta3d} role="img" aria-label="3D карта: пътят Видин – Монтана – София с магазина в Студено буче и караваните в Благово и София. Плъзни, за да я завъртиш." />;
}

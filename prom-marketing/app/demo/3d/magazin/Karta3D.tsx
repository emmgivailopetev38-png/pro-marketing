"use client";

import { useContext, useEffect, useRef } from "react";
import { Greshka3D } from "./Lenivo3D";
import { napraviKarta } from "./_tri/karta";
import st from "./stil.module.css";

/* 3D картата: дървен макет на примерен град с маршрута на доставката и трите обекта. Върти се с пръст хоризонтално. */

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
  return <div ref={kont} className={st.karta3d} data-3d="karta" role="img" aria-label="3D карта на примерен град с трите обекта и маршрута на доставката. Плъзни, за да я завъртиш." />;
}

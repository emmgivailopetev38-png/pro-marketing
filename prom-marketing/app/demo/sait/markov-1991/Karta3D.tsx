"use client";

import { useEffect, useRef } from "react";
import { napraviKarta } from "./_tri/karta";
import st from "./sekcii.module.css";

/* 3D картата: дървен макет с релеф, пътят Видин – София и трите ни места. Върти се с пръст хоризонтално. */

export default function Karta3D() {
  const kont = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!kont.current) return;
    const k = napraviKarta(kont.current);
    return () => k.osvobodi();
  }, []);
  return <div ref={kont} className={st.karta3d} role="img" aria-label="3D карта: пътят Видин – Монтана – София с магазина в Студено буче и караваните в Благово и София. Плъзни, за да я завъртиш." />;
}

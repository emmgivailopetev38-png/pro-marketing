"use client";

import { useEffect } from "react";
import Vitrina3D from "@/app/demo/3d/magazin/Vitrina3D";
import type { ScenaVitrinaProps } from "./tipove";
import st from "../demota3d.module.css";

/* Хладилната витрина на примерния магазин. Сцената няма сигнал „готово“, затова корицата
   се скрива след два кадъра от монтирането. */
const nishto = () => {};

export default function MagazinScena({ onGotovo }: ScenaVitrinaProps) {
  useEffect(() => {
    let a = requestAnimationFrame(() => {
      a = requestAnimationFrame(() => onGotovo());
    });
    return () => cancelAnimationFrame(a);
  }, [onGotovo]);
  return (
    <div className={st.magazin}>
      <Vitrina3D onIzberi={nishto} />
    </div>
  );
}

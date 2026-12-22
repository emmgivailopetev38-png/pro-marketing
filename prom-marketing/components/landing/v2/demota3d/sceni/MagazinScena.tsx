"use client";

import Vitrina3D from "@/app/demo/3d/magazin/Vitrina3D";
import type { ScenaVitrinaProps } from "./tipove";
import st from "../demota3d.module.css";

/* Хладилната витрина на примерния магазин. Корицата се скрива след първия нарисуван кадър. */
const nishto = () => {};

export default function MagazinScena({ onGotovo, onGreshka }: ScenaVitrinaProps) {
  return (
    <div className={st.magazin}>
      <Vitrina3D onIzberi={nishto} onGotovo={onGotovo} onGreshka={onGreshka} />
    </div>
  );
}

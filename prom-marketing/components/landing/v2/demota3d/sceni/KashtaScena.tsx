"use client";

import Scena3D from "@/app/demo/3d/kashta/Scena3D";
import { sglobiProekt } from "@/app/demo/3d/kashta/proekt";
import { NACHALEN_VHOD } from "@/app/demo/3d/kashta/tipove";
import type { ScenaVitrinaProps } from "./tipove";

/* Примерната къща отгоре, обзаведена в първия вариант. Плъзгаш и я въртиш. */
const PROEKT = sglobiProekt(NACHALEN_VHOD);
const nishto = () => {};

export default function KashtaScena({ onGotovo, onGreshka }: ScenaVitrinaProps) {
  return (
    <Scena3D
      proekt={PROEKT}
      rezhim="otgore"
      cel={null}
      razmeri={false}
      video="spryano"
      onVideoKrai={nishto}
      onGotovo={onGotovo}
      onGreshka={onGreshka}
    />
  );
}

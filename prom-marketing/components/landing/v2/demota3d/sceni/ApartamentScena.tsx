"use client";

import Scena3D from "@/app/demo/imoti/apartament/Scena3D";
import { sglobiProekt } from "@/app/demo/imoti/apartament/proekt";
import { NACHALEN_VHOD } from "@/app/demo/imoti/apartament/tipove";
import type { ScenaVitrinaProps } from "./tipove";

/* Примерният апартамент отгоре, обзаведен в първия вариант. Плъзгаш и я въртиш. */
const PROEKT = sglobiProekt(NACHALEN_VHOD);
const nishto = () => {};

export default function ApartamentScena({ onGotovo, onGreshka }: ScenaVitrinaProps) {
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

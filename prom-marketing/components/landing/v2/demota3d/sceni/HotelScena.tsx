"use client";

import Zali3D from "@/app/demo/imoti/hotel/_zali3d/Zali3D";
import type { ScenaVitrinaProps } from "./tipove";

/* Голямата зала на примерния хотел, наредена на киносалон. Гледните точки са бутоните на самата сцена. */
const EKSTRI = { proektor: true, mikrofoni: true, flipchart: false, kafe: true };

export default function HotelScena({ onGotovo, onGreshka }: ScenaVitrinaProps) {
  return (
    <Zali3D zala="evropa" podredba="kino" gosti={60} ekstri={EKSTRI} vlez={1} onGotovo={onGotovo} onGreshka={onGreshka} />
  );
}

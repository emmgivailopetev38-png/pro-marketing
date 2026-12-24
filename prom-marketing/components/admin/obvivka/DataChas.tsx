"use client";
import { useSyncExternalStore } from "react";
import { denIChas } from "./pomosht";

/** Проверява на 5 секунди, но екранът се сменя само когато се смени минутата. */
function abonirai(smeni: () => void) {
  const id = window.setInterval(smeni, 5000);
  return () => window.clearInterval(id);
}
const segaMinuta = () => Math.floor(Date.now() / 60_000) * 60_000;
/** На сървъра няма час: той идва от браузъра, иначе двата биха се разминали. */
const naSarvara = () => null;

export function DataChas() {
  const minuta = useSyncExternalStore<number | null>(abonirai, segaMinuta, naSarvara);
  if (minuta === null) return <p className="obv-data" />;
  const { den, chas } = denIChas(minuta);
  return (
    <p className="obv-data">
      <b>{den}</b>, <time dateTime={new Date(minuta).toISOString()}>{chas}</time>
    </p>
  );
}

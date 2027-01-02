"use client";

import { useCallback, useState, useSyncExternalStore } from "react";
import { PRAG_NACHALO, type ObektId } from "./danni";
import { LINIA_NACHALO, type Linia } from "./dvijenie";
import type { VaprosId } from "./otgovori";
import { ostavat } from "./smetki";

const ZAPYTVANE = "(prefers-reduced-motion: reduce)";

export function useMalkoDvizhenie() {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(ZAPYTVANE);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => window.matchMedia(ZAPYTVANE).matches,
    () => false,
  );
}

export type Ekran = "kameri" | "kasi" | "stana" | "claude" | "otchet";
export interface Stapka {
  id: string;
  ekran: Ekran;
  ime: string;
  podskazka: string;
}

/** Водачът: 6 стъпки, последната е отчетът вечерта. */
export const VODACH: readonly Stapka[] = [
  { id: "broi", ekran: "kameri", ime: "Камерата брои", podskazka: "Пресече ли човек жълтата линия, броячът скача с 1." },
  { id: "pravila", ekran: "kameri", ime: "Твоите правила", podskazka: "Дръпни жълтата линия. После намали прага с минуса." },
  { id: "kasi", ekran: "kasi", ime: "Касите", podskazka: "Натисни запис и виж дали пред касата е имало клиент." },
  { id: "stana", ekran: "stana", ime: "Какво стана", podskazka: "Поправи грешката на AI с едно натискане." },
  { id: "claude", ekran: "claude", ime: "Питай Claude", podskazka: "Избери въпрос. Числата са от същия ден." },
  { id: "otchet", ekran: "otchet", ime: "Отчетът вечерта", podskazka: "В 20:15 денят е на един екран." },
];

/** Базарът в 17:24: най-оживеното време и опашка, която стига до 5 души. */
const VREME_NACHALO = 17.4;

export function useKameri() {
  const malko = useMalkoDvizhenie();
  const [stapka, setStapka] = useState(0);
  const [vidyani, setVidyani] = useState<string[]>([VODACH[0].id]);
  const [obekt, setObekt] = useState<ObektId>("bazar");
  const [kamera, setKamera] = useState("bazar-shtand");
  const [vreme, setVreme] = useState(VREME_NACHALO);
  const [varvi, setVarvi] = useState(true);
  const [prag, setPrag] = useState(PRAG_NACHALO);
  const [linia, setLinia] = useState<Linia>("prohod");
  const [liniaX, setLiniaX] = useState(LINIA_NACHALO);
  const [popraven, setPopraven] = useState(false);
  const [pregledani, setPregledani] = useState<string[]>([]);
  const [vaprosi, setVaprosi] = useState<VaprosId[]>([]);
  const [zavarshen, setZavarshen] = useState(false);
  const [pusk, setPusk] = useState(0);

  const otvoriStapka = useCallback((i: number) => {
    setStapka(i);
    const { id } = VODACH[i];
    setVidyani((v) => (v.includes(id) ? v : [...v, id]));
  }, []);

  return {
    malko,
    stapka,
    ekran: VODACH[stapka].ekran,
    vidyani,
    otvoriStapka,
    otvoriEkran: (e: Ekran) => otvoriStapka(VODACH.findIndex((s) => s.ekran === e)),
    obekt,
    kamera,
    izberiKamera: (o: ObektId, k: string) => {
      setObekt(o);
      setKamera(k);
    },
    vreme,
    setVreme,
    kraj: vreme >= 20,
    varvi,
    setVarvi,
    prag,
    setPrag,
    linia,
    setLinia,
    liniaX,
    setLiniaX,
    popraven,
    popravi: () => setPopraven((p) => !p),
    pregledani,
    pregledai: (id: string) => setPregledani((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id])),
    ostavat: ostavat(pregledani).length,
    vaprosi,
    pitai: (v: VaprosId) => setVaprosi((x) => [...x.filter((y) => y !== v), v]),
    zavarshen,
    setZavarshen,
    pusk,
    /** Връща целия ден в началото (и при „Пусни отначало“). */
    otnachalo: () => {
      setStapka(0);
      setVidyani([VODACH[0].id]);
      setObekt("bazar");
      setKamera("bazar-shtand");
      setVreme(VREME_NACHALO);
      setVarvi(true);
      setPrag(PRAG_NACHALO);
      setLinia("prohod");
      setLiniaX(LINIA_NACHALO);
      setPopraven(false);
      setPregledani([]);
      setVaprosi([]);
      setZavarshen(false);
      setPusk((n) => n + 1);
    },
    otNachalnoVreme: () => {
      setVreme(VREME_NACHALO);
      setVarvi(true);
      setPusk((n) => n + 1);
    },
  };
}

export type Den = ReturnType<typeof useKameri>;

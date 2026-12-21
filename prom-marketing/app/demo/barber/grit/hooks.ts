"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

const ZAPYTVANE = "(prefers-reduced-motion: reduce)";
function abonirai(cb: () => void) {
  const m = window.matchMedia(ZAPYTVANE);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
}

/* Намалено движение: всичко се показва готово, без печатане и без плъзгане. */
export function useNamalenoDvizhenie() {
  return useSyncExternalStore(
    abonirai,
    () => window.matchMedia(ZAPYTVANE).matches,
    () => false,
  );
}

/* Печата текст като чат: „AI пише…“, после буква по буква, с „Покажи края“. */
export function usePechat() {
  const namaleno = useNamalenoDvizhenie();
  const [fasa, setFasa] = useState<"tiho" | "mislya" | "pishe" | "gotovo">("tiho");
  const [n, setN] = useState(0);
  const tim = useRef<ReturnType<typeof setInterval> | null>(null);
  const zad = useRef<ReturnType<typeof setTimeout> | null>(null);
  const duljina = useRef(0);
  const kraj = useRef<() => void>(() => {});

  const spri = useCallback(() => {
    if (tim.current) clearInterval(tim.current);
    if (zad.current) clearTimeout(zad.current);
    tim.current = null;
    zad.current = null;
  }, []);

  const zavarshi = useCallback(() => {
    spri();
    setN(duljina.current);
    setFasa("gotovo");
    kraj.current();
  }, [spri]);

  const start = useCallback(
    (duljinaTekst: number, priKraj: () => void) => {
      spri();
      duljina.current = duljinaTekst;
      kraj.current = priKraj;
      if (namaleno) {
        zavarshi();
        return;
      }
      setN(0);
      setFasa("mislya");
      zad.current = setTimeout(() => {
        setFasa("pishe");
        let i = 0;
        tim.current = setInterval(() => {
          i += 2;
          if (i >= duljina.current) zavarshi();
          else setN(i);
        }, 24);
      }, 650);
    },
    [namaleno, spri, zavarshi],
  );

  useEffect(() => spri, [spri]);

  return { fasa, n, start, pokaziKraya: zavarshi };
}

/* Редовете на отчета излизат един по един. „Покажи края“ ги показва всички. */
export function useReveal(aktiven: boolean, obsho: number) {
  const namaleno = useNamalenoDvizhenie();
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!aktiven || namaleno || n >= obsho) return;
    const t = setTimeout(() => setN(n + 1), 700);
    return () => clearTimeout(t);
  }, [aktiven, namaleno, n, obsho]);
  const pokazano = namaleno ? obsho : Math.min(n, obsho);
  return { n: pokazano, gotovo: pokazano >= obsho, kraj: () => setN(obsho), nov: () => setN(0) };
}

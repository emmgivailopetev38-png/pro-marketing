"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

const ZAPYTVANE = "(prefers-reduced-motion: reduce)";
const nishto = () => () => {};

function abonirai(cb: () => void) {
  const m = window.matchMedia(ZAPYTVANE);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
}

/** Намалено движение: всичко се показва готово, без печатане и без плъзгане. */
export function useNamalenoDvizhenie(): boolean {
  return useSyncExternalStore(abonirai, () => window.matchMedia(ZAPYTVANE).matches, () => false);
}

/** Днешната дата като „гггг-мм-дд“. На сървъра и при хидратацията е null,
    затова рендерът не зависи от часовника и няма разминаване. */
function useDnesTekst(): string | null {
  return useSyncExternalStore(
    nishto,
    () => {
      const d = new Date();
      return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
    },
    () => null,
  );
}

export function useDnes(): Date | null {
  const t = useDnesTekst();
  if (!t) return null;
  const [g, m, d] = t.split("-").map(Number);
  return new Date(g, m - 1, d);
}

/** Редовете на отчета излизат един по един (~700 мс). При намалено движение всичко е готово. */
export function useReveal(obsho: number) {
  const namaleno = useNamalenoDvizhenie();
  const [n, setN] = useState(0);
  useEffect(() => {
    if (namaleno || n >= obsho) return;
    const t = setTimeout(() => setN((x) => x + 1), n === 0 ? 900 : 700);
    return () => clearTimeout(t);
  }, [namaleno, n, obsho]);
  const pokazano = namaleno ? obsho : Math.min(n, obsho);
  return { n: pokazano, gotovo: pokazano >= obsho, pishe: !namaleno && n < obsho };
}

/** Сцена от съобщения с паузи. Докато тече, второ пускане се пренебрегва (и с Enter). */
export function useStsena(pauzi: number[], veche: boolean, priKraj: () => void) {
  const namaleno = useNamalenoDvizhenie();
  const [n, setN] = useState(veche ? pauzi.length : 0);
  const [teche, setTeche] = useState(false);
  const techeRef = useRef(false);
  const kraj = useRef(priKraj);
  useEffect(() => {
    kraj.current = priKraj;
  }, [priKraj]);

  useEffect(() => {
    if (!teche || n >= pauzi.length) return;
    const t = setTimeout(() => {
      const sled = n + 1;
      setN(sled);
      if (sled >= pauzi.length) {
        techeRef.current = false;
        setTeche(false);
        kraj.current();
      }
    }, pauzi[n] ?? 900);
    return () => clearTimeout(t);
  }, [teche, n, pauzi]);

  const pusni = useCallback(() => {
    if (techeRef.current) return;
    if (namaleno) {
      setN(pauzi.length);
      kraj.current();
      return;
    }
    techeRef.current = true;
    setN(0);
    setTeche(true);
  }, [namaleno, pauzi.length]);

  const pokaziKraya = useCallback(() => {
    techeRef.current = false;
    setTeche(false);
    setN(pauzi.length);
    kraj.current();
  }, [pauzi.length]);

  return { n, teche, gotovo: n >= pauzi.length, pusni, pokaziKraya };
}

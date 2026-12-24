"use client";
import { useEffect, useState, type RefObject } from "react";

/** Под толкова видима височина за разговора не остава място, ако стои и заглавието. */
const NISKO_PX = 240;

/**
 * Клавиатурата на телефона не смалява dvh (нито в Safari, нито в Chrome по подразбиране), затова
 * полето за писане оставаше под нея. visualViewport казва колко се вижда наистина: височината и
 * отстоянието отдолу влизат в CSS променливи, а без тях важи dvh.
 * Връща дали е останало съвсем малко (телефон настрани с клавиатура, уголемяване 400%): тогава
 * прозорецът маха заглавието си, а „Затвори“ минава в реда на полето за писане.
 */
export function useVidimEkran(ref: RefObject<HTMLElement | null>, otvoren: boolean): boolean {
  const [nisko, setNisko] = useState(false);
  useEffect(() => {
    const vv = window.visualViewport;
    const el = ref.current;
    if (!otvoren || !vv || !el) return;
    const smetni = () => {
      // при уголемяване с два пръста прозорецът не бива да се свива
      if (Math.abs(vv.scale - 1) > 0.05) return;
      el.style.setProperty("--chat-vis", `${Math.round(vv.height)}px`);
      const dolu = window.innerHeight - vv.height - vv.offsetTop;
      el.style.setProperty("--chat-dolu", `${Math.max(0, Math.round(dolu))}px`);
      setNisko(vv.height < NISKO_PX);
    };
    smetni();
    vv.addEventListener("resize", smetni);
    vv.addEventListener("scroll", smetni);
    return () => {
      vv.removeEventListener("resize", smetni);
      vv.removeEventListener("scroll", smetni);
    };
  }, [ref, otvoren]);
  return nisko;
}

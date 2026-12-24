"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";

/**
 * Общото за „Опитай пак“ в една част (Granica) и в цялата страница (error.tsx).
 *
 * - Смени ли се филтър или период в адреса, данните са нови и грешката се чисти сама.
 *   Next я чисти само при нов път, а не при нови параметри след „?“.
 * - Докато трае опитът, втори клик не прави нищо: всеки опит презарежда цялата страница.
 * - Един опит буди всички паднали части на екрана: опресняването носи данните на цялата страница.
 * - Без интернет не се опреснява: иначе браузърът сменя страницата със своя екран за липса на мрежа.
 */

/** Нулиранията на всички паднали части, които са на екрана в момента. */
const padnali = new Set<() => void>();

export function useNovOpit(retry: () => void, reset: () => void) {
  const parametri = useSearchParams();
  const adres = parametri ? parametri.toString() : "";
  const vidian = useRef(adres);
  const [chaka, zapochni] = useTransition();
  const [bezMrezha, setBezMrezha] = useState(false);
  /* Бутонът се изключва чак при следващото рисуване, а кликовете могат да дойдат преди него. */
  const vHod = useRef(false);

  useEffect(() => {
    if (!chaka) vHod.current = false;
  }, [chaka]);

  useEffect(() => {
    if (vidian.current === adres) return;
    vidian.current = adres;
    reset();
  }, [adres, reset]);

  useEffect(() => {
    padnali.add(reset);
    return () => {
      padnali.delete(reset);
    };
  }, [reset]);

  const opitai = () => {
    if (vHod.current) return;
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      setBezMrezha(true);
      return;
    }
    setBezMrezha(false);
    vHod.current = true;
    zapochni(() => {
      retry();
      for (const drugo of padnali) if (drugo !== reset) drugo();
    });
  };

  return { opitai, chaka, bezMrezha };
}

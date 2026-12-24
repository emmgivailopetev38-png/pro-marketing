"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * Скокът до котвата след зареждане (24.12.2026) — стои в layout-а на /ekip и /admin.
 *
 * Защо: откакто зоните имат loading.tsx, страницата идва на две части — първо рамката,
 * после съдържанието. Браузърът търси котвата (#demo, #b-<id>, #lead-<id>) още при рамката,
 * не я намира и остава в началото: линкът от известието отваряше верния картон, но не на
 * срещата (мерено: 11 от 20 при пренасочване, 17 от 20 при директен линк). Тук изчакваме
 * елементът да се появи и отиваме при него; докато страницата се донарежда над него,
 * държим мястото още малко.
 *
 * Не пипа: страница без котва; връщане назад/напред и презареждане (там браузърът сам
 * връща мястото, на което човекът е бил); и спира на мига, щом човекът сам посегне да
 * скролва, пише или кликне. Отстъпът от горе е този на елемента (scroll-mt-…).
 */
const CHAKA_MS = 6000; // докога чакаме съдържанието да дойде
const DARZHI_MS = 1500; // колко след намирането държим мястото, докато страницата се донарежда
const STAPKA_MS = 120;
const POSEGNA = ["wheel", "touchmove", "keydown", "pointerdown"];

/** Кога последно е натиснато „назад/напред“ — тогава мястото го връща браузърът. */
let nazadV = 0;
let parvoZarezhdane = true;

function kotva(): string {
  const h = window.location.hash.slice(1);
  if (!h) return "";
  try {
    return decodeURIComponent(h);
  } catch {
    return h;
  }
}

export function KotvaSkok() {
  const path = usePathname();

  useEffect(() => {
    const naNazad = () => {
      nazadV = Date.now();
    };
    window.addEventListener("popstate", naNazad);
    return () => window.removeEventListener("popstate", naNazad);
  }, []);

  useEffect(() => {
    const parvo = parvoZarezhdane;
    parvoZarezhdane = false;
    if (parvo) {
      // Презареждане или връщане от историята: браузърът сам възстановява мястото.
      const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
      if (nav && nav.type !== "navigate") return;
    } else if (Date.now() - nazadV < 1500) {
      return;
    }

    const start = Date.now();
    let namerenV = 0;
    let spri = false;
    const stop = () => {
      spri = true;
    };
    for (const e of POSEGNA) window.addEventListener(e, stop, { passive: true, once: true });

    const t = window.setInterval(() => {
      const sega = Date.now();
      const id = kotva();
      // Без котва (или човекът вече сам се движи) няма какво да правим.
      if (spri || (!id && sega - start > 400)) return window.clearInterval(t);
      const el = id ? document.getElementById(id) : null;
      if (!el) {
        if (sega - start > CHAKA_MS) window.clearInterval(t);
        return;
      }
      if (!namerenV) namerenV = sega;
      if (sega - namerenV > DARZHI_MS) return window.clearInterval(t);
      const otstap = parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
      if (Math.abs(el.getBoundingClientRect().top - otstap) > 4) el.scrollIntoView({ block: "start" });
    }, STAPKA_MS);

    return () => {
      window.clearInterval(t);
      for (const e of POSEGNA) window.removeEventListener(e, stop);
    };
  }, [path]);

  return null;
}

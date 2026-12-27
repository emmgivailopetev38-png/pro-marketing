"use client";

import { useLayoutEffect, useRef, type RefObject } from "react";

/** Колкото е отстоянието на въпроса от горния ръб в useSkrol. */
const OTSTAP_PX = 12;

/**
 * Празното място под последния отговор. Държи въпроса горе още от изпращането: иначе, докато
 * помощникът „пише“, списъкът се свива, старият разговор слиза надолу и после пак скача.
 */
export function Myasto({ spisakRef }: { spisakRef: RefObject<HTMLDivElement | null> }) {
  const ref = useRef<HTMLDivElement>(null);
  // Без зависимости: бутоните и „пише…“ идват и си отиват с всяко прерисуване.
  useLayoutEffect(() => {
    const el = spisakRef.current;
    const m = ref.current;
    if (!el || !m) return;
    const smetni = () => {
      const vapros = [...el.querySelectorAll<HTMLElement>('[data-ot="chovek"]')].at(-1);
      const zaeto = vapros ? m.offsetTop - vapros.offsetTop + OTSTAP_PX : Infinity;
      m.style.height = `${Math.max(0, el.clientHeight - zaeto - parseFloat(getComputedStyle(el).paddingBottom || "0"))}px`;
    };
    smetni();
    if (typeof ResizeObserver !== "function") return;
    const r = new ResizeObserver(smetni);
    r.observe(el);
    for (const d of el.children) if (d !== m) r.observe(d);
    return () => r.disconnect();
  });
  return <div ref={ref} aria-hidden className="pmh-myasto" />;
}

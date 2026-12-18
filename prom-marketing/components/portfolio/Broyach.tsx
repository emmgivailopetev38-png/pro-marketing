"use client";

/* Числото, което „брои“ до стойността си, щом се покаже на екрана (веднъж).
   Без JS и при „по-малко движение“ показва направо крайното число — затова
   сървърът рендва `pokaz`, а броенето е само украса отгоре. */

import { useEffect, useRef, useState } from "react";

function bg(n: number) {
  return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0");
}

export function Broyach({ do: krai, pokaz, className, style }: { do: number; pokaz?: string; className?: string; style?: React.CSSProperties }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [tekst, setTekst] = useState(pokaz ?? bg(krai));

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        const start = performance.now();
        const trae = 1400;
        const stapka = (t: number) => {
          // Времето на кадъра може да е преди `start` → без отрицателни числа.
          const p = Math.max(0, Math.min(1, (t - start) / trae));
          const eased = 1 - Math.pow(1 - p, 3);
          const n = krai * eased;
          const mejdinno = pokaz?.includes("млн")
            ? `${(Math.floor(n / 100_000) / 10).toLocaleString("bg-BG", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} млн.`
            : pokaz?.endsWith("€")
              ? `${bg(n)} €`
              : bg(n);
          setTekst(p < 1 ? mejdinno : (pokaz ?? bg(krai)));
          if (p < 1) raf = requestAnimationFrame(stapka);
        };
        setTekst("0");
        raf = requestAnimationFrame(stapka);
      },
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [krai, pokaz]);

  return (
    <span ref={ref} className={className} style={{ fontVariantNumeric: "tabular-nums", ...style }} aria-label={pokaz ?? bg(krai)}>
      {tekst}
    </span>
  );
}

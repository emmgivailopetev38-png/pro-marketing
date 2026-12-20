"use client";
/* =====================================================================
   ZhivoChislo — число, което „тръгва", когато влезе в кадър (20.12.2026).

   Стойността идва НАГОТОВО като текст (от lib/site/rezultati.ts през
   секцията) и НЕ се променя: сървърът я рисува точно както е, накрая на
   анимацията пак стои точно тя. Брои се само първото число в текста
   (напр. „1,2 млн" → 1,2), останалото стои.

   - Ако числото е вече на екрана при зареждане — не се пипа (без мигане).
   - Ако е под сгъвката — нулира се и тръгва, щом е 40 % в кадър.
   - prefers-reduced-motion → нищо не се брои, стои крайната стойност.
   ===================================================================== */
import { useEffect, useRef, useState } from "react";

const RE = /\d[\d\s  ]*(?:[.,]\d+)?/;

function razbij(v: string) {
  const m = v.match(RE);
  if (!m || m.index === undefined) return null;
  const sur = m[0].trimEnd();
  const chist = sur.replace(/[\s  ]/g, "");
  const dec = chist.match(/[.,](\d+)$/);
  const decimals = dec ? dec[1].length : 0;
  const znak = dec ? chist[chist.length - decimals - 1] : ",";
  const n = Number(chist.replace(",", "."));
  if (!Number.isFinite(n)) return null;
  const razdelitel = /[\s  ]/.exec(sur)?.[0] ?? " ";
  return { pred: v.slice(0, m.index), sled: v.slice(m.index + sur.length), n, decimals, znak, razdelitel };
}

function formatirai(x: number, decimals: number, znak: string, razdelitel: string) {
  const [cyalo, drob] = x.toFixed(decimals).split(".");
  const grupi = cyalo.length > 3 ? cyalo.replace(/\B(?=(\d{3})+(?!\d))/g, razdelitel) : cyalo;
  return drob ? `${grupi}${znak}${drob}` : grupi;
}

export function ZhivoChislo({ v, className, ms = 1400 }: { v: string; className?: string; ms?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [tekst, setTekst] = useState(v);

  useEffect(() => {
    const el = ref.current;
    const p = razbij(v);
    if (!el || !p || p.n === 0) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (typeof IntersectionObserver === "undefined") return;
    // Вече видимо при зареждане → не нулираме пред очите на човека.
    if (el.getBoundingClientRect().top < window.innerHeight) return;

    setTekst(`${p.pred}${formatirai(0, p.decimals, p.znak, p.razdelitel)}${p.sled}`);
    let raf = 0;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        const start = performance.now();
        const tick = (now: number) => {
          const t = Math.min(1, (now - start) / ms);
          const k = 1 - Math.pow(1 - t, 3);
          if (t < 1) {
            setTekst(`${p.pred}${formatirai(p.n * k, p.decimals, p.znak, p.razdelitel)}${p.sled}`);
            raf = requestAnimationFrame(tick);
          } else {
            setTekst(v); // точно оригиналният текст
          }
        };
        raf = requestAnimationFrame(tick);
      },
      { threshold: 0.4 }
    );
    io.observe(el);
    return () => {
      io.disconnect();
      if (raf) cancelAnimationFrame(raf);
      setTekst(v);
    };
  }, [v, ms]);

  return (
    <span ref={ref} className={`pm-zh-chislo ${className ?? ""}`}>
      {tekst}
    </span>
  );
}

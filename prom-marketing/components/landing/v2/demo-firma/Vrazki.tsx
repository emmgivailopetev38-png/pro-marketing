"use client";
/* Линиите от репликата до плочката, която тя е задействала (от 768 px нагоре).
   Мерят се по истинските места на репликите и плочките, затова са точни и при
   дълго име. Движи се само точката (transform), линията се появява с opacity. */
import { useEffect, useRef, useState, type RefObject } from "react";
import st from "./demo-firma.module.css";

const LINII = [0, 1, 2, 3];

export function Vrazki({
  scena,
  svetyat,
  kluch,
}: {
  scena: RefObject<HTMLDivElement | null>;
  svetyat: number;
  kluch: string;
}) {
  const [patishta, setPatishta] = useState<string[]>([]);
  const linii = useRef<(SVGPathElement | null)[]>([]);
  const tochki = useRef<(SVGCircleElement | null)[]>([]);
  const predi = useRef(svetyat);

  useEffect(() => {
    const koren = scena.current;
    if (!koren) return;
    const meri = () => {
      const k = koren.getBoundingClientRect();
      setPatishta(
        LINII.map((i) => {
          const beleg = koren.querySelectorAll(`.${st.beleg}`)[i];
          const plochka = koren.querySelector(`[data-plochka="${i}"]`);
          const ramka = koren.querySelector(`.${st.ramka}`);
          if (!beleg || !plochka || !ramka) return "";
          const b = beleg.getBoundingClientRect();
          const p = plochka.getBoundingClientRect();
          const x1 = ramka.getBoundingClientRect().right - k.left;
          const y1 = b.top + b.height / 2 - k.top;
          const x2 = p.left - k.left;
          const y2 = p.top + p.height / 2 - k.top;
          if (x2 - x1 < 16) return "";
          const sreda = (x1 + x2) / 2;
          return `M${x1.toFixed(1)} ${y1.toFixed(1)}C${sreda.toFixed(1)} ${y1.toFixed(1)} ${sreda.toFixed(1)} ${y2.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
        }),
      );
    };
    const raf = requestAnimationFrame(meri);
    const ro = new ResizeObserver(meri);
    ro.observe(koren);
    const spisak = koren.querySelector("[data-repliki]");
    if (spisak) ro.observe(spisak);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [scena, kluch]);

  useEffect(() => {
    const ot = predi.current;
    predi.current = svetyat;
    if (svetyat !== ot + 1) return;
    const linia = linii.current[ot];
    const tochka = tochki.current[ot];
    if (!linia || !tochka || !linia.getAttribute("d")) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const dalzhina = linia.getTotalLength();
    const kadri = Array.from({ length: 13 }, (_, n) => {
      const t = linia.getPointAtLength((dalzhina * n) / 12);
      return { transform: `translate(${t.x}px, ${t.y}px)`, opacity: n === 12 ? 0 : 1 };
    });
    tochka.animate(kadri, { duration: 560, easing: "cubic-bezier(0.4, 0, 0.3, 1)" });
  }, [svetyat]);

  return (
    <svg className={st.vrazki} aria-hidden focusable="false">
      {LINII.map((i) => (
        <g key={i} data-sveti={i < svetyat || undefined}>
          <path ref={(e) => { linii.current[i] = e; }} d={patishta[i] || undefined} className={st.linia} />
          <circle ref={(e) => { tochki.current[i] = e; }} r="5" className={st.tochka} />
        </g>
      ))}
    </svg>
  );
}

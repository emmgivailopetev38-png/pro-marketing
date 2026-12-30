"use client";

import { useEffect, useRef, useState } from "react";
import { track } from "@/lib/analytics/track";
import { PRIETO_SABITIE } from "./FormaPrezentacia";
import s from "./prezentacia.module.css";

/** На телефон: бутонът към календара стои долу, докато нито календарът, нито формата за телефон е на екрана. */
export function LepkavTelefon() {
  const [vidim, setVidim] = useState(false);
  const [prieto, setPrieto] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const pokazhi = vidim && !prieto;

  useEffect(() => {
    const gotovo = () => setPrieto(true);
    window.addEventListener(PRIETO_SABITIE, gotovo);
    const naEkrana = new Set<Element>();
    const io = new IntersectionObserver((zapisi) => {
      for (const z of zapisi) {
        if (z.isIntersecting) naEkrana.add(z.target);
        else naEkrana.delete(z.target);
      }
      setVidim(naEkrana.size === 0);
    });
    document.querySelectorAll("[data-tel-forma]").forEach((f) => io.observe(f));
    return () => {
      window.removeEventListener(PRIETO_SABITIE, gotovo);
      io.disconnect();
    };
  }, []);

  // Лентата за бисквитките се подрежда над бутона (components/effects/CookieConsent.tsx).
  useEffect(() => {
    const root = document.documentElement;
    if (pokazhi) root.style.setProperty("--pm-sticky-cta-h", `${ref.current?.offsetHeight ?? 0}px`);
    return () => {
      root.style.removeProperty("--pm-sticky-cta-h");
    };
  }, [pokazhi]);

  if (!pokazhi) return null;
  return (
    <div ref={ref} className={s.lenta}>
      <a href="#kalendar" className="pm-btn" onClick={() => track("cta_clicked", { location: "prezentacia_lepkav", target: "kalendar" })}>
        Избери ден и час
      </a>
    </div>
  );
}

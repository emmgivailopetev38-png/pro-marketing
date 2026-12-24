"use client";
/* =====================================================================
   FooterGrupa — група с връзки във футъра (24.12.2026).

   На телефон е <details>: заглавието се натиска и връзките излизат. Така
   футърът е около един екран вместо два. Връзките са в HTML-а и когато
   групата е затворена. От 768 px нагоре групата изглежда както преди:
   CSS я държи видима (::details-content), а ефектът отдолу слага `open`
   за по-старите браузъри и за екранните четци.
   ===================================================================== */
import { useEffect, useRef, type ReactNode } from "react";
import s from "./FooterGrupa.module.css";

export function FooterGrupa({ ime, className = "", children }: { ime: string; className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const shiroko = window.matchMedia("(min-width: 768px)");
    const nagodi = () => {
      el.open = shiroko.matches;
      el.querySelector("summary")?.setAttribute("tabindex", shiroko.matches ? "-1" : "0");
    };
    nagodi();
    shiroko.addEventListener("change", nagodi);
    return () => shiroko.removeEventListener("change", nagodi);
  }, []);

  return (
    <details ref={ref} className={`${s.grupa} ${className}`}>
      {/* на компютър заглавието не сгъва нищо, и в браузър без ::details-content */}
      <summary onClick={(e) => { if (window.matchMedia("(min-width: 768px)").matches) e.preventDefault(); }}>
        <h3 className="v2-mono text-xs uppercase tracking-[0.2em] text-[var(--v2-faint)] md:mb-3">{ime}</h3>
      </summary>
      {children}
    </details>
  );
}

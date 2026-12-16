import type { ReactNode } from "react";
import st from "./hotel.module.css";

export function maloDvizhenie() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function kam(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: maloDvizhenie() ? "auto" : "smooth", block: "start" });
}

export function Sekcia({
  id,
  nad,
  zaglavie,
  svetla = false,
  children,
}: {
  id?: string;
  nad?: string;
  zaglavie: string;
  svetla?: boolean;
  children: ReactNode;
}) {
  return (
    <section id={id} className={svetla ? st.sekciaSvetla : st.sekcia} aria-labelledby={id ? `${id}-z` : undefined}>
      <div className={st.obvivka}>
        {nad && <p className={st.nadSekcia}>{nad}</p>}
        <h2 id={id ? `${id}-z` : undefined} className={st.h2}>
          {zaglavie}
        </h2>
        {children}
      </div>
    </section>
  );
}

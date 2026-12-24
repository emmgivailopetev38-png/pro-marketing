import { createElement } from "react";
import { Check } from "lucide-react";
import type { Scenarii } from "@/lib/site/primeren-razgovor";
import { ikonaZa } from "./ikoni";
import st from "./demo-firma.module.css";

/** Таблото: какво свърши агентът, докато говореше. */
export function Plochki({ sc, svetyat }: { sc: Scenarii; svetyat: number }) {
  return (
    <>
      <p className={st.tabloGlava}>
        <span>Агентът свърши</span>
        <span className={st.broyach} aria-hidden>
          {svetyat} от {sc.plochki.length}
        </span>
      </p>
      <ul className={st.plochki}>
        {sc.plochki.map((p, i) => (
          <li key={p.vid} className={st.plochka} data-plochka={i} data-sveti={i < svetyat || undefined}>
            <span className={st.plochkaIkona} aria-hidden>
              {createElement(ikonaZa(p.vid, sc), { size: 21, strokeWidth: 2.2 })}
            </span>
            <span className={st.plochkaTekst}>
              <span className={st.plochkaIme}>{p.zaglavie}</span>
              <span className={st.plochkaTyalo}>
                <strong>{p.glavno}</strong>
                <span>{p.red}</span>
              </span>
            </span>
            <span className={st.plochkaOtmetka} aria-hidden>
              <Check size={15} strokeWidth={3.2} />
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}

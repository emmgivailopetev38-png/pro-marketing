"use client";

import { useState } from "react";
import pk from "../park.module.css";
import st from "./ramka.module.css";
import { Primer } from "../Primer";
import { ZhivRazgovor } from "../ZhivRazgovor";
import type { Razgovor } from "../useRazgovor";

/* AI рецепцията, свита до една карта: живият разговор с агента (ElevenLabs) и резервният
   примерен разговор. Ако живото не тръгне, ZhivRazgovor сам предлага примера на същото място. */

export function Recepcia({ r }: { r: Razgovor }) {
  const [primer, setPrimer] = useState(0);

  return (
    <section id="recepcia" className={st.recepcia} aria-labelledby="recepcia-z">
      <div className={`${st.obvivka} ${st.recepciaKarta}`}>
        <div className={st.recepciaTekst}>
          <h2 id="recepcia-z" className={st.h3Svetal}>
            И AI рецепцията на телефона
          </h2>
          <p>
            Отговаря денем и нощем на български, английски, немски и руски. Запитването стига до рецепцията готово, с името и
            телефона на госта. Пробвайте я от браузъра, без да звъните.
          </p>
          <button type="button" className={pk.vtoriLink} onClick={() => setPrimer((n) => n + 1)}>
            ▶ Или вижте примерен разговор в 23:40
          </button>
        </div>
        <div className={st.recepciaPanel}>
          <ZhivRazgovor r={r} />
        </div>
        {primer > 0 && (
          <div className={st.recepciaPrimer}>
            <Primer key={primer} avtomatichno />
          </div>
        )}
      </div>
    </section>
  );
}

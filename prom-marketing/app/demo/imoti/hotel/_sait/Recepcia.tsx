"use client";

import pk from "../hotel.module.css";
import st from "./ramka.module.css";
import { Primer } from "../Primer";

/* AI рецепцията като една карта: примерният разговор в 23:40 (текст, без звук).
   В анонимното демо няма жив разговор: истинският агент се настройва за хотела на клиента. */

export function Recepcia({ primer, pusni }: { primer: number; pusni: () => void }) {
  return (
    <section id="recepcia" className={st.recepcia} aria-labelledby="recepcia-z">
      <div className={`${st.obvivka} ${st.recepciaKarta}`}>
        <div className={st.recepciaTekst}>
          <h2 id="recepcia-z" className={st.h3Svetal}>
            И AI рецепцията на телефона
          </h2>
          <p>
            Отговаря денем и нощем на български, английски, немски и руски. Запитването стига до рецепцията готово, с името и
            телефона на госта.
          </p>
          <button type="button" className={pk.vtoriLink} onClick={pusni}>
            ▶ Вижте примерен разговор в 23:40
          </button>
        </div>
        <div className={st.recepciaPanel}>
          <Primer key={primer} avtomatichno={primer > 0} />
        </div>
      </div>
    </section>
  );
}

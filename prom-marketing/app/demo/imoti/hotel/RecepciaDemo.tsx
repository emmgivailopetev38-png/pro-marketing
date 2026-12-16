"use client";

import { useState } from "react";
import st from "./hotel.module.css";
import { NACHALNI_PRAVILA, type PraviloId } from "./danni";
import { Sekcia, kam } from "./obshti";
import { Otchet } from "./Otchet";
import { Primer } from "./Primer";
import { Krai, Podpis, Poema, Promyana, Uchi, Vaprosi } from "./Sekcii";

/* Анонимното демо „AI рецепция“ за примерен хотел. Без жив разговор: примерният разговор
   в 23:40 (текст, без звук) и отчетът в 8:00, който се смята от превключвателите. */

export function RecepciaDemo() {
  const [pravila, setPravila] = useState(NACHALNI_PRAVILA);
  const [primerPusk, setPrimerPusk] = useState(0);

  function smeni(id: PraviloId) {
    setPravila((p) => ({ ...p, [id]: !p[id] }));
  }

  function pokaziPrimer() {
    setPrimerPusk((n) => n + 1);
    kam("primer");
  }

  return (
    <div className={st.koren}>
      <header id="nachalo" className={st.hero}>
        <div className={`${st.obvivka} ${st.heroMrezha}`}>
          <div className={st.heroTekst}>
            <p className={st.nadzaglavie}>
              <a href="/demo/imoti" className={st.nazad}>
                ← Всички демота
              </a>{" "}
              · хотел
            </p>
            <h1 className={st.h1}>Всеки, който звъни на хотела, получава отговор. Денем и нощем.</h1>
            <p className={st.podzaglavie}>
              Вижте как AI рецепцията вдига в 23:40, докато рецепцията е заета. Хотелът и разговорът са примерни.
            </p>
          </div>
          <div id="razgovor" className={st.heroPanel}>
            <button type="button" className={`${st.btn} ${st.btnMesing} ${st.btnGolyam}`} onClick={pokaziPrimer}>
              ▶ Пример: обаждане в 23:40
            </button>
          </div>
          <p className={st.sledvashta}>
            <b>Следващата стъпка:</b> разговор с Ивайло, да го видим с Вашия хотел.
          </p>
        </div>
      </header>

      <Poema />

      <Sekcia id="primer" nad="Примерен разговор" zaglavie="Обаждане в 23:40, докато рецепцията е заета" svetla>
        <div className={st.primerMrezha}>
          <Primer key={primerPusk} avtomatichno={primerPusk > 0} />
        </div>
      </Sekcia>

      <Promyana />

      <Uchi p={pravila} smeni={smeni} />

      <Sekcia id="otchet" nad="Краят на нощта" zaglavie="В 8:00 на телефона Ви идва отчетът" svetla>
        <Otchet p={pravila} />
      </Sekcia>

      <Vaprosi />

      <Krai probvai={pokaziPrimer} />
      <Podpis />
    </div>
  );
}

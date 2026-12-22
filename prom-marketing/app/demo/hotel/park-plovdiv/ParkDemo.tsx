"use client";

import { useState } from "react";
import st from "./park.module.css";
import { NACHALNI_PRAVILA, type PraviloId } from "./danni";
import { Sekcia, kam } from "./obshti";
import { Otchet } from "./Otchet";
import { Primer } from "./Primer";
import { Krai, Podpis, Poema, Promyana, Uchi, Vaprosi } from "./Sekcii";
import { useRazgovor } from "./useRazgovor";
import { ZhivRazgovor } from "./ZhivRazgovor";
import { DemoDiorama } from "@/components/scena3d/demo/DemoDiorama";
import dk from "@/components/scena3d/demo/zakachane.module.css";

/* Лично демо за управителката на Парк Хотел Пловдив: AI рецепция на телефона на хотела.
   Уау-то: жив разговор с агента с едно натискане (ZhivRazgovor). Краят: отчетът в 8:00. */

export function ParkDemo() {
  const razgovor = useRazgovor();
  const [pravila, setPravila] = useState(NACHALNI_PRAVILA);
  const [primerPusk, setPrimerPusk] = useState(0);

  function smeni(id: PraviloId) {
    setPravila((p) => ({ ...p, [id]: !p[id] }));
  }

  function pokaziPrimer() {
    setPrimerPusk((n) => n + 1);
    kam("primer");
  }

  function probvaiPak() {
    razgovor.start();
    kam("nachalo");
  }

  return (
    <div className={st.koren}>
      <header id="nachalo" className={st.hero}>
        <div className={`${st.obvivka} ${st.heroMrezha}`}>
          <div className={st.heroTekst}>
            <p className={st.nadzaglavie}>За Ваня · Парк Хотел Пловдив · хотел</p>
            <h1 className={st.h1}>Всеки, който звъни на хотела, получава отговор. Денем и нощем.</h1>
            <DemoDiorama tema="recepcia" ton="tamno" kade="telefon" className={dk.podH1} />
            <p className={st.podzaglavie}>
              Натиснете бутона и говорете с AI рецепцията на Парк Хотел Пловдив. От браузъра, без телефон.
            </p>
          </div>
          <div id="razgovor" className={st.heroPanel}>
            <DemoDiorama tema="recepcia" ton="tamno" kade="desktop" className={dk.vPanel} />
            <ZhivRazgovor r={razgovor} />
            <button type="button" className={st.vtoriLink} onClick={pokaziPrimer}>
              ▶ Пример: обаждане в 23:40
            </button>
          </div>
          <p className={st.sledvashta}>
            <b>Следващата стъпка:</b> говорим с Ивайло как да го вържем с Вашия телефон.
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

      <Krai probvai={probvaiPak} />
      <Podpis />
    </div>
  );
}

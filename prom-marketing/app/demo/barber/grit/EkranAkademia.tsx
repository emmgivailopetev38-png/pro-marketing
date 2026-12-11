"use client";

import { useState } from "react";
import { ZAPITVANIA } from "./danni";
import { BalonAi, Glava, Primerno } from "./obshto";
import st from "./ekrani.module.css";

/* GRIT Academy: запитване, AI отговор от фактите на курса, разговор, записан. */

const ETAPI = ["Запитване", "AI отговор", "Разговор", "Записан"];
const DEISTVIA = ["🤖 AI отговори", "Запиши разговор", "Маркирай като записан"];

export function EkranAkademia() {
  const [etap, setEtap] = useState<Record<string, number>>({});
  return (
    <div>
      <Glava ikona="🎓" ime="GRIT Academy" zaKogo="ти" ai />
      <p className={st.ekranTekst}>
        „Основи на бръснарството“, курс от нула. Следващият випуск е от 11 януари 2027: 5 седмици по 4 часа на ден, групи до 6 души, практика с реални клиенти, диплома, призната от МОН.
      </p>
      <ul className={st.karti}>
        {ZAPITVANIA.map((z) => {
          const e = etap[z.id] ?? 0;
          return (
            <li key={z.id} className={st.kartaRed}>
              <div className={st.kartaGore}>
                <b>„{z.kakvo}“</b> <Primerno />
              </div>
              <ol className={st.etapi} aria-label="Етап">
                {ETAPI.map((x, i) => (
                  <li key={x} className={i <= e ? st.etapGotov : ""}>
                    {i <= e ? "✓ " : ""}
                    {x}
                  </li>
                ))}
              </ol>
              {e >= 1 && <BalonAi>{z.otgovor}</BalonAi>}
              {e < 3 ? (
                <button type="button" className={st.btn} onClick={() => setEtap((o) => ({ ...o, [z.id]: e + 1 }))}>
                  {DEISTVIA[e]}
                </button>
              ) : (
                <p className={st.potvardeno}>✓ Записан за випуска от 11 януари 2027</p>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

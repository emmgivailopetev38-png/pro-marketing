"use client";

import type { Sabitie } from "./danni";
import st from "./zayavki.module.css";

/** Лентата „Какво стана“: час, кой го свърши (AI агентът или човек) и какво. Най-новото е отгоре. */
export function Lenta({
  sabitia,
  prazno,
  kratka,
}: {
  sabitia: Sabitie[];
  prazno: string;
  kratka?: number;
}) {
  const redove = [...sabitia].reverse().slice(0, kratka ?? sabitia.length);
  return (
    <section
      className={st.lenta2}
      aria-labelledby={kratka ? "lenta-k" : "lenta-z"}
    >
      <h4 id={kratka ? "lenta-k" : "lenta-z"} className={st.lentaZ}>
        Какво стана
      </h4>
      <ol className={st.lentaRedove} role="log" aria-live="polite">
        {redove.length === 0 ? (
          <li className={st.lentaPrazno}>{prazno}</li>
        ) : null}
        {redove.map((x) => (
          <li key={x.id} className={st.lentaRed}>
            <span className={st.lentaChas}>{x.chas}</span>
            <span className={st.lentaKoi} data-koi={x.koi}>
              {x.koi === "ai" ? "✦ AI агентът" : "човек"}
            </span>
            <span className={st.lentaTekst}>{x.tekst}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

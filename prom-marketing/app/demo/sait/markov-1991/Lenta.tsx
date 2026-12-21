"use client";

import Link from "next/link";
import st from "./osnova.module.css";
import { setAi, useKolichka } from "./sklad";

/** Нашата лента най-отгоре: отделна от сайта им. Ключът показва къде работи AI в новия сайт. */
export function Lenta() {
  const { ai } = useKolichka();
  return (
    <div className={st.lenta}>
      <span>
        <b>Концепция за новия сайт на Марков 1991</b> · ProMarketing
      </span>
      <Link className={st.lentaLink} href="/demo/sait/markov-1991/analiz">
        Виж анализа
      </Link>
      <button type="button" className={st.aiKluch} aria-pressed={ai} onClick={() => setAi(!ai)}>
        <span className={st.aiKluchTochka} aria-hidden="true" />
        {ai ? "Скрий AI функциите" : "👁 Покажи AI функциите"}
      </button>
    </div>
  );
}

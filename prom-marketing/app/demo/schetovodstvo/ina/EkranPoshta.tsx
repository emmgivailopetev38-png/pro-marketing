"use client";

import { useState } from "react";
import { IMEILI, firma, papki, type FirmaId } from "./danni";
import st from "./sistema.module.css";

/* Пощата, подредена по фирми: какво иска всеки и готова чернова в нейния стил. */

export default function EkranPoshta() {
  const [papka, setPapka] = useState<FirmaId | "drugi" | "vsichki">("vsichki");
  const [otvoreno, setOtvoreno] = useState<string>("m1");
  const [chernovi, setChernovi] = useState<string[]>([]);
  const spisak = IMEILI.filter((m) => papka === "vsichki" || m.firma === papka);
  const m = IMEILI.find((x) => x.id === otvoreno) ?? null;
  const sChernova = IMEILI.filter((x) => x.chernova).length;
  const svarsheni = IMEILI.filter((x) => x.svarshil).length;

  return (
    <div className={st.ekran}>
      <p className={st.ekranUvod}>
        {IMEILI.length} нови писма от сутринта. AI ги сложи по фирми. За {sChernova} има готов отговор, {svarsheni} е свършил сам.
      </p>
      <div className={st.papki} role="group" aria-label="Папки по фирми">
        <button type="button" aria-pressed={papka === "vsichki"} onClick={() => setPapka("vsichki")}>
          Всички <span>{IMEILI.length}</span>
        </button>
        {papki().map((p) => (
          <button key={p.id} type="button" aria-pressed={papka === p.id} onClick={() => setPapka(p.id)}>
            📁 {p.ime} <span>{p.broi}</span>
          </button>
        ))}
      </div>
      <div className={st.poshtaMrezha}>
        <ul className={st.pisma}>
          {spisak.map((x) => (
            <li key={x.id}>
              <button
                type="button"
                className={st.pismoRed}
                aria-pressed={otvoreno === x.id}
                onClick={() => setOtvoreno(x.id)}
              >
                <span className={st.pismoGorno}>
                  <b>{x.firma === "drugi" ? "Други" : firma(x.firma).kratko}</b>
                  <span>{x.chas}</span>
                </span>
                <span className={st.pismoTema}>{x.tema}</span>
                <span className={st.pismoEtiket}>
                  {x.chernova ? (chernovi.includes(x.id) ? "✓ в черновите" : "✍ отговор готов") : "✓ свършено"}
                </span>
              </button>
            </li>
          ))}
        </ul>
        {m ? (
          <div className={st.pismoDetail} aria-live="polite">
            <p className={st.malkoGore}>Какво иска</p>
            <p className={st.iska}>{m.iska}</p>
            {m.chernova ? (
              <>
                <p className={st.malkoGore}>Отговор в твоя стил · чернова</p>
                <pre className={st.chernova}>{m.chernova}</pre>
                {chernovi.includes(m.id) ? (
                  <p className={st.snimaiGotovo}>В черновите ✓ Пращаш го ти, когато прецениш.</p>
                ) : (
                  <button type="button" className={st.btnGlavenMalak} onClick={() => setChernovi([...chernovi, m.id])}>
                    Сложи в черновите
                  </button>
                )}
              </>
            ) : (
              <p className={st.snimaiGotovo}>{m.svarshil}</p>
            )}
          </div>
        ) : null}
      </div>
      <p className={st.malko}>AI учи стила ти от писмата, които вече си писала. Отговорите ги пращаш ти.</p>
    </div>
  );
}

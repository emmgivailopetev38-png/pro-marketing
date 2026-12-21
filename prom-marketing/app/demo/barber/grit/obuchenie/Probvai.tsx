"use client";

import { useState } from "react";
import { ZADACHI } from "./programa";
import st from "./obuchenie.module.css";

/* „Пробвай какво ще можеш“: избираш задача, виждаш какво пишеш и примерния резултат.
   Всичко е локално, написано предварително. Няма заявки. */

export function Probvai() {
  const [ix, setIx] = useState(0);
  const [pokaz, setPokaz] = useState(false);
  const [v, setV] = useState<Record<string, string>>({ m: "Мартин", k: "Ники", b: "Наско Милев" });
  const z = ZADACHI[ix];

  return (
    <section className={`${st.obvivka} ${st.blok}`} aria-labelledby="prob-h">
      <h2 id="prob-h" className={`${st.disp} ${st.blokH}`}>Пробвай какво ще можеш</h2>
      <p className={st.blokP}>Избери задача от работата на GRIT. Виждаш какво пишеш на Claude и какво излиза. Примерите са написани предварително.</p>

      <div className={st.probvai}>
        <div className={st.tabove} role="group" aria-label="Задачи">
          {ZADACHI.map((t, i) => (
            <button
              key={t.id}
              type="button"
              aria-pressed={i === ix}
              onClick={() => {
                setIx(i);
                setPokaz(false);
              }}
            >
              {t.ime}
            </button>
          ))}
        </div>

        <div className={st.probTelo}>
          <div style={{ display: "grid", gap: 14 }}>
            {z.poleta.map((p) => (
              <label key={p.id} className={st.pole}>
                {p.label}
                {p.tip === "select" ? (
                  <select value={v[p.id]} onChange={(e) => setV({ ...v, [p.id]: e.target.value })}>
                    {p.opcii?.map((o) => (
                      <option key={o} value={o}>
                        {o}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input type="text" value={v[p.id]} maxLength={30} onChange={(e) => setV({ ...v, [p.id]: e.target.value })} />
                )}
              </label>
            ))}
            <div>
              <p className={st.etik}>Това пишеш на Claude</p>
              <div className={st.kutiya}>{z.promt(v)}</div>
            </div>
            <button type="button" className={`${st.btn} ${st.btnR}`} onClick={() => setPokaz(!pokaz)} aria-expanded={pokaz}>
              {pokaz ? "Скрий резултата" : "▶ Покажи какво излиза"}
            </button>
          </div>

          <div aria-live="polite">
            {pokaz ? (
              <div>
                <span className={st.znak}>🤖 примерно</span>
                <div className={`${st.kutiya} ${st.res}`}>{z.rezultat(v)}</div>
                <p className={st.belj} style={{ marginTop: 10 }}>{z.belezhka}</p>
              </div>
            ) : (
              <p className={st.belj}>Натисни бутона и резултатът се показва тук.</p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

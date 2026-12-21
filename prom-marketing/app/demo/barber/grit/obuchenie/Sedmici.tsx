"use client";

import { useRef, useState } from "react";
import type { CSSProperties } from "react";
import { SEDMICI } from "./programa";
import st from "./obuchenie.module.css";

/* Времевата линия на 8-те седмици + лентата на напредъка. Натискаш седмица и се отваря. */

export function Sedmici() {
  const [sel, setSel] = useState(1);
  const bt = useRef<Record<number, HTMLButtonElement | null>>({});

  const izbor = (n: number) => {
    setSel(n);
    if (window.matchMedia("(max-width: 899px)").matches) {
      requestAnimationFrame(() => bt.current[n]?.scrollIntoView({ block: "nearest" }));
    }
  };

  return (
    <section id="sedmici" className={`${st.obvivka} ${st.blok}`} aria-labelledby="sedm-h">
      <h2 id="sedm-h" className={`${st.disp} ${st.blokH}`}>8 седмици. Натисни седмица.</h2>
      <p className={st.blokP}>Всяка седмица има тема, неща, които научаваш, и нещо, което излиза готово в GRIT.</p>

      <div className={st.napr}>
        <div className={st.naprG}>
          <b className={st.disp}>Седмица 1 → 8</b>
          <span aria-live="polite">Към седмица {sel} в GRIT: {sel} от 8 готови неща</span>
        </div>
        <div className={st.naprL} aria-hidden="true">
          <span style={{ width: `${(sel / 8) * 100}%` }} />
        </div>
        <ul className={st.chipove} aria-label="Какво се натрупва в GRIT">
          {SEDMICI.map((s) => (
            <li key={s.n} className={`${st.chip} ${s.n <= sel ? st.chipOn : ""}`}>
              <i>{s.n}</i>
              <span>{s.gotovoKratko}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className={st.vremeObv}>
        <div className={st.liniya} aria-hidden="true">
          <span style={{ width: `${((sel - 1) / 7) * 100}%` }} />
        </div>
        <ol className={st.vreme}>
          {SEDMICI.map((s) => {
            const akt = s.n === sel;
            return (
              <li
                key={s.n}
                className={`${st.vk} ${akt ? st.aktivna : ""} ${s.n < sel ? st.gotova : ""}`}
                style={{ "--n": s.n } as CSSProperties}
              >
                <button
                  type="button"
                  ref={(el) => {
                    bt.current[s.n] = el;
                  }}
                  aria-expanded={akt}
                  aria-controls="sedm-panel"
                  onClick={() => izbor(s.n)}
                >
                  <span className={st.vazel}>{s.n}</span>
                  <span className={st.vtekst}>
                    <small>Седмица {s.n}</small>
                    <b>{s.kratko}</b>
                  </span>
                </button>
                {akt && (
                  <div id="sedm-panel" className={st.panel} role="region" aria-label={`Седмица ${s.n}: ${s.tema}`}>
                    <h3 className={`${st.disp} ${st.panelH}`}>
                      Седмица {s.n} · {s.tema}
                    </h3>
                    <div className={st.panelK}>
                      <div>
                        <p className={st.etik}>Какво научаваш</p>
                        <ul className={st.nauch}>
                          {s.nauchavash.map((t) => (
                            <li key={t}>{t}</li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <div className={st.gotovoK}>
                          <p className={st.etik}>Какво излиза готово в GRIT</p>
                          {s.gotovo}
                        </div>
                        <p className={st.etik}>Инструментите</p>
                        <ul className={st.instr}>
                          {s.instrumenti.map((t) => (
                            <li key={t}>{t}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

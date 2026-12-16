"use client";

import { useEffect, useRef, useState } from "react";
import st from "./hotel.module.css";
import { HVANATA_GRESHKA, OBAZHDANIYA, PRAVILA, efekt, marshrut, otchet, type Pravila, type PraviloId } from "./danni";
import { maloDvizhenie } from "./obshti";

/* „Вие решавате кога предава на човек“: 3 превключвателя. Всеки сменя ред в отчета в 8:00,
   защото отчетът се смята от OBAZHDANIYA + правилата (danni.ts). */

export function Pravilata({ p, smeni }: { p: Pravila; smeni: (id: PraviloId) => void }) {
  return (
    <div className={st.pravila}>
      <h3 className={st.h3}>Вие решавате кога предава на човек</h3>
      <ul className={st.pravilaSpisak}>
        {PRAVILA.map((x) => (
          <li key={x.id}>
            <button type="button" role="switch" aria-checked={p[x.id]} className={st.prekluchvatel} onClick={() => smeni(x.id)}>
              <span className={p[x.id] ? st.klyuchVkl : st.klyuchIzkl} aria-hidden="true">
                <span />
              </span>
              <span className={st.praviloIme}>{x.ime}</span>
            </button>
            <p className={st.praviloEfekt}>
              <span>В отчета в 8:00:</span> {efekt(x.id, p)}
            </p>
          </li>
        ))}
      </ul>
      <p className={st.hvanato}>
        <b>Хваната грешка.</b> {HVANATA_GRESHKA}
      </p>
    </div>
  );
}

export function Otchet({ p }: { p: Pravila }) {
  const kutia = useRef<HTMLDivElement>(null);
  const [vidyan, setVidyan] = useState(false);
  const [pishe, setPishe] = useState(true);
  const redove = otchet(p);

  useEffect(() => {
    const el = kutia.current;
    if (!el) return;
    if (maloDvizhenie() || typeof IntersectionObserver === "undefined") {
      const t = setTimeout(() => {
        setVidyan(true);
        setPishe(false);
      }, 0);
      return () => clearTimeout(t);
    }
    let t: ReturnType<typeof setTimeout> | undefined;
    const nabl = new IntersectionObserver(
      (z) => {
        if (!z.some((x) => x.isIntersecting)) return;
        nabl.disconnect();
        setVidyan(true);
        t = setTimeout(() => setPishe(false), 1200);
      },
      { threshold: 0.35 },
    );
    nabl.observe(el);
    return () => {
      nabl.disconnect();
      if (t) clearTimeout(t);
    };
  }, []);

  return (
    <div className={st.otchetMrezha}>
      <div ref={kutia} className={st.viber}>
        <div className={st.viberLenta}>
          <span className={st.viberAvatar} aria-hidden="true">
            AI
          </span>
          <span>
            <b>AI рецепция</b>
            <small>Viber · до управителя · 08:00</small>
          </span>
        </div>
        <div className={st.viberTyalo} aria-live="polite">
          {!vidyan || pishe ? (
            <div className={st.pishe} aria-label="Пише…">
              <span />
              <span />
              <span />
            </div>
          ) : (
            <div className={st.viberSab}>
              {redove.map((r) => (
                <p key={r}>{r}</p>
              ))}
              <p className={st.gotovo}>Готово за деня ✓</p>
              <span className={st.viberChas}>08:00 ✓✓</span>
            </div>
          )}
        </div>
        <p className={st.primernoRed}>
          <span className={st.primerno}>примерно</span> Числата са примерни. Сменете правилата в „Как се учи“ и отчетът се сменя.
        </p>
      </div>

      <details className={st.noshta}>
        <summary>Вижте всичките {OBAZHDANIYA.length} обаждания от нощта</summary>
        <ul>
          {OBAZHDANIYA.map((o) => (
            <li key={o.chas}>
              <span className={st.noshtaChas}>{o.chas}</span>
              <span>
                {o.opis} <em>→ {marshrut(o, p).tekst}</em>
              </span>
            </li>
          ))}
        </ul>
      </details>
    </div>
  );
}

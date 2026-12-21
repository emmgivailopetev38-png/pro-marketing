"use client";

import { forwardRef, useEffect, useMemo, useRef } from "react";
import type { Lice } from "@/lib/demo-firma/tipove";
import { useNamalenoDvizhenie, useStsena } from "./hooks";
import { Glava } from "./obshto";
import st from "./stil";

/* Голямото „уау“: едно натискане пуска разговора, после се появява готовият резултат.
   Еднакво за трите лица, разликата е само в данните. */

type Props = {
  lice: Lice;
  firma: string;
  grad: string;
  dnes: Date;
  veche: boolean;
  priKraj: () => void;
};

export const Uau = forwardRef<HTMLButtonElement, Props>(function Uau({ lice, firma, grad, dnes, veche, priKraj }, butonRef) {
  const u = lice.uau;
  const sabitiya = useMemo(() => u.sabitiya(firma, grad), [u, firma, grad]);
  const pauzi = useMemo(() => sabitiya.map((s) => s.pauza ?? 900), [sabitiya]);
  const s = useStsena(pauzi, veche, priKraj);
  const namaleno = useNamalenoDvizhenie();
  const chat = useRef<HTMLDivElement>(null);
  const rezultat = useRef<HTMLDivElement>(null);
  const sledvashto = s.teche ? sabitiya[s.n] : undefined;

  useEffect(() => {
    const el = chat.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [s.n, s.teche]);

  const pusnato = useRef(false);
  useEffect(() => {
    if (s.gotovo && pusnato.current) {
      pusnato.current = false;
      rezultat.current?.scrollIntoView({ block: "nearest", behavior: namaleno ? "auto" : "smooth" });
    }
  }, [s.gotovo, namaleno]);
  const pusni = () => {
    pusnato.current = true;
    s.pusni();
  };

  return (
    <section className={st.sekciya} id="uau" aria-labelledby="uau-z">
      <Glava nomer={2} zaKogo={u.zaKogo} id="uau-z" zaglavie={u.zaglavie} />
      <p className={st.uvod}>{u.uvod}</p>
      <div className={st.butoni}>
        <button
          ref={butonRef}
          type="button"
          className={st.btnGlaven}
          onClick={pusni}
          disabled={s.teche}
          aria-disabled={s.teche}
        >
          {s.gotovo && s.n > 0 ? "⟲ Пусни отново" : "▶ Пусни"}
        </button>
        {s.teche && (
          <button type="button" className={st.btnVtori} onClick={s.pokaziKraya}>
            Покажи края
          </button>
        )}
      </div>

      <div className={st.uauMreja}>
        <div className={st.chatProzorec}>
          <p className={st.chatGlava}>
            <span>{u.kanal}</span>
            <span className={st.aiZnachka}>🤖 AI асистент</span>
          </p>
          <div className={st.chatSabitiya} ref={chat}>
            {s.n === 0 && !s.teche && <p className={st.prazno}>Натиснете „▶ Пусни“.</p>}
            {sabitiya.slice(0, s.n).map((e, i) => (
              <div key={i} className={`${st.balon} ${e.ot === "ai" ? st.balonAi : st.balonKlient} ${st.novRed}`}>
                <p>{e.tekst}</p>
                <span className={st.chasBalon}>{e.chas}</span>
              </div>
            ))}
            {sledvashto?.ot === "ai" && <p className={st.pishe}>🤖 AI пише…</p>}
          </div>
        </div>

        <div className={st.rezultat} ref={rezultat} aria-live="polite">
          <p className={st.rezultatZaglavie}>{u.rezultatZaglavie}</p>
          {s.gotovo && s.n > 0 ? (
            <div className={st.novRed}>
              <dl className={st.poleta}>
                {u.rezultat(dnes, grad).map((p) => (
                  <div key={p.ime}>
                    <dt>{p.ime}</dt>
                    <dd className={p.mono ? st.mono : undefined}>{p.stoinost}</dd>
                  </div>
                ))}
              </dl>
              <p className={st.status}>Статус: {u.status}</p>
            </div>
          ) : (
            <p className={st.prazno}>Тук се появява резултатът.</p>
          )}
        </div>
      </div>
      <p className={st.belezhka}>{u.belezhka}</p>
    </section>
  );
});

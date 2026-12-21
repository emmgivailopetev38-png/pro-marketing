"use client";

import { useEffect, useState } from "react";
import st from "./hotel.module.css";
import { PRIMER, PRIMER_KARTA } from "./danni";
import { maloDvizhenie } from "./obshti";

/* Примерният разговор в 23:40: балончетата излизат едно по едно (2–4 s), без звук.
   ⏸ и „Покажи целия“ от първата секунда. Накрая картата, която получава рецепцията. */

function zabavyane(tekst: string) {
  return Math.min(4000, Math.max(2000, 1200 + tekst.length * 22));
}

export function Primer({ avtomatichno = false }: { avtomatichno?: boolean }) {
  const [pokazani, setPokazani] = useState(() => (avtomatichno ? (maloDvizhenie() ? PRIMER.length : 1) : 0));
  const [pauza, setPauza] = useState(false);
  const gotovo = pokazani >= PRIMER.length;
  const tece = pokazani > 0 && !gotovo && !pauza;

  useEffect(() => {
    if (!tece) return;
    const t = setTimeout(() => setPokazani((n) => n + 1), zabavyane(PRIMER[pokazani - 1].tekst));
    return () => clearTimeout(t);
  }, [tece, pokazani]);

  function pusni() {
    setPauza(false);
    setPokazani(maloDvizhenie() ? PRIMER.length : 1);
  }

  return (
    <div className={st.primer}>
      <div className={st.prozorecLenta}>
        <span>📞 Входящо обаждане · 23:40</span>
        <span className={st.znachki}>
          <span className={st.znachka}>Примерен разговор</span>
          <span className={st.znachkaAi}>🤖 AI глас</span>
        </span>
      </div>

      {pokazani === 0 ? (
        <div className={st.primerStart}>
          <p>Гост звъни късно вечер, докато рецепцията е заета с друг гост.</p>
          <button type="button" className={`${st.btn} ${st.btnTamen}`} onClick={pusni}>
            ▶ Пример: обаждане в 23:40
          </button>
        </div>
      ) : (
        <>
          <ol className={st.balonche} aria-live="polite">
            {PRIMER.slice(0, pokazani).map((r, i) => (
              <li key={i} className={r.ot === "ai" ? st.balAi : st.balGost}>
                <span className={st.balKoi}>{r.ot === "ai" ? "🤖 Асистентът" : "Гост"}</span>
                {r.tekst}
              </li>
            ))}
            {tece && (
              <li className={st.pishe} aria-hidden="true">
                <span />
                <span />
                <span />
              </li>
            )}
          </ol>
          {!gotovo && (
            <div className={st.redButoni}>
              <button type="button" className={`${st.btn} ${st.btnMalak}`} onClick={() => setPauza((p) => !p)}>
                {pauza ? "▶ Продължи" : "⏸ Пауза"}
              </button>
              <button type="button" className={`${st.btn} ${st.btnMalak}`} onClick={() => setPokazani(PRIMER.length)}>
                Покажи целия
              </button>
            </div>
          )}
          {gotovo && (
            <>
              <PrimerKarta />
              <button type="button" className={`${st.btn} ${st.btnMalak}`} onClick={pusni}>
                ⟲ Пусни отначало
              </button>
            </>
          )}
        </>
      )}
    </div>
  );
}

function PrimerKarta() {
  return (
    <div className={st.karta}>
      <p className={st.kartaNad}>Това получава рецепцията</p>
      <div className={st.kartaTyalo}>
        <p className={st.kartaZagl}>
          📩 Ново запитване · 23:41 <span className={st.primerno}>примерно</span>
        </p>
        <dl className={st.kartaRedove}>
          {PRIMER_KARTA.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      </div>
      <p className={st.kartaBelezhka}>Във Viber или имейл, до 10 секунди след края на разговора.</p>
    </div>
  );
}

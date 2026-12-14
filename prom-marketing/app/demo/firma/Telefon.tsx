"use client";

import type { RedOtchet } from "@/lib/demo-firma/tipove";
import { useReveal } from "./hooks";
import st from "./stil";

/* Телефонът с отчета в 8:00. Образецът е сутрешният отчет на системата ни за
   фирмата за рециклиране: заглавие с фирмата и датата, после редове с емоджи. */

export function Telefon({ firma, datum, redove }: { firma: string; datum: string | null; redove: RedOtchet[] }) {
  const r = useReveal(redove.length);
  return (
    <figure className={st.telefon} aria-label={`Сутрешният отчет на ${firma}, примерни данни`}>
      <div className={st.telefonGlava}>
        <span className={st.avatar} aria-hidden>
          🤖
        </span>
        <span>
          <b>Сутрешен отчет</b>
          <small>AI асистент · 8:00</small>
        </span>
      </div>
      <div className={st.telefonEkran}>
        <div className={st.otchetBalon}>
          <p className={st.otchetZaglavie}>
            {firma}
            {datum ? ` · ${datum}` : ""} · 8:00
          </p>
          <ul className={st.otchetRedove} aria-live="polite">
            {redove.slice(0, r.n).map((red) => (
              <li key={red.tekst} className={st.novRed}>
                <span aria-hidden>{red.ikona}</span> {red.tekst}
              </li>
            ))}
          </ul>
          {r.pishe && <p className={st.pishe}>пише…</p>}
          <span className={st.chasBalon}>8:00 ✓✓</span>
        </div>
      </div>
      <figcaption className={st.primerno}>Примерни данни. Така ще изглежда с Вашите.</figcaption>
    </figure>
  );
}

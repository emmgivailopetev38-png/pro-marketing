"use client";

import { useState } from "react";
import { SADARZHANIE } from "./danni";
import { Ai, BalonAi, Glava } from "./obshto";
import st from "./ekrani.module.css";

/* Съдържанието: AI календар за Instagram за седмицата. Всяко AI съдържание носи етикет. */

export function EkranSadarzhanie() {
  const [izbran, setIzbran] = useState(0);
  const [odobreni, setOdobreni] = useState<number[]>([]);
  const s = SADARZHANIE[izbran];
  const odobren = odobreni.includes(izbran);
  return (
    <div>
      <Glava ikona="📣" ime="Съдържанието" zaKogo="ти" ai />
      <p className={st.ekranTekst}>
        Седмицата в Instagram, готова за одобрение. Одобрени: {odobreni.length} от {SADARZHANIE.length}. Текстовете са примерни.
      </p>
      <div className={st.sedmitsa} role="group" aria-label="Дни от седмицата">
        {SADARZHANIE.map((d, i) => (
          <button
            key={d.den}
            type="button"
            className={`${st.denBtn} ${i === izbran ? st.tabAktiven : ""} ${odobreni.includes(i) ? st.denOdobren : ""}`}
            aria-pressed={i === izbran}
            onClick={() => setIzbran(i)}
          >
            <span>{d.ikona}</span>
            <b>{d.den}</b>
            {odobreni.includes(i) && <i>✓</i>}
          </button>
        ))}
      </div>
      <article className={st.kutia}>
        <h4 className={st.kutiaZ}>
          {s.ikona} {s.ime}
        </h4>
        <BalonAi kdo="🤖 AI · чернова за поста">
          {s.tekst}
          <span className={st.etiketAi}>
            <Ai /> Генерирано с AI
          </span>
        </BalonAi>
        <button
          type="button"
          className={st.btn}
          onClick={() => setOdobreni((o) => (o.includes(izbran) ? o.filter((x) => x !== izbran) : [...o, izbran]))}
        >
          {odobren ? "✓ Одобрен. Натисни, за да го върнеш" : "Одобрявам този пост"}
        </button>
      </article>
    </div>
  );
}

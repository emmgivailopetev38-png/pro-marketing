"use client";

import { FAKTURI_KANTORA, evro, firma, sborFakturi } from "./danni";
import type { Sistema } from "./obshti";
import st from "./sistema.module.css";

/* Фактурите на кантората към нейните фирми: на 1-во число са готови сами. Ина натиска „Одобри“. */

export default function EkranFakturi({ s }: { s: Sistema }) {
  const zaProverka = FAKTURI_KANTORA.filter((f) => f.dobaveno).length;
  return (
    <div className={st.ekran}>
      <p className={st.ekranUvod}>
        На 1-во число AI е издал {FAKTURI_KANTORA.length} фактури за ноември, по една на всяка твоя фирма. Общо{" "}
        {evro(sborFakturi())}, примерно.
      </p>
      <div className={st.redButoni} aria-live="polite">
        {s.fakturiOdobreni ? (
          <p className={st.snimaiGotovo} role="status">
            Одобрени ✓ {FAKTURI_KANTORA.length} фактури са издадени и пратени на фирмите по имейл.
          </p>
        ) : (
          <>
            <span className={`${st.pill} ${st.pill_chaka}`}>
              {FAKTURI_KANTORA.length} чакат твоето ✓ · {zaProverka} с бележка
            </span>
            <button type="button" className={st.btnGlavenMalak} onClick={() => s.setFakturiOdobreni(true)}>
              Одобри всички
            </button>
          </>
        )}
      </div>
      <ul className={st.fakturi}>
        {FAKTURI_KANTORA.map((f, i) => (
          <li key={f.firma} className={f.dobaveno ? st.fakturaBelezhka : undefined}>
            <span className={st.fakturaNomer}>№ {String(1201 + i).padStart(10, "0")}</span>
            <b>{firma(f.firma).kratko}</b>
            <span className={st.suma}>{evro(f.suma)}</span>
            <span className={`${st.pill} ${s.fakturiOdobreni ? st.pill_vavedeno : st.pill_chaka}`}>
              {s.fakturiOdobreni ? "Издадена ✓" : "Готова"}
            </span>
            {f.dobaveno ? <span className={st.fakturaZashto}>⚠ {f.dobaveno}</span> : null}
          </li>
        ))}
      </ul>
      <p className={st.malko}>Фирмите и сумите са примерни. В твоята система са твоите фирми и твоите цени.</p>
    </div>
  );
}

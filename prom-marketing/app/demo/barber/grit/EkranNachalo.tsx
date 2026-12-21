"use client";

import { MODULI } from "./danni";
import type { Grit } from "./useGrit";
import st from "./ekrani.module.css";

export function EkranNachalo({ g }: { g: Grit }) {
  return (
    <div className={st.nachalo}>
      <p className={st.nadzaglavie}>Един ден в GRIT с AI · примерно</p>
      <h3 className={st.nachaloZ}>Вечер AI отговаря на клиентите. В 8:00 получаваш отчета за вчера.</h3>
      <p className={st.ekranTekst}>
        Водачът минава през 6 стъпки, като започва с най-силната. Менюто отваря всеки от 10-те модула.
      </p>
      <button type="button" className={st.btnGolyam} onClick={() => g.otvori("recepcionist")}>
        ▶ Пусни AI рецепциониста
      </button>
      <div className={st.plochki}>
        {MODULI.map((m) => (
          <button key={m.id} type="button" className={st.plochka} onClick={() => g.otvori(m.id)}>
            <span className={st.plochkaIkona}>{m.ikona}</span>
            <b>{m.ime}</b>
            <small>{m.zaKogo}</small>
          </button>
        ))}
      </div>
    </div>
  );
}

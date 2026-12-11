"use client";

import { IZCHAKVANE, OTKAZ } from "./danni";
import { Grafik, GrafikTabs } from "./Grafik";
import { BalonAi, Glava, Primerno } from "./obshto";
import { chasTekst, majstorPo, salonNaMajstor } from "./sastoyanie";
import type { Grit } from "./useGrit";
import st from "./ekrani.module.css";

/* Графикът на двата салона и листът за изчакване: освободи се час,
   AI пише на първия чакащ и часът се записва. */

export function EkranGrafik({ g }: { g: Grit }) {
  const m = majstorPo(OTKAZ.majstor);
  const chas = chasTekst(OTKAZ.chas);
  const salon = salonNaMajstor(OTKAZ.majstor).ime;
  const pyrvi = IZCHAKVANE[0];
  return (
    <div>
      <Glava ikona="📅" ime="Графикът · 2 салона · 7 майстори" zaKogo="рецепцията · мениджърът" ai />
      <GrafikTabs g={g} dni />
      <Grafik g={g} podrobno />
      <section className={st.kutia} aria-label="Лист за изчакване">
        <h4 className={st.kutiaZ}>
          Лист за изчакване <Primerno />
        </h4>
        <ul className={st.spisak}>
          {IZCHAKVANE.map((c, i) => (
            <li key={c.id}>
              <b>{c.ime}</b>
              <span>{c.iska}</span>
              {i === 0 && g.izchakvane === 1 && <em className={st.znak}>🤖 пише му</em>}
              {i === 0 && g.izchakvane === 2 && <em className={`${st.znak} ${st.znakOk}`}>записан ✓</em>}
            </li>
          ))}
        </ul>

        {g.izchakvane === 0 && (
          <button type="button" className={st.btn} onClick={g.otkaz}>
            Клиент отказва часа в {chas} при {m.kratko}
          </button>
        )}
        {g.izchakvane >= 1 && (
          <>
            <p className={st.ekranTekst}>
              Часът в {chas} при {m.kratko} се освободи. Виж го светнал в графика, {salon}, сряда.
            </p>
            <BalonAi>
              Здравей, Мартин! Аз съм AI асистентът на GRIT 🤖. Освободи се час утре в {chas} при {m.kratko} в {salon}. Идваш ли?
            </BalonAi>
          </>
        )}
        {g.izchakvane === 1 && (
          <button type="button" className={st.btn} onClick={g.otgovoriMartin}>
            Мартин отговаря „Да, идвам“
          </button>
        )}
        {g.izchakvane === 2 && (
          <p className={st.potvardeno} role="status">
            ✓ {pyrvi.ime} е записан за {chas} при {m.kratko}. Нито един стол не остана празен.
          </p>
        )}
      </section>
    </div>
  );
}

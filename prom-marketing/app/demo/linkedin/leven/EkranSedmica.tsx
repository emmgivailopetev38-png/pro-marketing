"use client";

import { CHAS_PUBLIKUVANE, DNES_INDEX, fmt, pub, slotoveZa } from "./danni";
import type { Mashina } from "./useMashina";
import st from "./ekrani.module.css";

/* Седмицата: публикациите по дни. Ритъмът (3, 5 или 7 на седмица) е
   настройката, която Левен сменя сам; отчетът се смята от същите дни. */

export function EkranSedmica({ m }: { m: Mashina }) {
  const sloti = slotoveZa(m.broi);
  const parvoBadeshto = sloti.find((s) => s.i > DNES_INDEX)?.i;
  const chakat = sloti.filter((s) => s.i > DNES_INDEX && !m.odobreniDni.includes(s.i) && !(m.odobrena && s.i === parvoBadeshto)).length;

  return (
    <div>
      <p className={st.ekranUvod}>Седмицата 14–20 декември. Днес е вторник.</p>
      <div className={st.nastroika}>
        <span id="ritam">Публикации на седмица (примерно, ти решаваш)</span>
        <div className={st.prevkl} role="group" aria-labelledby="ritam">
          {[3, 5, 7].map((b) => (
            <button
              key={b}
              type="button"
              className={`${st.prevklBtn} ${m.broi === b ? st.prevklAkt : ""}`}
              aria-pressed={m.broi === b}
              onClick={() => m.setBroi(b)}
            >
              {b}
            </button>
          ))}
        </div>
      </div>

      <div className={st.telIzvestie} role="status">
        <span aria-hidden="true">📲</span>
        <span>
          {chakat > 0 ? (
            <>
              <b>На телефона ти:</b> {chakat === 1 ? "1 публикация чака" : `${chakat} публикации чакат`} одобрение. Отваряш, четеш, натискаш „Одобри“.
            </>
          ) : (
            <>
              <b>Седмицата е готова ✓</b> Всичко е одобрено и излиза само в {CHAS_PUBLIKUVANE}.
            </>
          )}
        </span>
      </div>

      <ol className={st.dni}>
        {sloti.map((s) => {
          const tvoya = m.odobrena && m.post && s.i === parvoBadeshto;
          const p = tvoya && m.post ? m.post : pub(s.pubId);
          const minala = s.i <= DNES_INDEX;
          const odobren = tvoya || m.odobreniDni.includes(s.i);
          return (
            <li key={s.i} className={`${st.den} ${minala ? st.denMinal : ""}`}>
              <div className={st.denData}>
                <b>{s.den}</b>
                <span>
                  {s.data} · {CHAS_PUBLIKUVANE}
                </span>
              </div>
              <div className={st.denPost}>
                <span className={st.tema}>{p.posoka === "kuhni" ? "Кухни" : "Офиси"}</span>
                <span className={st.denKuka}>{p.kuka}</span>
                {tvoya ? <span className={st.dreben}>Твоята бележка от днес</span> : null}
              </div>
              <div className={st.denStatus}>
                {minala ? (
                  <span className={st.statusOk}>
                    Публикувана ✓<small>{fmt(s.pokazvania)} показвания · примерно</small>
                  </span>
                ) : odobren ? (
                  <span className={st.statusOk}>Одобрена ✓</span>
                ) : (
                  <button type="button" className={st.btnMalak} onClick={() => m.odobriDen(s.i)}>
                    Одобри
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ol>
      <p className={st.dreben}>
        Кухните и офисите са отделни теми. Системата ги смесва през седмицата и не пуска две еднакви една след друга.
      </p>
    </div>
  );
}

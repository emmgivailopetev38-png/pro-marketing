"use client";

import { izliza, izpraten, postove, saobshtenia } from "./danni";
import type { Mashina } from "./useMashina";
import st from "./ekrani.module.css";

/* Съобщенията от страницата: асистентът отговаря и казва, че е AI.
   Каквото не разбере, го предава на Ерик. Запитванията отиват в „Оферти“. */

export function EkranSaobshtenia({ m }: { m: Mashina }) {
  const ms = saobshtenia(m.biznes);
  const ps = postove(m.biznes);
  const sam = m.politika.otgovor === "samo";
  const predadeni = ms.filter((x) => x.predadeno).length;
  const zapitvania = ms.filter((x) => x.zapitvane).length;

  return (
    <div>
      <p className={st.ekranUvod}>Съобщенията от Facebook и Instagram за седмицата.</p>
      <div className={st.lentaBroiachi} role="status">
        <span>
          📩 Запитвания от съобщения: <b>{zapitvania}</b>
        </span>
        <span className={st.chaka}>🙋 {predadeni === 1 ? "1 съобщение предадено на теб" : `${predadeni} съобщения предадени на теб`}</span>
        <span>
          Отговорите: <b>{sam ? "минават сами" : "чакат теб"}</b>{" "}
          <button type="button" className={st.vrazka} onClick={() => m.otvori("pravila")}>
            смени
          </button>
        </span>
      </div>

      <ul className={st.saob}>
        {ms.map((x) => {
          const izprateno = izpraten(x, m.politika, m.izprateni);
          /* Източникът се показва само ако постът наистина е излязъл (както в отчета). */
          const izvor = x.izvor ? ps.find((p) => p.id === x.izvor && izliza(p, m.politika, m.odobreni)) : undefined;
          return (
            <li key={x.id} className={`${st.saobKarta} ${x.predadeno ? st.saobPredadeno : ""}`}>
              <p className={st.saobGlava}>
                <span className={st.saobAvatar} aria-hidden="true">
                  {x.ot.charAt(0)}
                </span>
                <span>
                  <b>{x.ot}</b>
                  <small>
                    {x.kanal} · {x.chas}
                  </small>
                </span>
              </p>
              <p className={st.balonVhod}>{x.vhod}</p>

              {x.otgovor ? (
                <div className={st.balonOtgovor}>
                  <span className={st.otgovorIme}>🤖 AI асистентът {izprateno ? "· изпратено ✓" : "· чернова"}</span>
                  {x.otgovor}
                  {!izprateno ? (
                    <div className={st.redBtn}>
                      <button type="button" className={st.btnMalak} onClick={() => m.izprati(x.id)}>
                        Изпрати
                      </button>
                    </div>
                  ) : null}
                </div>
              ) : null}

              {x.predadeno ? (
                <p className={st.predadeno}>
                  🙋 Предадено на теб. {x.predadeno}
                </p>
              ) : null}

              {!x.otgovor && !x.predadeno ? <p className={st.dreben}>Само харесване. Без отговор.</p> : null}

              {x.zapitvane ? (
                <p className={st.zapitvane}>
                  📩 Запитване: <b>{x.zapitvane}</b>
                  {izvor ? <small> · дойде от {izvor.tip === "post" ? "поста" : "сторито"} „{izvor.nadpis}“</small> : null}
                  {m.biznes === "remonti" && x.id === "r-m1" ? (
                    <button type="button" className={st.vrazka} onClick={() => m.otvori("oferti")}>
                      Направи оферта →
                    </button>
                  ) : null}
                </p>
              ) : null}
            </li>
          );
        })}
      </ul>
      <p className={st.dreben}>Имената и съобщенията са примерни. Цени асистентът не обещава в чата.</p>
    </div>
  );
}

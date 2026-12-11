"use client";

import { useState } from "react";
import { SAIT, type Dejnost } from "./danni";
import { IlEzero, IlStena, Primerno } from "./obshti";
import st from "./svilen.module.css";

/* Сайтът с двата входа: мокап на телефон. Натискаш вход → страницата на дейността.
   Кой вход е отворен идва от общото състояние на страницата (превключвателят). */

export function SaitSekcia({ dejnost, smeni }: { dejnost: Dejnost; smeni: (d: Dejnost) => void }) {
  const [otvorena, setOtvorena] = useState(false);
  const [ogled, setOgled] = useState(false);
  const s = SAIT[dejnost];

  const otvori = (d: Dejnost) => {
    smeni(d);
    setOtvorena(true);
    setOgled(false);
  };

  const nachalo = () => {
    setOtvorena(false);
    setOgled(false);
  };

  return (
    <section id="sait" className={`${st.sekcia} ${st.sekciaBjala}`} aria-labelledby="sait-z">
      <div className={`${st.obvivka} ${st.dveKoloni}`}>
        <div className={st.tekstKolona}>
          <h2 id="sait-z" className={st.h2}>
            Сайтът с два входа
          </h2>
          <div className={st.dnesSnas}>
            <p>
              <span>Днес</span> хората не разбират с какво се занимаваш.
            </p>
            <p>
              <span>С нас</span> разбират за 5 секунди.
            </p>
          </div>
          <p className={st.pod}>
            На началната страница стоят два ясни входа. Всяка дейност получава своя страница със снимките от обектите и форма за запитване.
          </p>
          <p className={st.podsetka}>Натисни един от входовете в телефона.</p>
        </div>

        <div className={st.telefon}>
          <div className={st.telefonEkran}>
            <div className={st.adres}>
              <span aria-hidden="true">🔒</span> ezeragradinised.com{otvorena ? (dejnost === "ezera" ? "/ezera-i-gradini" : "/podvizhni-steni") : ""}
            </div>

            {!otvorena ? (
              <div className={st.saitNachalo}>
                <p className={st.saitLogo}>Езера и градини – СЕД</p>
                <p className={st.saitPod}>Русе и района · <Primerno tekst="примерен екран" /></p>
                <p className={st.saitVapros}>Какво търсите?</p>
                <div className={st.vhodove}>
                  {(["ezera", "steni"] as const).map((d) => (
                    <button key={d} type="button" className={st.vhod} onClick={() => otvori(d)}>
                      {d === "ezera" ? <IlEzero className={st.vhodIl} /> : <IlStena className={st.vhodIl} />}
                      <span className={st.vhodIme}>{SAIT[d].vhod}</span>
                      <span className={st.vhodPod}>{SAIT[d].vhodPod}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className={st.saitStranica}>
                <button type="button" className={st.nazad} onClick={nachalo}>
                  ← Начало
                </button>
                {dejnost === "ezera" ? <IlEzero className={st.stranicaIl} /> : <IlStena className={st.stranicaIl} />}
                <p className={st.stranicaZ}>{s.zaglavie}</p>
                <ul className={st.uslugi}>
                  {s.uslugi.map((u) => (
                    <li key={u.ime}>
                      <b>{u.ime}</b>
                      <span>{u.pod}</span>
                    </li>
                  ))}
                </ul>
                <p className={st.snimkiEtiket}>Снимки от обектите ти</p>
                <div className={st.snimkiRed} aria-hidden="true">
                  <span>снимка</span>
                  <span>снимка</span>
                  <span>снимка</span>
                </div>
                <button type="button" className={`${st.btn} ${st.btnVoda} ${st.btnCyal}`} onClick={() => setOgled(true)}>
                  Поискай оглед
                </button>
                <p className={st.saitToast} aria-live="polite">
                  {ogled ? "Отваря се формата. Запитването идва при теб с име и телефон." : ""}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

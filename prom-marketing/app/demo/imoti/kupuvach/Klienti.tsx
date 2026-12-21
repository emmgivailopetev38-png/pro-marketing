"use client";

import { useState } from "react";
import { BROY } from "./vaprosi";
import st from "./klient.module.css";

const KLIENTI = [
  { ime: "Мария Иванова", ap: "ап. 12", broi: 50, status: "бриф готов ✓" },
  { ime: "Иван Петров", ap: "ап. 7", broi: 36, status: "спря на „Баня“" },
  { ime: "Стефан Колев", ap: "2 апартамента под наем", broi: 0, status: "поканен" },
];

const NAPOMNYANE =
  "Здравейте, Иван! Остава Ви съвсем малко: още 14 въпроса, от „Баня“ нататък. Влизате със същия линк и продължавате оттам, където спряхте: vhod.slanchev-kvartal.example/ap-7 (примерен линк). СЛЪНЧЕВ КВАРТАЛ";
const POKANA =
  "Здравейте! Подготвихме въпросите за Вашия апартамент на едно място. Отнема около 20 минути и може на части. Влизате от телефона с код: vhod.slanchev-kvartal.example/ap-12 (примерен линк). Благодарим! СЛЪНЧЕВ КВАРТАЛ";

export function Klienti() {
  const [napomni, setNapomni] = useState(false);
  const [pokana, setPokana] = useState(false);
  return (
    <section className={st.klienti} aria-labelledby="klienti-h">
      <h3 id="klienti-h" className={st.h3}>Клиентите във входа <span className={st.znachka}>примерно</span></h3>
      <ul className={st.klientiSpisak}>
        {KLIENTI.map((k) => (
          <li key={k.ime}>
            <div className={st.klientRed}>
              <div>
                <b>{k.ime}</b>
                <span className={st.sm}>{k.ap}</span>
              </div>
              <div className={st.klientDs}>
                <span>{k.broi}/{BROY} · {k.status}</span>
                <div className={st.prog} aria-hidden="true"><span style={{ width: `${(k.broi / BROY) * 100}%` }} /></div>
              </div>
              {k.ime === "Иван Петров" ? (
                <button type="button" className={`${st.btn} ${st.btnTih} ${st.btnMalak}`} aria-expanded={napomni} onClick={() => setNapomni(!napomni)}>
                  Напомни му
                </button>
              ) : null}
            </div>
            {k.ime === "Иван Петров" && napomni ? (
              <div className={st.viber}>
                <p className={st.viberZ}>💬 Съобщението, което получава Иван · макет, нищо не се изпраща</p>
                <p className={st.mehur}>{NAPOMNYANE}</p>
              </div>
            ) : null}
          </li>
        ))}
      </ul>
      <button type="button" className={`${st.btn} ${st.btnVtori}`} aria-expanded={pokana} onClick={() => setPokana(!pokana)}>
        📩 Покани клиент
      </button>
      {pokana ? (
        <div className={st.viber}>
          <p className={st.viberZ}>💬 Поканата във Viber · макет, нищо не се изпраща</p>
          <p className={st.mehur}>{POKANA}</p>
        </div>
      ) : null}
    </section>
  );
}

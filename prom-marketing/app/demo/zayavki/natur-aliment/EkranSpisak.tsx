"use client";

import { KATALOG, KLIENTI, cenaVid } from "./danni";
import type { Sistema } from "./tipove";
import st from "./zayavki.module.css";

/** Екран 1: вечерта търговците решават кой клиент е за посещение и кой за обаждане. */
export function EkranSpisak({ s }: { s: Sistema }) {
  const zaObazhdane = KLIENTI.filter((k) => s.agent[k.id]).length;
  const priTargovec = KLIENTI.length - zaObazhdane;
  const naPromo = KATALOG.filter((a) => s.promo[a.id].na);

  return (
    <div className={st.ekranTyalo}>
      <p className={st.ekranUvod}>
        Отбелязваш при кои клиенти ще мине търговец. На всички останали утре
        звъни агентът. Пробвай: смени някого и виж как се сменят обажданията,
        заявките и анализът.
      </p>
      <div className={st.dvoyno}>
        <div className={st.karta}>
          <h4 className={st.kartaGlava}>Списък за утре, вторник</h4>
          <ul className={st.spisak}>
            {KLIENTI.map((k) => {
              const naAgent = s.agent[k.id];
              return (
                <li
                  key={k.id}
                  className={st.spisakRed}
                  data-agent={naAgent ? "1" : undefined}
                >
                  <span className={st.spisakIme}>
                    <b>{k.ime}</b>
                    <span className={st.spisakMeta}>
                      последна заявка: {k.den}
                      {k.vZapisa ? (
                        <span className={st.vZapisa}>има запис</span>
                      ) : null}
                    </span>
                  </span>
                  <span className={st.izbor} role="group" aria-label={k.ime}>
                    <button
                      type="button"
                      aria-pressed={!naAgent}
                      disabled={k.vZapisa}
                      onClick={() => s.smeniKlient(k.id, false)}
                    >
                      🚗 Търговец
                    </button>
                    <button
                      type="button"
                      aria-pressed={naAgent}
                      disabled={k.vZapisa}
                      onClick={() => s.smeniKlient(k.id, true)}
                    >
                      📞 Агентът
                    </button>
                  </span>
                </li>
              );
            })}
          </ul>
          <p className={st.broyach} aria-live="polite">
            <span>🚗 При търговец: {priTargovec}</span>
            <span>📞 За обаждане: {zaObazhdane}</span>
          </p>
        </div>

        <div className={st.kolonaDeistvie}>
          <div className={st.promoKutia}>
            <h4 className={st.promoKutiaZ}>Промоции тази седмица</h4>
            {naPromo.length === 0 ? (
              <p className={st.dreben}>
                Няма отметнати промоции. Агентът няма да предлага нищо.
              </p>
            ) : (
              <ul className={st.promocii}>
                {naPromo.map((a) => (
                  <li key={a.id} className={st.promo} data-v={a.vid}>
                    {a.vid === "zamr" ? "❄ " : ""}
                    {a.ime} <b>{cenaVid(s.promo[a.id].cena)} €/кг</b>
                  </li>
                ))}
              </ul>
            )}
            <button
              type="button"
              className={st.vrazka}
              onClick={() => s.idi("promocii")}
            >
              Смени промоциите
            </button>
          </div>
          <p className={st.dreben}>
            Агентът започва в 7:30 и звъни на клиентите един след друг. Часа и
            реда ги задаваш ти. Списъкът тук е 8 примерни клиента, в системата
            са всичките ти.
          </p>
        </div>
      </div>
    </div>
  );
}

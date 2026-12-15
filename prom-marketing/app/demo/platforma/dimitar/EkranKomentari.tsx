"use client";

import { KOMENTARI } from "./danniReklami";
import type { Mashina } from "./useMashina";
import e from "./ekrani.module.css";

/* Коментарите: простото го отговаря агентът, на езика на човека.
   Парите, условията и срещите ги предава на теб. */

export function EkranKomentari({ m }: { m: Mashina }) {
  const spisak = KOMENTARI[m.faza];
  const predadeni = spisak.filter((k) => k.predadeno);
  const chakat = predadeni.filter((k) => !m.poeti.includes(`${m.faza}-${k.id}`)).length;

  return (
    <div>
      <p className={e.lentaBroiachi} aria-live="polite">
        <span className={e.statusOk}>✦ Агентът отговори: {spisak.length - predadeni.length + 12}</span>
        <span className={chakat > 0 ? e.chaka : e.statusOk}>
          {chakat > 0 ? `${chakat} ${chakat === 1 ? "е предаден" : "са предадени"} на теб` : "Всичко е поето ✓"}
        </span>
      </p>
      <p className={e.dreben}>
        Агентът не отговаря на въпроси за пари и условия. Там казва, че ще пишете лично, и ти дава коментара.
      </p>

      <ul className={e.saob}>
        {spisak.map((k) => {
          const kl = `${m.faza}-${k.id}`;
          const poet = m.poeti.includes(kl);
          return (
            <li key={kl} className={`${e.saobKarta} ${k.predadeno && !poet ? e.saobPredadeno : ""}`}>
              <div className={e.saobGlava}>
                <span className={e.saobAvatar} aria-hidden="true">
                  {k.koi.slice(0, 1)}
                </span>
                <span>
                  <b>{k.koi}</b>
                  <small>{k.kade}</small>
                </span>
              </div>
              <p className={e.balonVhod} lang={k.ezik ?? "bg"}>
                {k.tekst}
              </p>
              {k.prevod ? <p className={e.prevod}>Превод: {k.prevod}</p> : null}
              {k.otgovor ? (
                <div className={e.balonOtgovor}>
                  <span className={e.otgovorIme}>✦ AI агент · Твоята платформа</span>
                  <span lang={k.ezik ?? "bg"}>{k.otgovor}</span>
                  {k.otgovorPrevod ? <span className={e.prevod}>Превод: {k.otgovorPrevod}</span> : null}
                </div>
              ) : null}
              {k.predadeno ? (
                poet ? (
                  <p className={e.statusOk}>Пое го ти ✓</p>
                ) : (
                  <div className={e.predadeno}>
                    <span>{k.predadeno}</span>
                    <button type="button" className={e.btnMalak} onClick={() => m.poemi(kl)}>
                      Поемам го
                    </button>
                  </div>
                )
              ) : (
                <p className={e.dreben}>✓ Отговорено от агента за 2 минути</p>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

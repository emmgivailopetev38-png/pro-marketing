"use client";

import { CENI, evro, type Dejnost } from "./danni";
import { Primerno, Prevkluchvatel } from "./obshti";
import st from "./svilen.module.css";

/* Цените на пазара всеки понеделник: съобщение във Viber от AI-я, списък (без таблица със скрол). */

const ETIKETI: Record<Dejnost, string> = { ezera: "🌿 Езера и градини", steni: "🧱 Подвижни стени" };

export function CeniSekcia({ dejnost, smeni }: { dejnost: Dejnost; smeni: (d: Dejnost) => void }) {
  const redove = CENI[dejnost];
  const nagore = redove.filter((r) => r.promyana > 0).length;
  const nai = redove.reduce((a, b) => (Math.abs(b.promyana) > Math.abs(a.promyana) ? b : a));

  return (
    <section id="ceni" className={st.sekcia} aria-labelledby="ceni-z">
      <div className={`${st.obvivka} ${st.dveKoloni}`}>
        <div className={st.tekstKolona}>
          <h2 id="ceni-z" className={st.h2}>
            Цените на пазара, всеки понеделник
          </h2>
          <p className={st.pod}>Всеки понеделник в 08:00 ти идва кратък отчет какви цени показват другите фирми.</p>
          <p className={st.pod}>Claude обикаля сайтовете и обявите на другите фирми и ти праща само промените.</p>
          <Prevkluchvatel dejnost={dejnost} smeni={smeni} etiketi={ETIKETI} ime="Кои цени" />
        </div>

        <div className={st.viberSaob}>
          <div className={st.viberGlava}>
            <span className={st.chatAvatar} aria-hidden="true">
              AI
            </span>
            <div>
              <b>AI-ят ти</b>
              <span>понеделник, 08:00</span>
            </div>
          </div>
          <div className={st.viberBalon}>
            <div className={st.ceniZaglavie}>
              <p>Цените тази седмица</p>
              <Primerno tekst="примерно · без ДДС" />
            </div>
            <p className={st.ceniObobshtenie}>
              При {nagore} от {redove.length} услуги другите вдигнаха цените. Най-много: {nai.ime.toLowerCase()}, {nai.promyana > 0 ? "↑" : "↓"}{" "}
              {Math.abs(nai.promyana)} %.
            </p>
            <ul className={st.ceniSpisak} key={dejnost}>
              {redove.map((r) => (
                <li key={r.id}>
                  <p className={st.ceniIme}>
                    {r.ime} <span>· на {r.edinica}</span>
                  </p>
                  <dl className={st.ceniChisla}>
                    <div>
                      <dt>при теб</dt>
                      <dd>{evro(r.priTeb)}</dd>
                    </div>
                    <div>
                      <dt>другите, средно</dt>
                      <dd>{evro(r.drugite)}</dd>
                    </div>
                    <div>
                      <dt>за седмицата</dt>
                      <dd className={r.promyana > 0 ? st.nagore : st.nadolu}>
                        <span aria-hidden="true">{r.promyana > 0 ? "↑" : "↓"}</span> {Math.abs(r.promyana)} %
                        <span className={st.skrito}>{r.promyana > 0 ? " нагоре" : " надолу"}</span>
                      </dd>
                    </div>
                  </dl>
                </li>
              ))}
            </ul>
            <p className={st.ceniKrai}>Ти решаваш дали да смениш своите. Каквото смениш, влиза направо в офертите.</p>
            <span className={st.aiEtiket}>🤖 AI асистент</span>
          </div>
        </div>
      </div>
    </section>
  );
}

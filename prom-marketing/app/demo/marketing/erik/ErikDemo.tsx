"use client";

import { useRef } from "react";
import { BIZNESI, VODACH, type Stapka } from "./danni";
import { EkranOferti } from "./EkranOferti";
import { EkranOtchet } from "./EkranOtchet";
import { EkranReklama } from "./EkranReklama";
import { EkranSaobshtenia } from "./EkranSaobshtenia";
import { EkranSedmica } from "./EkranSedmica";
import { Nachalo } from "./Nachalo";
import { Sekcii } from "./Sekcii";
import { HOD_KRAI, useMashina } from "./useMashina";
import st from "./erik.module.css";
import e from "./ekrani.module.css";

/* Лично демо за Ерик: маркетинг асистент за рекламната агенция и ремонтите.
   Една седмица в рамка като истински софтуер. Превключвателят горе сменя целия екран. */

type Menu = "sedmica" | "saobshtenia" | "reklama" | "oferti" | "otchet";

const MENU: { id: Menu; ime: string; zaKogo: string }[] = [
  { id: "sedmica", ime: "Седмицата", zaKogo: "ти, веднъж седмично" },
  { id: "saobshtenia", ime: "Съобщения", zaKogo: "клиентите ти, по всяко време" },
  { id: "reklama", ime: "Реклама", zaKogo: "чака твоето „Одобри“" },
  { id: "oferti", ime: "Оферти", zaKogo: "ремонтите, за минута" },
  { id: "otchet", ime: "Отчет", zaKogo: "ти, понеделник 8:00" },
];

const menuZa = (s: Stapka): Menu => (s === "papka" || s === "sedmica" || s === "kaji" || s === "pravila" ? "sedmica" : s);

export function ErikDemo() {
  const m = useMashina();
  const ramaRef = useRef<HTMLDivElement>(null);
  const kraiRef = useRef<HTMLElement>(null);
  const aktivno = menuZa(m.stapka);
  const tek = VODACH.findIndex((v) => v.ekran === m.stapka);
  const sled = m.stapka === "oferti" ? VODACH[VODACH.length - 1] : VODACH[tek + 1];
  const plavno = m.malkoDvizhenie ? "auto" : "smooth";
  const teche = m.hod >= 0 && m.hod < HOD_KRAI && aktivno === "sedmica";

  const kamDemoto = () => ramaRef.current?.scrollIntoView({ behavior: plavno, block: "start" });

  const pusni = () => {
    kamDemoto();
    m.pusni();
  };

  const kamStapka = (s: Stapka) => {
    if (s === "sedmica" && m.hod < 0) m.pusni();
    else m.otvori(s);
  };

  const napred = () => {
    if (!sled) {
      kraiRef.current?.scrollIntoView({ behavior: plavno, block: "start" });
      return;
    }
    kamStapka(sled.ekran);
    kamDemoto();
  };

  const otnachalo = () => {
    m.otnachalo();
    window.scrollTo({ top: 0, behavior: plavno });
  };

  return (
    <div className={st.koren}>
      <Nachalo pusni={pusni} />

      <section id="demo" className={st.demoSekcia} aria-labelledby="demo-z">
        <div className={st.obvivka}>
          <h2 id="demo-z" className={st.h2}>
            Твоята седмица в маркетинга, на едно място
          </h2>
          <p className={st.uvod}>
            Натискай стъпките една след друга. Снимките, постовете, съобщенията и числата са примерни, в системата ти ще са твоите.
          </p>

          <div ref={ramaRef} className={`${st.rama} ${m.biznes === "agencia" ? st.tonAgencia : st.tonRemonti}`}>
            <div className={st.ramaLenta}>
              <span className={st.ramaIme}>Маркетинг асистент · Ерик</span>
              <span className={st.simulacia}>▶ Симулация на една седмица</span>
            </div>

            <div className={st.prevkl} role="group" aria-label="Кой бизнес гледаш">
              {BIZNESI.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  className={`${st.prevklBtn} ${m.biznes === b.id ? st.prevklAkt : ""}`}
                  aria-pressed={m.biznes === b.id}
                  onClick={() => m.smeniBiznes(b.id)}
                >
                  <span aria-hidden="true">{b.ikona}</span> {b.ime}
                </button>
              ))}
            </div>

            <nav className={st.menu} aria-label="Екрани">
              {MENU.map((x) => {
                const vidyan = m.vidyani.some((v) => menuZa(v) === x.id);
                return (
                  <button
                    key={x.id}
                    type="button"
                    className={`${st.menuBtn} ${aktivno === x.id ? st.menuAkt : ""}`}
                    aria-current={aktivno === x.id ? "page" : undefined}
                    onClick={() => m.otvori(x.id === "sedmica" ? (m.hod < 0 ? "papka" : "sedmica") : x.id)}
                  >
                    <span>
                      {x.ime}
                      {vidyan && aktivno !== x.id ? " ✓" : ""}
                    </span>
                    <small>{x.zaKogo}</small>
                  </button>
                );
              })}
            </nav>

            <div className={`${st.ekran} ${teche ? e.teche : ""}`}>
              {tek >= 0 ? (
                <p className={e.podskazka} aria-live="polite">
                  {VODACH[tek].podskazka}
                </p>
              ) : null}
              {aktivno === "sedmica" ? <EkranSedmica m={m} /> : null}
              {aktivno === "saobshtenia" ? <EkranSaobshtenia m={m} /> : null}
              {aktivno === "reklama" ? <EkranReklama m={m} /> : null}
              {aktivno === "oferti" ? <EkranOferti m={m} /> : null}
              {aktivno === "otchet" ? <EkranOtchet m={m} /> : null}
            </div>

            <footer className={st.vodach}>
              <ol className={st.stapki} aria-label="Стъпки">
                {VODACH.map((v, i) => {
                  const vid = m.vidyani.includes(v.ekran);
                  return (
                    <li key={v.ekran}>
                      <button
                        type="button"
                        className={`${st.stapkaBtn} ${i === tek ? st.stapkaAkt : ""} ${vid ? st.stapkaVid : ""}`}
                        aria-current={i === tek ? "step" : undefined}
                        aria-label={`Стъпка ${i + 1}: ${v.ime}${vid ? ", видяна" : ""}`}
                        onClick={() => kamStapka(v.ekran)}
                      >
                        {vid && i !== tek ? "✓" : i + 1}
                      </button>
                    </li>
                  );
                })}
              </ol>
              <button type="button" className={st.btnNapred} onClick={napred}>
                <small>{tek >= 0 ? `Стъпка ${tek + 1} от ${VODACH.length}` : "Оферти · извън пътеката"}</small>
                {sled ? `Напред: ${sled.ime}` : "Какво получаваш ↓"}
              </button>
            </footer>
          </div>
          <p className={st.podRamata}>Снимките, постовете, съобщенията и числата са примерни. В системата влизат твоите.</p>
        </div>
      </section>

      <Sekcii kraiRef={kraiRef} otnachalo={otnachalo} pusni={pusni} />
    </div>
  );
}

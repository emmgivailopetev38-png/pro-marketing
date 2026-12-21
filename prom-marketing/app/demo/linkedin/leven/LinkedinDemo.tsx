"use client";

import { useRef } from "react";
import { VODACH, type Stapka } from "./danni";
import { EkranKomentari } from "./EkranKomentari";
import { EkranOtchet } from "./EkranOtchet";
import { EkranPublikacia } from "./EkranPublikacia";
import { EkranSedmica } from "./EkranSedmica";
import { Nachalo } from "./Nachalo";
import { Sekcii } from "./Sekcii";
import { useMashina } from "./useMashina";
import st from "./leven.module.css";
import e from "./ekrani.module.css";

/* Лично демо за Левен: „LinkedIn машината“. Една седмица в рамка като
   истински софтуер: бележка → публикация → седмицата → коментари → отчет. */

type Menu = "publikacia" | "sedmica" | "komentari" | "otchet";

const MENU: { id: Menu; ime: string; zaKogo: string; stapka: Stapka }[] = [
  { id: "publikacia", ime: "Нова публикация", zaKogo: "ти, след обекта", stapka: "belezhka" },
  { id: "sedmica", ime: "Седмицата", zaKogo: "ти, 1 натискане", stapka: "sedmica" },
  { id: "komentari", ime: "Коментари", zaKogo: "хората, които те четат", stapka: "komentari" },
  { id: "otchet", ime: "Отчет", zaKogo: "ти, в неделя вечер", stapka: "otchet" },
];

const menuZa = (s: Stapka): Menu => (s === "belezhka" || s === "post" ? "publikacia" : s);

export function LinkedinDemo() {
  const m = useMashina();
  const demoRef = useRef<HTMLElement>(null);
  const kraiRef = useRef<HTMLElement>(null);
  const aktivno = menuZa(m.stapka);
  const tek = VODACH.findIndex((v) => v.ekran === m.stapka);
  const sled = VODACH[tek + 1];

  const kamDemoto = () => demoRef.current?.scrollIntoView({ behavior: m.malkoDvizhenie ? "auto" : "smooth", block: "start" });

  const pusni = () => {
    kamDemoto();
    m.napishi();
  };

  const napred = () => {
    if (!sled) {
      kraiRef.current?.scrollIntoView({ behavior: m.malkoDvizhenie ? "auto" : "smooth", block: "start" });
      return;
    }
    if (sled.ekran === "post" && !m.post) m.napishi();
    else m.otvori(sled.ekran);
    kamDemoto();
  };

  const otnachalo = () => {
    m.otnachalo();
    window.scrollTo({ top: 0, behavior: m.malkoDvizhenie ? "auto" : "smooth" });
  };

  return (
    <div className={st.koren}>
      <Nachalo pusni={pusni} />

      <section ref={demoRef} id="demo" className={st.demoSekcia} aria-labelledby="demo-z">
        <div className={st.obvivka}>
          <h2 id="demo-z" className={st.h2}>
            Твоята седмица в LinkedIn, на 4 екрана
          </h2>
          <p className={st.uvod}>
            Натискай стъпките една след друга. Бележките, публикациите, коментарите и числата са примерни, в системата ти ще са твоите.
          </p>

          <div className={st.rama}>
            <div className={st.ramaLenta}>
              <span className={st.ramaIme}>LinkedIn машината · Левен</span>
              <span className={st.simulacia}>▶ Симулация на една седмица</span>
            </div>
            <nav className={st.menu} aria-label="Екрани">
              {MENU.map((x) => {
                const vidyan = VODACH.some((v) => menuZa(v.ekran) === x.id && m.vidyani.includes(v.ekran));
                return (
                  <button
                    key={x.id}
                    type="button"
                    className={`${st.menuBtn} ${aktivno === x.id ? st.menuAkt : ""}`}
                    aria-current={aktivno === x.id ? "page" : undefined}
                    onClick={() => m.otvori(x.stapka)}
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

            <div className={st.ekran}>
              {tek >= 0 ? <p className={e.podskazka}>{VODACH[tek].podskazka}</p> : null}
              {aktivno === "publikacia" ? <EkranPublikacia m={m} /> : null}
              {aktivno === "sedmica" ? <EkranSedmica m={m} /> : null}
              {aktivno === "komentari" ? <EkranKomentari m={m} /> : null}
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
                        onClick={() => (v.ekran === "post" && !m.post ? m.napishi() : m.otvori(v.ekran))}
                      >
                        {vid && i !== tek ? "✓" : i + 1}
                      </button>
                    </li>
                  );
                })}
              </ol>
              <button type="button" className={st.btnNapred} onClick={napred}>
                <small>
                  Стъпка {tek + 1} от {VODACH.length}
                </small>
                {sled ? `Напред: ${sled.ime}` : "Какво получаваш ↓"}
              </button>
            </footer>
          </div>
        </div>
      </section>

      <Sekcii kraiRef={kraiRef} otnachalo={otnachalo} pusni={pusni} />
    </div>
  );
}

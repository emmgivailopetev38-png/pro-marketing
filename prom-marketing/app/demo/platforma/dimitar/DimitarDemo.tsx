"use client";

import dynamic from "next/dynamic";
import { useRef } from "react";
import { FAZI, VODACH, type Stapka } from "./danni";
import { EkranSedmica } from "./EkranSedmica";
import { Nachalo } from "./Nachalo";
import { Sekcii } from "./Sekcii";
import { HOD_KRAI, useMashina } from "./useMashina";
import st from "./dimitar.module.css";
import e from "./ekrani.module.css";

/* Лично демо за Димитър: два AI агента за платформа за настаняване.
   Една седмица в рамка като истински софтуер. Фазата горе сменя всичко. */

const Zarejda = () => <p className={e.dreben}>Зарежда…</p>;
const EkranReklami = dynamic(() => import("./EkranReklami").then((x) => x.EkranReklami), { loading: Zarejda });
const EkranKomentari = dynamic(() => import("./EkranKomentari").then((x) => x.EkranKomentari), { loading: Zarejda });
const EkranOtchet = dynamic(() => import("./EkranOtchet").then((x) => x.EkranOtchet), { loading: Zarejda });

type Menu = "sedmica" | "reklami" | "komentari" | "otchet";

const MENU: { id: Menu; ime: string; zaKogo: string }[] = [
  { id: "sedmica", ime: "Седмицата", zaKogo: "агентът за съдържанието, всеки ден" },
  { id: "reklami", ime: "Рекламите", zaKogo: "агентът за рекламите, на всеки 3 дни" },
  { id: "komentari", ime: "Коментари", zaKogo: "кое отговаря агентът, кое ти" },
  { id: "otchet", ime: "Отчет", zaKogo: "ти, понеделник 8:00" },
];

const menuZa = (s: Stapka): Menu => (s === "start" || s === "sedmica" || s === "ezici" || s === "popravi" ? "sedmica" : s);

export function DimitarDemo() {
  const m = useMashina();
  const ramaRef = useRef<HTMLDivElement>(null);
  const kraiRef = useRef<HTMLElement>(null);
  const aktivno = menuZa(m.stapka);
  const tek = VODACH.findIndex((v) => v.ekran === m.stapka);
  const sled = VODACH[tek + 1];
  const plavno = m.malkoDvizhenie ? "auto" : "smooth";
  const teche = m.hod >= 0 && m.hod < HOD_KRAI && aktivno === "sedmica";

  const kamDemoto = () => ramaRef.current?.scrollIntoView({ behavior: plavno, block: "start" });

  const pusni = () => {
    kamDemoto();
    m.pusni();
  };

  const napred = () => {
    if (!sled) {
      kraiRef.current?.scrollIntoView({ behavior: plavno, block: "start" });
      return;
    }
    m.kamStapka(sled.ekran);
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
            Двата агента, една седмица
          </h2>
          <p className={st.uvod}>Натискай стъпките една след друга или скачай свободно по менюто. Всичко вътре е примерно.</p>

          <div ref={ramaRef} className={`${st.rama} ${m.faza === "b2b" ? st.tonB2b : st.tonB2c}`}>
            <div className={st.ramaLenta}>
              <span className={st.ramaIme}>Твоята платформа · Маркетинг агенти</span>
              <span className={st.simulacia}>▶ Симулация на една седмица</span>
            </div>

            <div className={st.prevkl} role="group" aria-label="Фаза">
              {FAZI.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  className={`${st.prevklBtn} ${m.faza === f.id ? st.prevklAkt : ""}`}
                  aria-pressed={m.faza === f.id}
                  onClick={() => m.smeniFaza(f.id)}
                >
                  {f.ime}
                  <small>цел: {f.cel}</small>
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
                    onClick={() => m.otvori(x.id === "sedmica" ? (m.hod < 0 ? "start" : "sedmica") : x.id)}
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
              {aktivno === "reklami" ? <EkranReklami m={m} /> : null}
              {aktivno === "komentari" ? <EkranKomentari m={m} /> : null}
              {aktivno === "otchet" ? <EkranOtchet key={m.faza} m={m} /> : null}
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
                        onClick={() => m.kamStapka(v.ekran)}
                      >
                        {vid && i !== tek ? "✓" : i + 1}
                      </button>
                    </li>
                  );
                })}
              </ol>
              <button type="button" className={st.btnNapred} onClick={napred}>
                <small>{tek >= 0 ? `Стъпка ${tek + 1} от ${VODACH.length}` : ""}</small>
                {sled ? `Следваща стъпка: ${sled.ime}` : "Какво получаваш ↓"}
              </button>
            </footer>
          </div>
          <p className={st.podRamata}>Обектите, текстовете и числата са примерни. В системата влизат твоите, след като подпишем NDA.</p>
        </div>
      </section>

      <Sekcii kraiRef={kraiRef} otnachalo={otnachalo} pusni={pusni} faza={m.faza} />
    </div>
  );
}

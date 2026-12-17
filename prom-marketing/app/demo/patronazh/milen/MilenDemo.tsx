"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef } from "react";
import { SABITIA } from "./danni";
import { EkranObazhdania } from "./EkranObazhdania";
import { Nachalo } from "./Nachalo";
import { Sekcii } from "./Sekcii";
import { VODACH, useDen, type Ekran } from "./useDen";
import st from "./milen.module.css";
import e from "./ekrani.module.css";

/* Лично демо за Милен: системата за домашния патронаж в един негов ден.
   Рамка като истински софтуер; екраните след уау-то се зареждат мързеливо. */

const Zarejda = () => <p className={e.zarejda}>Зарежда се…</p>;
const EkranShofyori = dynamic(() => import("./EkranShofyori").then((m) => m.EkranShofyori), { loading: Zarejda });
const EkranKuhnya = dynamic(() => import("./EkranKuhnya").then((m) => m.EkranKuhnya), { loading: Zarejda });
const EkranDnevnici = dynamic(() => import("./EkranDnevnici").then((m) => m.EkranDnevnici), { loading: Zarejda });
const EkranOtchet = dynamic(() => import("./EkranOtchet").then((m) => m.EkranOtchet), { loading: Zarejda });
const EkranNastroiki = dynamic(() => import("./EkranNastroiki").then((m) => m.EkranNastroiki), { loading: Zarejda });

const MENU: { id: Ekran; ime: string; zaKogo: string }[] = [
  { id: "obazhdania", ime: "Обаждания", zaKogo: "асистентът, цял ден" },
  { id: "shofyori", ime: "Шофьорите", zaKogo: "Ангел, Христо и Димо, на телефона" },
  { id: "kuhnya", ime: "Кухнята", zaKogo: "готвачите, за утре" },
  { id: "dnevnici", ime: "Дневници", zaKogo: "кухнята, сутрин и вечер" },
  { id: "otchet", ime: "Отчетът", zaKogo: "ти, в 5:00 и в края на месеца" },
  { id: "nastroiki", ime: "Настройки", zaKogo: "ти" },
];

export function MilenDemo() {
  const d = useDen();
  const ramaRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLElement>(null);
  const kraiRef = useRef<HTMLElement>(null);
  const plavno = d.malkoDvizhenie ? "auto" : "smooth";
  const sled = VODACH[d.stapka + 1];
  const chas = d.hod < 0 ? "06:30" : d.gotovo ? "15:00" : SABITIA[d.hod].chas;
  const ime = d.firma.trim() || "Патронаж · Стара Загора";

  /* Активният бутон в менюто се центрира (лентата се плъзга хоризонтално). */
  useEffect(() => {
    const nav = menuRef.current;
    const akt = nav?.querySelector<HTMLElement>("[aria-current='page']");
    if (!nav || !akt) return;
    nav.scrollTo({ left: akt.offsetLeft - (nav.clientWidth - akt.clientWidth) / 2, behavior: plavno });
  }, [d.ekran, plavno]);

  const kamDemoto = () => ramaRef.current?.scrollIntoView({ behavior: plavno, block: "start" });

  const pusni = () => {
    d.pusni();
    if (window.matchMedia("(max-width: 899px)").matches) {
      /* На телефона: направо при обаждането и броячите, без лентата и менюто отгоре. */
      window.setTimeout(() => {
        const cel = document.getElementById("den-start");
        if (cel) cel.scrollIntoView({ behavior: plavno, block: "start" });
        else kamDemoto();
      }, 60);
    } else kamDemoto();
  };

  const napred = () => {
    if (!sled) {
      kraiRef.current?.scrollIntoView({ behavior: plavno, block: "start" });
      return;
    }
    d.otvoriStapka(d.stapka + 1);
    kamDemoto();
  };

  const otnachalo = () => {
    d.otnachalo();
    window.scrollTo({ top: 0, behavior: plavno });
  };

  return (
    <div className={st.koren}>
      <Nachalo pusni={pusni} />

      <section id="demo" className={st.demoSekcia} aria-labelledby="demo-z">
        <div className={st.obvivka}>
          <h2 id="demo-z" className={st.h2}>
            Един твой ден в системата
          </h2>
          <p className={st.uvod}>Клиентите, имената и числата са примерни. В системата влизат твоите.</p>

          <div ref={ramaRef} className={st.rama}>
            <div className={st.ramaLenta}>
              <span className={st.ramaIme}>{ime}</span>
              <span className={st.chasovnik} aria-label={`Часът в симулацията: ${chas}`}>
                🕘 {chas}
              </span>
              <span className={st.simulacia}>▶ Симулация на един ден</span>
            </div>

            <nav ref={menuRef} className={st.menu} aria-label="Екрани">
              {MENU.map((x) => {
                const vidyan = VODACH.some((v) => v.ekran === x.id && d.vidyani.includes(v.id));
                const akt = d.ekran === x.id;
                return (
                  <button
                    key={x.id}
                    type="button"
                    className={`${st.menuBtn} ${akt ? st.menuAkt : ""}`}
                    aria-current={akt ? "page" : undefined}
                    onClick={() => d.otvoriEkran(x.id)}
                  >
                    <span>
                      {x.ime}
                      {vidyan && !akt ? " ✓" : ""}
                    </span>
                    <small>{x.zaKogo}</small>
                  </button>
                );
              })}
            </nav>

            <div className={st.ekran}>
              <p className={st.stapkaZ}>
                <b>{VODACH[d.stapka].ime}.</b> {VODACH[d.stapka].podskazka}
              </p>
              {d.ekran === "obazhdania" ? <EkranObazhdania d={d} /> : null}
              {d.ekran === "shofyori" ? <EkranShofyori d={d} /> : null}
              {d.ekran === "kuhnya" ? <EkranKuhnya d={d} /> : null}
              {d.ekran === "dnevnici" ? <EkranDnevnici d={d} /> : null}
              {d.ekran === "otchet" ? <EkranOtchet d={d} /> : null}
              {d.ekran === "nastroiki" ? <EkranNastroiki d={d} /> : null}
            </div>

            <footer className={st.vodach}>
              <ol className={st.stapki} aria-label="Стъпки">
                {VODACH.map((v, i) => {
                  const vid = d.vidyani.includes(v.id);
                  return (
                    <li key={v.id}>
                      <button
                        type="button"
                        className={`${st.stapkaBtn} ${i === d.stapka ? st.stapkaAkt : ""} ${vid ? st.stapkaVid : ""}`}
                        aria-current={i === d.stapka ? "step" : undefined}
                        aria-label={`Стъпка ${i + 1}: ${v.ime}${vid ? ", видяна" : ""}`}
                        onClick={() => d.otvoriStapka(i)}
                      >
                        {vid && i !== d.stapka ? "✓" : i + 1}
                      </button>
                    </li>
                  );
                })}
              </ol>
              <button type="button" className={`${st.btnNapred} ${d.gotovo && d.stapka === 0 ? st.puls : ""}`} onClick={napred}>
                <small>
                  Стъпка {d.stapka + 1} от {VODACH.length}
                </small>
                {sled ? `Напред: ${sled.ime}` : "Накратко: какво получаваш ↓"}
              </button>
            </footer>
          </div>
        </div>
      </section>

      <Sekcii kraiRef={kraiRef} otnachalo={otnachalo} opiti={d.opiti.map((o) => o.promyana)} predava={d.predava} />
    </div>
  );
}

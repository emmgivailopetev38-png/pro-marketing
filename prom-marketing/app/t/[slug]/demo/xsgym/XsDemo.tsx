"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef } from "react";
import type { DemoKontakt } from "@/app/demo/demo-kontakt";
import { RAZGOVOR } from "./danni";
import { EkranKlipove } from "./EkranKlipove";
import { Nachalo } from "./Nachalo";
import { Sekcii } from "./Sekcii";
import { VODACH, useXs, type Ekran, type Xs } from "./useXs";
import st from "./xs.module.css";
import e from "./ekrani.module.css";

/* Демото за XS GYM: една седмица на залата онлайн, в рамка като истински софтуер.
   Отваря се на уау-то (клипът става пост). Екраните след него се зареждат мързеливо. */

const Zarejda = () => <p className={e.zarejda}>Зарежда се…</p>;
const EkranAsistent = dynamic(() => import("./EkranAsistent").then((m) => m.EkranAsistent), { loading: Zarejda });
const EkranRuse = dynamic(() => import("./EkranRuse").then((m) => m.EkranRuse), { loading: Zarejda });
const EkranOtchet = dynamic(() => import("./EkranOtchet").then((m) => m.EkranOtchet), { loading: Zarejda });
const EkranNastroiki = dynamic(() => import("./EkranNastroiki").then((m) => m.EkranNastroiki), { loading: Zarejda });

const MENU: { id: Ekran; ime: string; zaKogo: string }[] = [
  { id: "klipove", ime: "Клипове", zaKogo: "Вие, от телефона" },
  { id: "asistent", ime: "Асистентът", zaKogo: "клиентите Ви, денонощно" },
  { id: "ruse", ime: "В Русе", zaKogo: "хората около центъра" },
  { id: "otchet", ime: "Отчетът", zaKogo: "Вие, в понеделник в 8:00" },
  { id: "nastroiki", ime: "Настройки", zaKogo: "Вие" },
];

function chasovnik(d: Xs) {
  if (d.ekran === "asistent") {
    const c = d.zapochnati ? RAZGOVOR[d.zapochnati - 1].chas : "07:00";
    return `Пн 04.01 · ${c}`;
  }
  if (d.ekran === "ruse") return "Вт 05.01 · 12:30";
  if (d.ekran === "otchet") return "Пн 11.01 · 08:00";
  return "Нд 03.01 · 20:15";
}

export function XsDemo({ kontakt, preprati }: { kontakt: DemoKontakt; preprati: string }) {
  const d = useXs();
  const ramaRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLElement>(null);
  const kraiRef = useRef<HTMLElement>(null);
  const plavno = d.malkoDvizhenie ? "auto" : "smooth";
  const sled = VODACH[d.stapka + 1];

  /* Активният бутон в менюто се центрира (лентата се плъзга хоризонтално). */
  useEffect(() => {
    const nav = menuRef.current;
    const akt = nav?.querySelector<HTMLElement>("[aria-current='page']");
    if (!nav || !akt) return;
    nav.scrollTo({ left: akt.offsetLeft - (nav.clientWidth - akt.clientWidth) / 2, behavior: plavno });
  }, [d.ekran, plavno]);

  const naTelefon = () => window.matchMedia("(max-width: 899px)").matches;
  const kamDemoto = () => ramaRef.current?.scrollIntoView({ behavior: plavno, block: "start" });

  /* На телефона: направо при екрана, без лентата и менюто отгоре. */
  const kamEkrana = (id = "xs-ekran") =>
    window.setTimeout(() => {
      const cel = naTelefon() ? document.getElementById(id) : null;
      if (cel) cel.scrollIntoView({ behavior: plavno, block: "start" });
      else kamDemoto();
    }, 60);

  const zapochni = () => {
    d.otvoriStapka(0);
    kamEkrana();
  };

  const otvori = (i: number) => {
    d.otvoriStapka(i);
    kamEkrana(VODACH[i].id === "sedmica" ? "xs-kalendar" : "xs-ekran");
  };

  const napred = () => {
    if (!sled) {
      kraiRef.current?.scrollIntoView({ behavior: plavno, block: "start" });
      return;
    }
    otvori(d.stapka + 1);
  };

  const otnachalo = () => {
    d.otnachalo();
    window.scrollTo({ top: 0, behavior: plavno });
  };

  return (
    <div className={st.koren}>
      <Nachalo zapochni={zapochni} ime={kontakt.ime} />

      <section id="demo" className={st.demoSekcia} aria-labelledby="demo-z">
        <div className={st.obvivka}>
          <h2 id="demo-z" className={st.h2}>
            Една седмица на XS GYM онлайн
          </h2>
          <p className={st.uvod}>Клиповете и числата са примерни. В системата влизат Вашите клипове, цени и отговори.</p>

          <div ref={ramaRef} className={st.rama}>
            <div className={st.ramaLenta}>
              <span className={st.ramaIme}>XS GYM · онлайн</span>
              <span className={st.chasovnik} aria-label={`Денят и часът в симулацията: ${chasovnik(d)}`}>
                {chasovnik(d)}
              </span>
              <span className={st.simulacia}>▶ Симулация</span>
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
              <p id="xs-ekran" className={st.stapkaZ}>
                <b>{VODACH[d.stapka].ime}.</b> {VODACH[d.stapka].podskazka}
              </p>
              {d.ekran === "klipove" ? <EkranKlipove d={d} /> : null}
              {d.ekran === "asistent" ? <EkranAsistent d={d} /> : null}
              {d.ekran === "ruse" ? <EkranRuse d={d} /> : null}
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
                        onClick={() => otvori(i)}
                      >
                        {vid && i !== d.stapka ? "✓" : i + 1}
                      </button>
                    </li>
                  );
                })}
              </ol>
              <button type="button" className={st.btnNapred} onClick={napred}>
                <small>
                  Стъпка {d.stapka + 1} от {VODACH.length}
                </small>
                {sled ? `Напред: ${sled.ime}` : "Накратко: какво получавате ↓"}
              </button>
            </footer>
          </div>
        </div>
      </section>

      <Sekcii kraiRef={kraiRef} otnachalo={otnachalo} d={d} kontakt={kontakt} preprati={preprati} />
    </div>
  );
}

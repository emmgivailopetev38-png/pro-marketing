"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef } from "react";
import type { DemoKontakt } from "@/app/demo/demo-kontakt";
import { FIRMA, RAZGOVOR } from "./danni";
import { EkranObyavi } from "./EkranObyavi";
import { Nachalo } from "./Nachalo";
import { Sekcii } from "./Sekcii";
import { VODACH, useImoti, type Ekran, type Im } from "./useImoti";
import st from "./im.module.css";
import e from "./ekrani.module.css";

/* Демото за „Всичко за имотите“: една седмица на агенцията, в рамка като истински софтуер.
   Отваря се на уау-то (обявата става страница и пост). Екраните след него се зареждат мързеливо. */

const Zarejda = () => <p className={e.zarejda}>Зарежда се…</p>;
const EkranSait = dynamic(() => import("./EkranSait").then((m) => m.EkranSait), { loading: Zarejda });
const EkranKupuvachi = dynamic(() => import("./EkranKupuvachi").then((m) => m.EkranKupuvachi), { loading: Zarejda });
const EkranNastroiki = dynamic(() => import("./EkranNastroiki").then((m) => m.EkranNastroiki), { loading: Zarejda });
const EkranOtchet = dynamic(() => import("./EkranOtchet").then((m) => m.EkranOtchet), { loading: Zarejda });

const MENU: { id: Ekran; ime: string; zaKogo: string }[] = [
  { id: "obyavi", ime: "Обявите", zaKogo: "Вие, от телефона" },
  { id: "sait", ime: "Сайтът", zaKogo: "купувачите и наемателите" },
  { id: "kupuvachi", ime: "Купувачите", zaKogo: "AI асистентът, денонощно" },
  { id: "otchet", ime: "Отчетът", zaKogo: "Вие, в понеделник в 8:00" },
  { id: "nastroiki", ime: "Настройки", zaKogo: "Вие" },
];

function chasovnik(d: Im) {
  if (d.ekran === "kupuvachi") {
    const tekusht = d.pokazaniRedove ? d.redove[d.pokazaniRedove - 1] : null;
    return `Вт 05.01 · ${tekusht ? RAZGOVOR.find((r) => r.id === tekusht.conv)?.chas : "21:50"}`;
  }
  if (d.ekran === "sait") return "Вт 05.01 · 12:30";
  if (d.ekran === "otchet") return "Пн 11.01 · 08:00";
  return "Пн 04.01 · 09:15";
}

export function ImotiDemo({ kontakt, preprati }: { kontakt: DemoKontakt; preprati: string }) {
  const d = useImoti();
  const ramaRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLElement>(null);
  const kraiRef = useRef<HTMLElement>(null);
  const plavno = d.malkoDvizhenie ? "auto" : "smooth";
  const sled = VODACH[d.stapka + 1];

  useEffect(() => {
    const nav = menuRef.current;
    const akt = nav?.querySelector<HTMLElement>("[aria-current='page']");
    if (!nav || !akt) return;
    nav.scrollTo({ left: akt.offsetLeft - (nav.clientWidth - akt.clientWidth) / 2, behavior: plavno });
  }, [d.ekran, plavno]);

  const naTelefon = () => window.matchMedia("(max-width: 899px)").matches;
  const kamDemoto = () => ramaRef.current?.scrollIntoView({ behavior: plavno, block: "start" });
  const kamEkrana = (id = "im-ekran") =>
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
    kamEkrana();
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
            Една седмица на агенцията
          </h2>
          <p className={st.uvod}>Обявите, цените и разговорите са примерни. В системата влизат Вашите обяви и Вашите отговори.</p>

          <div ref={ramaRef} className={st.rama}>
            <div className={st.ramaLenta}>
              <span className={st.ramaIme}>{FIRMA.ime}</span>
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
                  <button key={x.id} type="button" className={`${st.menuBtn} ${akt ? st.menuAkt : ""}`} aria-current={akt ? "page" : undefined} onClick={() => d.otvoriEkran(x.id)}>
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
              <p id="im-ekran" className={st.stapkaZ}>
                <b>{VODACH[d.stapka].ime}.</b> {VODACH[d.stapka].podskazka}
              </p>
              {d.ekran === "obyavi" ? <EkranObyavi d={d} /> : null}
              {d.ekran === "sait" ? <EkranSait d={d} /> : null}
              {d.ekran === "kupuvachi" ? <EkranKupuvachi d={d} /> : null}
              {d.ekran === "nastroiki" ? <EkranNastroiki d={d} /> : null}
              {d.ekran === "otchet" ? <EkranOtchet d={d} /> : null}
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

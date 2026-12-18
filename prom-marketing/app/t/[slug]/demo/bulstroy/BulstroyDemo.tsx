"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef } from "react";
import type { DemoKontakt } from "@/app/demo/demo-kontakt";
import { FIRMA } from "./danni";
import { EkranOferti } from "./EkranOferti";
import { EkranSait } from "./EkranSait";
import { Nachalo } from "./Nachalo";
import { Sekcii } from "./Sekcii";
import { VODACH, useBulstroy, type Bs, type Ekran } from "./useBulstroy";
import st from "./bs.module.css";
import e from "./ekrani.module.css";

/* Демото за „РУС БУЛСТРОЙ“: една седмица на фирмата, в рамка като истински софтуер.
   Сайтът и офертата се зареждат веднага (уау-то е там), останалите екрани мързеливо. */

const Zarejda = () => <p className={e.zarejda}>Зарежда се…</p>;
const EkranPorachki = dynamic(() => import("./EkranPorachki").then((m) => m.EkranPorachki), { loading: Zarejda });
const EkranKompleks = dynamic(() => import("./EkranKompleks").then((m) => m.EkranKompleks), { loading: Zarejda });
const EkranOtchet = dynamic(() => import("./EkranOtchet").then((m) => m.EkranOtchet), { loading: Zarejda });

const MENU: { id: Ekran; ime: string; zaKogo: string }[] = [
  { id: "sait", ime: "Сайтът", zaKogo: "клиентите за ремонт" },
  { id: "oferti", ime: "Офертите", zaKogo: "Вие, от телефона" },
  { id: "porachki", ime: "Поръчките", zaKogo: "Вие и офисът" },
  { id: "kompleks", ime: "Новата сграда", zaKogo: "купувачите на жилища" },
  { id: "otchet", ime: "Отчетът", zaKogo: "Вие, в понеделник в 8:00" },
];

function chasovnik(d: Bs) {
  if (d.ekran === "sait") return "Вт 05.01 · 09:40";
  if (d.ekran === "oferti") return d.odobrena ? `Вт 05.01 · ${d.prieta ? "13:20" : "10:42"}` : "Вт 05.01 · 09:41";
  if (d.ekran === "porachki") return "Вт 05.01 · 14:00";
  if (d.ekran === "kompleks") return "Ср 06.01 · 21:15";
  return "Пн 11.01 · 08:00";
}

export function BulstroyDemo({ kontakt, preprati }: { kontakt: DemoKontakt; preprati: string }) {
  const d = useBulstroy();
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
  const kamEkrana = () =>
    window.setTimeout(() => {
      const cel = naTelefon() ? document.getElementById("bs-ekran") : null;
      if (cel) cel.scrollIntoView({ behavior: plavno, block: "start" });
      else kamDemoto();
    }, 60);

  const otvori = (i: number) => {
    d.otvoriStapka(i);
    kamEkrana();
  };

  const zapochni = () => otvori(0);

  /** Запитването тръгва → направо в Офертите, където офертата се прави. */
  const prati = () => otvori(1);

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
            Една седмица на фирмата
          </h2>
          <p className={st.uvod}>Клиентите, цените и сградата са примерни. В системата влизат Вашите цени, Вашите текстове и Вашата сграда.</p>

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
                  <button key={x.id} type="button" className={`${st.menuBtn} ${akt ? st.menuAkt : ""}`} aria-current={akt ? "page" : undefined} onClick={() => otvori(VODACH.findIndex((v) => v.ekran === x.id))}>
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
              <p id="bs-ekran" className={st.stapkaZ}>
                <b>{VODACH[d.stapka].ime}.</b> {VODACH[d.stapka].podskazka}
              </p>
              {d.ekran === "sait" ? <EkranSait d={d} prati={prati} /> : null}
              {d.ekran === "oferti" ? <EkranOferti d={d} /> : null}
              {d.ekran === "porachki" ? <EkranPorachki d={d} /> : null}
              {d.ekran === "kompleks" ? <EkranKompleks d={d} /> : null}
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

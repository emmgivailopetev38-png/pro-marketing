"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef } from "react";
import type { DemoKontakt } from "../demo-kontakt";
import { EkranKameri } from "./EkranKameri";
import { IstinskiKadri } from "./IstinskiKadri";
import { Krai } from "./Krai";
import { Nachalo } from "./Nachalo";
import { Sekcii } from "./Sekcii";
import { chasTekst } from "./smetki";
import { VODACH, useKameri, type Ekran } from "./useKameri";
import st from "./kameri.module.css";

/* Общо демо „AI на камерите“: 3 примерни обекта, един ден, 6 стъпки.
   Екраните след живата камера се зареждат мързеливо. */

const Zarejda = () => <p className={st.zarejda}>Зарежда се…</p>;
const EkranKasi = dynamic(() => import("./EkranKasi").then((m) => m.EkranKasi), { loading: Zarejda });
const EkranStana = dynamic(() => import("./EkranStana").then((m) => m.EkranStana), { loading: Zarejda });
const EkranClaude = dynamic(() => import("./EkranClaude").then((m) => m.EkranClaude), { loading: Zarejda });
const EkranOtchet = dynamic(() => import("./EkranOtchet").then((m) => m.EkranOtchet), { loading: Zarejda });

const MENU: { id: Ekran; ime: string }[] = [
  { id: "kameri", ime: "Камерите" },
  { id: "kasi", ime: "Касите" },
  { id: "stana", ime: "Какво стана" },
  { id: "claude", ime: "Питай Claude" },
  { id: "otchet", ime: "Отчетът" },
];

/** Касата и залата нямат линия, затова имат своя подсказка. */
const podskazkaKamera = (ekran: Ekran, kamera: string) => {
  if (ekran !== "kameri") return null;
  if (kamera.endsWith("-kasa")) return "Всяка бележка се сверява: има ли клиент в зоната на касата.";
  return kamera.endsWith("-zala") ? "AI огражда всеки в залата. Вдясно е сбъркал." : null;
};

export function KameriDemo({ kontakt }: { kontakt?: DemoKontakt }) {
  const d = useKameri();
  const menuRef = useRef<HTMLElement>(null);
  const kraiRef = useRef<HTMLElement>(null);
  const plavno = d.malko ? "auto" : "smooth";
  const sled = VODACH[d.stapka + 1];
  const tuk = VODACH[d.stapka];

  /* Активният бутон в менюто идва в средата на лентата. */
  useEffect(() => {
    const nav = menuRef.current;
    const akt = nav?.querySelector<HTMLElement>("[aria-current='page']");
    if (nav && akt) nav.scrollTo({ left: akt.offsetLeft - (nav.clientWidth - akt.clientWidth) / 2, behavior: plavno });
  }, [d.ekran, plavno]);

  const kam = (id: string) => window.setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: plavno, block: "start" }), 40);

  const otvori = (i: number) => {
    d.otvoriStapka(i);
    kam("ekran");
  };

  return (
    <div className={st.koren}>
      <Nachalo pusni={() => otvori(0)} />

      <section id="demo" className={st.demoSekcia} aria-labelledby="demo-z">
        <div className={st.obvivka}>
          <h2 id="demo-z" className={st.h2}>
            Един ден на 3 обекта
          </h2>
          <p className={st.uvod}>Кадрите са рисувани, числата са примерни. Пипай смело, всичко се преизчислява.</p>

          <div className={st.rama}>
            <div className={st.ramaLenta}>
              <b>Твоите обекти</b>
              <span className={st.simulacia}>▶ Симулация</span>
              <span className={st.chasovnik}>{d.ekran === "kameri" ? chasTekst(d.vreme) : "20:15"}</span>
            </div>
            <nav ref={menuRef} className={st.menu} aria-label="Екрани">
              {MENU.map((x) => (
                <button key={x.id} type="button" className={`${st.menuBtn} ${d.ekran === x.id ? st.menuAkt : ""}`} aria-current={d.ekran === x.id ? "page" : undefined} onClick={() => d.otvoriEkran(x.id)}>
                  {x.ime}
                  {x.id === "stana" && d.ostavat > 0 ? <span className={st.znache}>{d.ostavat}</span> : null}
                </button>
              ))}
            </nav>

            <div id="ekran" className={st.ekran}>
              <p className={st.podskazka}>{podskazkaKamera(d.ekran, d.kamera) ?? tuk.podskazka}</p>
              {d.ekran === "kameri" ? <EkranKameri d={d} /> : null}
              {d.ekran === "kasi" ? <EkranKasi d={d} /> : null}
              {d.ekran === "stana" ? <EkranStana d={d} /> : null}
              {d.ekran === "claude" ? <EkranClaude d={d} /> : null}
              {d.ekran === "otchet" ? <EkranOtchet d={d} /> : null}
            </div>

            <footer className={st.vodach}>
              <button type="button" className={st.btnNazad} disabled={d.stapka === 0} onClick={() => otvori(d.stapka - 1)}>
                Назад
              </button>
              <button type="button" className={st.btnNapred} onClick={() => (sled ? otvori(d.stapka + 1) : kam("istinski-z"))}>
                <small>
                  Стъпка {d.stapka + 1} от {VODACH.length}
                </small>
                {sled ? `Напред: ${sled.ime}` : "Виж истински кадри"}
              </button>
            </footer>
          </div>
        </div>
      </section>

      <IstinskiKadri />
      <Sekcii />
      <Krai
        kraiRef={kraiRef}
        kontakt={kontakt}
        otnachalo={() => {
          d.otnachalo();
          window.scrollTo({ top: 0, behavior: plavno });
        }}
      />
    </div>
  );
}

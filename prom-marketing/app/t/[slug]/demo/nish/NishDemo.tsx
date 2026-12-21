"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef } from "react";
import type { DemoKontakt } from "@/app/demo/demo-kontakt";
import { EkranZapisvane } from "./EkranZapisvane";
import { Nachalo } from "./Nachalo";
import { Sekcii } from "./Sekcii";
import { VODACH, useDen, type Ekran } from "./useDen";
import st from "./nish.module.css";
import e from "./ekrani.module.css";

/* Демото за Център „Ниш“: един ден в центъра, в рамка като истински софтуер.
   Екраните след уау-то се зареждат мързеливо. */

const Zarejda = () => <p className={e.zarejda}>Зарежда се…</p>;
const EkranGrafik = dynamic(() => import("./EkranGrafik").then((m) => m.EkranGrafik), { loading: Zarejda });
const EkranFacebook = dynamic(() => import("./EkranFacebook").then((m) => m.EkranFacebook), { loading: Zarejda });
const EkranOtchet = dynamic(() => import("./EkranOtchet").then((m) => m.EkranOtchet), { loading: Zarejda });
const EkranNastroiki = dynamic(() => import("./EkranNastroiki").then((m) => m.EkranNastroiki), { loading: Zarejda });

const MENU: { id: Ekran; ime: string; zaKogo: string }[] = [
  { id: "zapisvane", ime: "Записване", zaKogo: "родителите, от телефона" },
  { id: "grafik", ime: "Графикът", zaKogo: "екипът и рецепцията" },
  { id: "facebook", ime: "Facebook", zaKogo: "майките в Русе" },
  { id: "otchet", ime: "Отчетът", zaKogo: "Вие, в понеделник в 8:00" },
  { id: "nastroiki", ime: "Настройки", zaKogo: "Вие" },
];

export function NishDemo({ kontakt, celoIme, preprati }: { kontakt: DemoKontakt; celoIme: string; preprati: string }) {
  const d = useDen();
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

  const kamDemoto = () => ramaRef.current?.scrollIntoView({ behavior: plavno, block: "start" });
  const naTelefon = () => window.matchMedia("(max-width: 899px)").matches;

  const pusni = () => {
    d.pusni();
    /* На телефона: направо при броячите и графика, без лентата и менюто отгоре. */
    window.setTimeout(() => {
      const cel = naTelefon() ? document.getElementById("den-start") : null;
      if (cel) cel.scrollIntoView({ behavior: plavno, block: "start" });
      else kamDemoto();
    }, 60);
  };

  const otvori = (i: number) => {
    d.otvoriStapka(i);
    window.setTimeout(() => {
      const tel = VODACH[i].id === "opitai" ? document.getElementById("tel-roditel") : null;
      if (tel && naTelefon()) tel.scrollIntoView({ behavior: plavno, block: "start" });
      else kamDemoto();
    }, 60);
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

  const dd = { ...d, zapishiOtPost: (u: Parameters<typeof d.zapishiOtPost>[0]) => (d.zapishiOtPost(u), otvori(1)) };

  return (
    <div className={st.koren}>
      <Nachalo pusni={pusni} celoIme={celoIme} ime={kontakt.ime} />

      <section id="demo" className={st.demoSekcia} aria-labelledby="demo-z">
        <div className={st.obvivka}>
          <h2 id="demo-z" className={st.h2}>
            Един ден в центъра
          </h2>
          <p className={st.uvod}>Децата, часовете и числата са примерни. В системата влизат Вашите специалисти и услуги.</p>

          <div ref={ramaRef} className={st.rama}>
            <div className={st.ramaLenta}>
              <span className={st.ramaIme}>Център „Ниш“ · график</span>
              <span className={st.chasovnik} aria-label={`Часът в симулацията: ${d.chas}`}>
                🕘 {d.chas.slice(0, 5)}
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
              {d.ekran === "zapisvane" ? <EkranZapisvane d={d} /> : null}
              {d.ekran === "grafik" ? <EkranGrafik d={d} /> : null}
              {d.ekran === "facebook" ? <EkranFacebook d={dd} /> : null}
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
              <button type="button" className={`${st.btnNapred} ${d.gotovo && d.stapka === 0 ? st.puls : ""}`} onClick={napred}>
                <small>
                  Стъпка {d.stapka + 1} от {VODACH.length}
                </small>
                {sled ? `Напред: ${sled.ime}` : "Накратко: какво получавате ↓"}
              </button>
            </footer>
          </div>
          <div className={st.podVodacha} aria-hidden="true" />
        </div>
      </section>

      <Sekcii kraiRef={kraiRef} otnachalo={otnachalo} opiti={d.opiti} kontakt={kontakt} celoIme={celoIme} preprati={preprati} />
    </div>
  );
}

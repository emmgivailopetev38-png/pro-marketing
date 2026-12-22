"use client";

import { useReducer } from "react";
import st from "./fitnes.module.css";
import { NACHALO, NOV, STAPKI, otchet, type Sastoyanie } from "./danni";
import { Rama, type Deistvie } from "./Rama";
import { Avatar } from "./Telefoni";
import { Chuhme, Nakratko, Promyana, Vrazva } from "./SekciiA";
import { Krai, Podpis, Posle, Vaprosi } from "./SekciiB";
import { DemoDiorama } from "@/components/scena3d/demo/DemoDiorama";
import dk from "@/components/scena3d/demo/zakachane.module.css";

type Cyalo = { s: Sastoyanie; run: number };

function reduktor(c: Cyalo, a: Deistvie): Cyalo {
  const s = c.s;
  switch (a.t) {
    case "idi": {
      const n = Math.max(0, Math.min(STAPKI.length - 1, a.n));
      const vidyani = s.vidyani.includes(n) ? s.vidyani : [...s.vidyani, n];
      // Скок напред без одобрение: показваме одобрения път, за да е цяла историята.
      const vlyazal = s.vlyazal || n >= 4;
      if (n >= 2 && s.reshenie !== "odobren")
        return { ...c, s: { ...s, stapka: n, vidyani, vlyazal, reshenie: "odobren", platil: true } };
      return { ...c, s: { ...s, stapka: n, vidyani, vlyazal } };
    }
    case "reshi":
      return { ...c, s: { ...s, reshenie: a.r } };
    case "vrani":
      return { ...c, s: { ...s, reshenie: null, platil: false } };
    case "platil":
      return { ...c, s: { ...s, platil: true } };
    case "vlez":
      return { ...c, s: { ...s, vlyazal: true } };
    case "stefanOpit":
      return { ...c, s: { ...s, stefanOpit: true } };
    case "stefanPlati":
      return { ...c, s: { ...s, stefanPlatil: true } };
    case "pravila":
      return { ...c, s: { ...s, pravila: a.p } };
    case "otnachalo":
      return { s: NACHALO, run: c.run + 1 };
  }
}

function kamDemoto() {
  document.getElementById("demo")?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
}

export function FitnesDemo() {
  const [c, d] = useReducer(reduktor, { s: NACHALO, run: 0 });
  const o = otchet(c.s);

  function otnachalo() {
    d({ t: "otnachalo" });
    kamDemoto();
  }

  return (
    <div className={st.koren}>
      <header className={st.hero}>
        <div className={`${st.obvivka} ${st.heroMrezha}`}>
          <div>
            <p className={st.nadzaglavie}>За собственика на fitnesdobavki.bg и фитнеса в Казанлък</p>
            <h1 className={st.h1}>Фитнесът пуска само хората, които си одобрил</h1>
            <DemoDiorama tema="fitnes" ton="svetlo" kade="telefon" className={dk.podH1} />
            <p className={st.podzaglavie}>
              С Теодор Стоев се видяхте на 11.12. Ето как ще изглежда при теб: новият човек пуска молба със селфи от телефона,
              ти натискаш „Одобри“, той плаща с карта и влиза с QR код. Без чипове на ръка и без човек на входа.
            </p>
            <div className={st.heroButoni}>
              <button type="button" className={`${st.btn} ${st.btnGlaven}`} onClick={kamDemoto}>
                ▶ Пусни молбата на един нов човек
              </button>
            </div>
            <p className={st.sledvashta}>Следващата стъпка: Теодор Стоев ще ти се обади, за да видите вратите на входа.</p>
          </div>
          <div className={dk.kolona}>
            <DemoDiorama tema="fitnes" ton="svetlo" kade="desktop" />
            <div className={st.heroKarta} aria-hidden>
            <div className={st.heroIzvestie}>🔔 Нова молба · {NOV.molbaV}</div>
            <div className={st.molbaKarta}>
              <Avatar inic={NOV.inic} golyam />
              <div>
                <b>{NOV.ime}</b>
                <small>иска месечна карта</small>
              </div>
            </div>
            <div className={st.heroNatisnat}>✅ Одобри</div>
            <div className={st.heroVrata}>
              <span className={st.kraiSvetlina} />
              <b>Вратата го пуска · {NOV.vlyazalV}</b>
            </div>
          </div>
          </div>
        </div>
      </header>

      <Chuhme />

      <section className={`${st.sekcia} ${st.sekciaDemo}`} aria-labelledby="demo-z">
        <div className={st.obvivka}>
          <h2 id="demo-z" className={st.h2}>
            Един ден от фитнеса, на два телефона
          </h2>
          <p className={st.sekciaPod}>Натискай бутоните в рамката. Можеш да скачаш между екраните от менюто.</p>
          <Rama key={c.run} s={c.s} d={d} />
        </div>
      </section>

      <Nakratko />
      <Promyana />
      <Vrazva />
      <Posle />
      <Vaprosi />
      <Krai vlezli={o.vlezli} otnachalo={otnachalo} />
      <Podpis />
    </div>
  );
}

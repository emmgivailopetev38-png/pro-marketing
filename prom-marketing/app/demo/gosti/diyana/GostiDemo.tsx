"use client";

import { useReducer } from "react";
import st from "./gosti.module.css";
import { NACHALO, NOSHT, STAPKI, type Sastoyanie } from "./danni";
import { Rama } from "./Rama";
import { maloDvizhenie, type Deistvie } from "./obshti";
import { Chuhme, Nakratko, Promyana, Vrazva } from "./SekciiA";
import { Krai, Podpis, Posle, Vaprosi } from "./SekciiB";
import { DemoDiorama } from "@/components/scena3d/demo/DemoDiorama";
import dk from "@/components/scena3d/demo/zakachane.module.css";

type Cyalo = { s: Sastoyanie; run: number };

function reduktor(c: Cyalo, a: Deistvie): Cyalo {
  const s = c.s;
  const nov = (x: Partial<Sastoyanie>): Cyalo => ({ ...c, s: { ...s, ...x } });
  switch (a.t) {
    case "idi": {
      const n = Math.max(0, Math.min(STAPKI.length - 1, a.n));
      const vidyani = s.vidyani.includes(n) ? s.vidyani : [...s.vidyani, n];
      // Скок напред: нощта е минала, за да е цяла историята в отчета.
      return nov({ stapka: n, vidyani, potok: n > 0 ? NOSHT.length : s.potok });
    }
    case "potokNapred":
      return nov({ potok: Math.min(NOSHT.length, s.potok + 1) });
    case "pauza":
      return nov({ pauza: !s.pauza });
    case "pokaziVsichko":
      return s.potok >= NOSHT.length ? c : nov({ potok: NOSHT.length, pauza: false });
    case "bg":
      return nov({ bg: a.v });
    case "kogaTarsi":
      return nov({ kogaTarsi: a.v });
    case "nastanyavane":
      return nov({ nastanyavane: a.v });
    case "napuskane":
      return nov({ napuskane: a.v });
    case "lyubimci":
      return nov({ lyubimci: a.v });
    case "vapros":
      return nov({ vapros: a.v });
    case "dzhakuzi":
      return s.dzhakuzi ? c : nov({ dzhakuzi: a.v });
    case "otnachalo":
      return { s: NACHALO, run: c.run + 1 };
  }
}

function kamDemoto() {
  document.getElementById("demo")?.scrollIntoView({ behavior: maloDvizhenie() ? "auto" : "smooth", block: "start" });
}

export function GostiDemo() {
  const [c, d] = useReducer(reduktor, { s: NACHALO, run: 0 });

  function otnachalo() {
    d({ t: "otnachalo" });
    kamDemoto();
  }

  return (
    <div className={st.koren}>
      <header className={st.hero}>
        <div className={`${st.obvivka} ${st.heroMrezha}`}>
          <div>
            <p className={st.nadzaglavie}>За Дияна · двата апартамента под наем в Кабакум</p>
            <h1 className={st.h1}>Гостите получават отговор по всяко време. Ти разбираш само за важното.</h1>
            <DemoDiorama tema="gosti" ton="svetlo" kade="telefon" className={dk.podH1} />
            <p className={st.podzaglavie}>
              С Георги Мандаджиев се чухте в понеделник, 14.12. Ето как ще изглежда при теб: гостът пише по всяко време, на своя
              език. AI асистентът отговаря с указанията за твоя апартамент. Когато трябваш ти, получаваш едно
              известие.
            </p>
            <div className={st.heroButoni}>
              <button type="button" className={`${st.btn} ${st.btnGlaven}`} onClick={kamDemoto}>
                ▶ Пусни една нощ на апартаментите
              </button>
            </div>
            <p className={st.sledvashta}>
              Следващата стъпка: в четвъртък, 17.12, в 19:00 разглеждаме демото заедно с Георги Мандаджиев.
            </p>
          </div>
          <div className={dk.kolona}>
            <DemoDiorama tema="gosti" ton="svetlo" kade="desktop" />
            <div className={st.heroKarta} aria-hidden>
            <div className={st.heroGlava}>21:52 · 🇩🇪 Йонас · Ап. 1 · примерно</div>
            <div className={st.mehGost}>
              <p className={st.mehTekst}>Die Kochplatte geht nicht an.</p>
              <p className={st.mehPrevod}>🇧🇬 Котлонът не се включва.</p>
            </div>
            <div className={st.mehAz}>
              <p className={st.mehTekst}>🤖 Отговор след 8 секунди, със стъпките за котлона в Ап. 1.</p>
            </div>
            <div className={st.mehGost}>
              <p className={st.mehTekst}>21:58 · Funktioniert, danke! 👍</p>
            </div>
            <div className={st.heroGotovo}>✓ Решено без теб</div>
          </div>
          </div>
        </div>
      </header>

      <Chuhme />

      <section className={`${st.sekcia} ${st.sekciaDemo}`} aria-labelledby="demo-z">
        <div className={st.obvivka}>
          <h2 id="demo-z" className={st.h2}>
            Една нощ на двата апартамента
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
      <Krai otnachalo={otnachalo} />
      <Podpis />
    </div>
  );
}

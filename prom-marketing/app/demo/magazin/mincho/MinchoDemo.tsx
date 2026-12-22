"use client";

import { useReducer } from "react";
import st from "./mincho.module.css";
import { NACHALO, STAPKI, evro, poIztochnik, type Sastoyanie } from "./danni";
import { Rama, type Deistvie } from "./Rama";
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
      // Скок към продуктите без избран източник: показваме Facebook.
      const izbran = n >= 2 && !s.izbran ? "fb" : s.izbran;
      return { ...c, s: { ...s, stapka: n, vidyani, izbran } };
    }
    case "izberi": {
      // От лентите по източник натискането води направо към продуктите.
      if (s.stapka === 1) {
        const vidyani = s.vidyani.includes(2) ? s.vidyani : [...s.vidyani, 2];
        return { ...c, s: { ...s, izbran: a.iz, stapka: 2, vidyani } };
      }
      return { ...c, s: { ...s, izbran: a.iz } };
    }
    case "odobriSeo":
      return s.odobreniSeo.includes(a.id) ? c : { ...c, s: { ...s, odobreniSeo: [...s.odobreniSeo, a.id] } };
    case "rezhim":
      return { ...c, s: { ...s, rezhim: a.r } };
    case "video":
      return { ...c, s: { ...s, videoOdobreno: true } };
    case "otnachalo":
      return { s: NACHALO, run: c.run + 1 };
  }
}

function kamDemoto() {
  document.getElementById("demo")?.scrollIntoView({
    behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    block: "start",
  });
}

export function MinchoDemo() {
  const [c, d] = useReducer(reduktor, { s: NACHALO, run: 0 });
  const iz = poIztochnik();
  const max = Math.max(...iz.map((x) => x.oborot));

  function dispatch(a: Deistvie) {
    if (a.t === "otnachalo") kamDemoto();
    d(a);
  }

  function pusni() {
    if (c.s.stapka === 0) d({ t: "idi", n: 1 });
    kamDemoto();
  }

  return (
    <div className={st.koren}>
      <header className={st.hero}>
        <div className={`${st.obvivka} ${st.heroMrezha}`}>
          <div>
            <p className={st.nadzaglavie}>За Минчо · Фитнес добавки бг · онлайн магазин</p>
            <h1 className={st.h1}>В понеделник в 8:00 виждаш кое ти носи поръчките</h1>
            <DemoDiorama tema="magazin" ton="svetlo" kade="telefon" className={dk.podH1} />
            <p className={st.podzaglavie}>
              С Теодор Стоев се видяхте на 11.12. Ето какво ще виждаш за магазина си: едно табло показва откъде дойде всяка поръчка и
              колко се върна от рекламата. SEO текстовете и видеата за продуктите ги подготвя асистентът, ти само одобряваш.
            </p>
            <div className={st.heroButoni}>
              <button type="button" className={`${st.btn} ${st.btnGlaven}`} onClick={pusni}>
                ▶ Виж откъде дойдоха поръчките
              </button>
            </div>
            <p className={st.sledvashta}>Следващата стъпка: втори разговор с Теодор Стоев, на който решавате откъде таблото да чете данните.</p>
          </div>
          <div className={dk.kolona}>
            <DemoDiorama tema="magazin" ton="svetlo" kade="desktop" />
            <div className={st.heroKarta} aria-hidden>
            <div className={st.heroIzvestie}>📊 Седмицата е сметната · 8:00</div>
            {iz.map((x) => (
              <span key={x.id} className={st.miniRed} data-iz={x.id}>
                <span>{x.kratko}</span>
                <span className={st.miniPat}>
                  <span style={{ width: `${(x.oborot / max) * 100}%` }} />
                </span>
                <span>{evro(x.oborot)}</span>
              </span>
            ))}
            <p className={st.heroFb}>📣 {iz.find((x) => x.id === "fb")!.izrechenie}</p>
            <small className={st.heroPrimerno}>примерни числа</small>
          </div>
          </div>
        </div>
      </header>

      <Chuhme />

      <section className={`${st.sekcia} ${st.sekciaDemo}`} aria-labelledby="demo-z">
        <div className={st.obvivka}>
          <h2 id="demo-z" className={st.h2}>
            Една твоя сутрин с таблото
          </h2>
          <p className={st.sekciaPod}>Натискай бутоните в рамката. Можеш да скачаш между екраните от менюто.</p>
          <Rama key={c.run} s={c.s} d={dispatch} />
        </div>
      </section>

      <Nakratko />
      <Promyana />
      <Vrazva />
      <Posle />
      <Vaprosi />
      <Krai otnachalo={() => dispatch({ t: "otnachalo" })} />
      <Podpis />
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import { STILOVE, kartaNaKlienta, ostavat, parvi, protivorechiya, resheniaPoStai, url3d, broiOtgovoreni } from "./brif";
import { Klienti } from "./Klienti";
import { BROY, VAPROSI, type Otgovori } from "./vaprosi";
import st from "./klient.module.css";

export type Analiz = "chaka" | "chete" | "gotovo";

function Chete({ onGotovo }: { onGotovo: () => void }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    const namal = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const id = setInterval(() => setN((x) => Math.min(BROY, x + (namal ? BROY : 1))), namal ? 10 : 50);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    if (n >= BROY) onGotovo();
  }, [n, onGotovo]);
  const tek = VAPROSI[Math.max(0, Math.min(n, BROY) - 1)];
  return (
    <div className={st.agent} role="status" aria-live="polite">
      <p className={st.agentZ}>🤖 Агентът чете {BROY}-те отговора…</p>
      <div className={st.prog} aria-hidden="true"><span style={{ width: `${(n / BROY) * 100}%` }} /></div>
      <p className={st.agentRed}>{n}/{BROY} · {tek.t}</p>
      <button type="button" className={`${st.btn} ${st.btnTih} ${st.btnMalak}`} onClick={onGotovo}>⏩ Покажи края</button>
    </div>
  );
}

type Props = {
  otg: Otgovori;
  analiz: Analiz;
  setAnaliz: (a: Analiz) => void;
  otvori: () => void;
  dopalneno: boolean;
};

export function Brif({ otg, analiz, setAnaliz, otvori, dopalneno }: Props) {
  const broi = broiOtgovoreni(otg);
  if (analiz === "chaka") {
    return (
      <div className={st.dok}>
        <h2 className={st.dokH}>Тук офисът получава готовия бриф</h2>
        <p className={st.telP}>Клиентът отговаря сам. Агентът подрежда отговорите по стаи, хваща противоречията и строи 3-те варианта в 3D.</p>
        <p className={st.dreben}>Сега клиентът е на {broi} от {BROY} въпроса.</p>
        <button type="button" className={`${st.btn} ${st.btnGlaven}`} onClick={otvori}>Виж готовия бриф</button>
      </div>
    );
  }
  if (analiz === "chete") return <Chete onGotovo={() => setAnaliz("gotovo")} />;

  const stil = STILOVE[parvi(otg, "stil") ?? "C"] ?? STILOVE.C;
  const protiv = protivorechiya(otg);
  const ostava = ostavat(otg);
  return (
    <>
      <p className={st.izvestie} role="status">🔔 Мария завърши въпросите ({broi}/{BROY}). Брифът е готов.</p>
      <article className={st.dok} aria-labelledby="brif-h">
        <header className={st.dokGlava}>
          <p className={st.dokMarka}>СЛЪНЧЕВ КВАРТАЛ · бриф за купувача</p>
          <h2 id="brif-h" className={st.dokH}>Мария Иванова · вход Б, ап. 12 <small>(имена и адрес примерно)</small></h2>
          <p className={st.dreben}>🤖 Сглобен от агента от {broi} отговора.{dopalneno ? " Липсващите отговори са примерни." : ""}</p>
        </header>

        <section className={st.dokSekcia}>
          <h3 className={st.h3}>Клиентът</h3>
          <ul className={st.redove}>{kartaNaKlienta(otg).map((r) => <li key={r}>{r}</li>)}</ul>
        </section>

        <section className={st.dokSekcia}>
          <h3 className={st.h3}>Избраният стил</h3>
          <div className={st.stilRed}>
            <span className={st.mostraGolyama} aria-hidden="true">{stil.mostra.map((c) => <i key={c} style={{ background: c }} />)}</span>
            <p><b>{stil.ime}</b><br />{stil.opis}</p>
          </div>
        </section>

        <section className={st.dokSekcia}>
          <h3 className={st.h3}>Решенията по стаи</h3>
          <div className={st.staiMrezha}>
            {resheniaPoStai(otg).map((s) => (
              <div key={s.ime} className={st.staya}>
                <h4><span aria-hidden="true">{s.ikona}</span> {s.ime}</h4>
                {s.redove.map((r) => <p key={r}>{r}</p>)}
              </div>
            ))}
          </div>
        </section>

        <section className={st.dokSekcia} aria-labelledby="flag-h">
          <h3 id="flag-h" className={st.h3}>
            {protiv.length ? `⚠ Агентът хвана ${protiv.length} ${protiv.length === 1 ? "нещо" : "неща"} за уточняване` : "✓ Агентът не намери противоречия"}
          </h3>
          {protiv.map((p) => (
            <div key={p.id} className={st.flag}>
              <b>{p.zaglavie}</b>
              <p>{p.tekst}</p>
              <p className={st.predl}>{p.predlozhenie}</p>
            </div>
          ))}
          <p className={st.dreben}>Смени отговор във входа и предупрежденията се сменят.</p>
        </section>

        <section className={st.dokSekcia} aria-labelledby="ost-h">
          <h3 id="ost-h" className={st.h3}>{ostava.length === 0 ? "Няма отворени въпроси за срещата" : ostava.length === 1 ? "Остава 1 въпрос за срещата" : `Остават ${ostava.length} въпроса за срещата`}</h3>
          <ul className={st.redove}>{ostava.slice(0, 8).map((v) => <li key={v.id}>{v.t}</li>)}</ul>
        </section>

        <a className={`${st.btn} ${st.btnGlaven} ${st.btnGolyam}`} href={url3d(otg)}>
          ▶ Виж 3-те варианта в 3D, построени от отговорите
        </a>
      </article>
      <Klienti />
    </>
  );
}

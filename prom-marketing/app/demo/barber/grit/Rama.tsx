"use client";

import { useState, type RefObject } from "react";
import { EkranAkademia } from "./EkranAkademia";
import { EkranGrafik } from "./EkranGrafik";
import { EkranKarton } from "./EkranKarton";
import { EkranKlub } from "./EkranKlub";
import { EkranNachalo } from "./EkranNachalo";
import { EkranNeyavili } from "./EkranNeyavili";
import { EkranOtchet } from "./EkranOtchet";
import { EkranOtzivi } from "./EkranOtzivi";
import { EkranSadarzhanie } from "./EkranSadarzhanie";
import { EkranVrashtane } from "./EkranVrashtane";
import { Recepcionist } from "./Recepcionist";
import { Vodach } from "./Vodach";
import { MODULI, VODACH, type EkranId } from "./danni";
import type { Grit } from "./useGrit";
import st from "./grit.module.css";

/* Системата в рамка като истински софтуер: лента с часовник на деня,
   меню с модулите (под всеки пише за кого е), екранът и водачът. */

const VSICHKI: EkranId[] = ["nachalo", ...MODULI.map((m) => m.id)];

function chasNa(e: EkranId) {
  return e === "nachalo" ? VODACH[0].chas : (MODULI.find((m) => m.id === e)?.chas ?? "08:00");
}
function dyal(chas: string) {
  const [h, m] = chas.split(":").map(Number);
  return Math.round(((h * 60 + m) / 1440) * 100);
}

export function Rama({ g, ramaRef, kamKraya }: { g: Grit; ramaRef: RefObject<HTMLElement | null>; kamKraya: () => void }) {
  const [menyu, setMenyu] = useState(false);
  const chas = chasNa(g.ekran);
  const otvori = (e: EkranId) => {
    g.otvori(e);
    setMenyu(false);
  };

  const ekrani: Record<EkranId, React.ReactNode> = {
    nachalo: <EkranNachalo g={g} />,
    recepcionist: <Recepcionist g={g} />,
    grafik: <EkranGrafik g={g} />,
    vrashtane: <EkranVrashtane g={g} />,
    neyavili: <EkranNeyavili g={g} />,
    karton: <EkranKarton g={g} />,
    otzivi: <EkranOtzivi g={g} />,
    klub: <EkranKlub />,
    akademia: <EkranAkademia />,
    sadarzhanie: <EkranSadarzhanie />,
    otchet: <EkranOtchet g={g} />,
  };

  return (
    <section id="sistema" className={st.rama} ref={ramaRef} aria-label="GRIT OS, примерна система">
      <header className={st.lenta}>
        <div className={st.lentaLyavo}>
          <span className={st.logo}>
            GRIT <b>OS</b>
          </span>
          <span className={st.simulacia}>▶ Симулация</span>
        </div>
        <span className={st.chasovnik} aria-label={`Часът в историята: ${chas}`}>
          🕐 {chas}
        </span>
        <button
          type="button"
          className={st.menyuBtn}
          aria-expanded={menyu}
          aria-controls="grit-menyu"
          onClick={() => setMenyu((v) => !v)}
        >
          {menyu ? "✕ Затвори" : "☰ Меню"}
        </button>
        <div className={st.denLenta} aria-hidden="true">
          <i style={{ left: `${dyal(chas)}%` }} />
        </div>
      </header>

      <div className={st.telo}>
        <nav id="grit-menyu" className={`${st.menyu} ${menyu ? st.menyuOtvoreno : ""}`} aria-label="Модули">
          <button
            type="button"
            className={`${st.menyuEl} ${g.ekran === "nachalo" ? st.menyuAktivno : ""}`}
            onClick={() => otvori("nachalo")}
          >
            <span className={st.menyuIkona}>🏠</span>
            <span className={st.menyuTekst}>
              <b>Началото</b>
              <small>всички 10 модула накуп</small>
            </span>
          </button>
          {MODULI.map((m) => (
            <button
              key={m.id}
              type="button"
              className={`${st.menyuEl} ${g.ekran === m.id ? st.menyuAktivno : ""}`}
              aria-current={g.ekran === m.id ? "page" : undefined}
              onClick={() => otvori(m.id)}
            >
              <span className={st.menyuIkona}>{m.ikona}</span>
              <span className={st.menyuTekst}>
                <b>{m.ime}</b>
                <small>{m.zaKogo}</small>
              </span>
              {g.vidyani.includes(m.id) && <span className={st.menyuVidyan}>✓</span>}
            </button>
          ))}
        </nav>

        <div className={st.glavno}>
          {VSICHKI.map((e) => (
            <div key={e} className={st.ekran} hidden={g.ekran !== e}>
              {ekrani[e]}
            </div>
          ))}
          <Vodach g={g} kamKraya={kamKraya} />
        </div>
      </div>
    </section>
  );
}

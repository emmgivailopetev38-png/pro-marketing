"use client";

import dynamic from "next/dynamic";
import { useCallback, useState } from "react";
import { P, PRODUKTI, evro, kolTekst, stapka } from "./danni";
import { Lenivo3D } from "./Lenivo3D";
import { dobaviProdukt } from "./sklad";
import st from "./stil.module.css";

const Vitrina3D = dynamic(() => import("./Vitrina3D"), { ssr: false, loading: () => <div className={st.triZarezhda}>Палим лампите на витрината…</div> });

/** Витрината: отгоре 3D, отдолу табелките (работят и без 3D). Натиснат продукт → карта с „Добави“. */
export function Vitrina() {
  const [izbran, setIzbran] = useState<string | null>(null);
  const [dobaven, setDobaven] = useState("");
  const izberi = useCallback((id: string) => {
    setIzbran(id);
    setDobaven("");
  }, []);
  const p = izbran ? P[izbran] : null;

  return (
    <section id="vitrina" className={st.sekciya} aria-labelledby="vitrina-h">
      <div className={st.vatreshno}>
        <p className={st.znak}>Витрината в 3D</p>
        <h2 id="vitrina-h" className={st.h2}>Витрината</h2>
        <p className={st.vavod}>Клиентът разглежда продуктите като в магазина и поръчва от телефона. Цените са примерни, в евро.</p>
      </div>

      <Lenivo3D className={st.triMyasto} rezerva={<div className={st.triZarezhda}>3D витрината се показва на устройства с WebGL. Продуктите са и отдолу.</div>}>
        <Vitrina3D onIzberi={izberi} />
      </Lenivo3D>

      <div className={st.vatreshno}>
        {p && (
          <div className={st.produktKarta} role="region" aria-live="polite" aria-label={p.ime}>
            <div>
              <h3>{p.ime}</h3>
              <p className={st.tih}>{p.opis}</p>
              <p className={st.cena}>
                {evro(p.cena)}
                <small>{p.ed === "kg" ? " /кг" : " бр."}</small>
              </p>
            </div>
            <div className={st.btnRed}>
              <button
                type="button"
                className={st.btn}
                onClick={() => {
                  dobaviProdukt(p.id, stapka(p));
                  setDobaven(p.ime);
                }}
              >
                Добави {kolTekst(p, stapka(p))}
              </button>
              <button type="button" className={`${st.btn} ${st.btnPrazen}`} onClick={() => setIzbran(null)}>
                Затвори
              </button>
            </div>
            {dobaven && (
              <p className={st.ok} role="status">
                ✓ {dobaven} е в количката
              </p>
            )}
          </div>
        )}

        <ul className={st.reshetka}>
          {PRODUKTI.map((x) => (
            <li key={x.id}>
              <button type="button" className={st.tabelka} aria-pressed={izbran === x.id} onClick={() => izberi(x.id)}>
                <span className={st.tabelkaIme}>{x.ime}</span>
                <span className={st.tabelkaCena}>
                  {evro(x.cena)}
                  <small>{x.ed === "kg" ? "/кг" : " бр."}</small>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

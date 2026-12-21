"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { K, KUTII, P, cenaKutiya, evro, kolTekst } from "./danni";
import { Lenivo3D } from "./Lenivo3D";
import { dobaviKutiya } from "./sklad";
import st from "./stil.module.css";

const Kutiya3D = dynamic(() => import("./Kutiya3D"), { ssr: false, loading: () => <div className={st.kutiya3d} /> });

/** Готовите кутии: сменяш кутията и 3D капакът се отваря с новото съдържание. */
export function Kutii() {
  const [izbrana, setIzbrana] = useState(KUTII[0].id);
  const [dobavena, setDobavena] = useState("");
  const k = K[izbrana];
  const c = cenaKutiya(k);

  return (
    <section id="kutii" className={st.sekciya} aria-labelledby="kutii-h">
      <div className={st.vatreshno}>
        <p className={st.znak}>Кутиите в 3D</p>
        <h2 id="kutii-h" className={st.h2}>Готови кутии</h2>
        <p className={st.vavod}>Готови комплекти от продуктите на витрината. Сменяш кутията и капакът се отваря с нея.</p>

        <div className={st.dveKoloni}>
          <Lenivo3D className={st.kutiyaMyasto} rezerva={<div className={`${st.kutiya3d} ${st.rezerva}`}>{k.ime}</div>}>
            <Kutiya3D kutiya={izbrana} />
          </Lenivo3D>

          <div>
            <div className={st.chipove} role="radiogroup" aria-label="Избери кутия">
              {KUTII.map((x) => (
                <button
                  key={x.id}
                  type="button"
                  role="radio"
                  aria-checked={izbrana === x.id}
                  className={st.chip}
                  onClick={() => {
                    setIzbrana(x.id);
                    setDobavena("");
                  }}
                >
                  {x.ime}
                </button>
              ))}
            </div>
            <div className={st.karta}>
              <h3>{k.ime}</h3>
              <p className={st.tih}>{k.kratko}</p>
              <ul className={st.sastav}>
                {k.sastav.map((r) => (
                  <li key={r.id}>
                    <span>{P[r.id].ime}</span>
                    <span>{kolTekst(P[r.id], r.kol)}</span>
                  </li>
                ))}
              </ul>
              <p className={st.cena}>
                <s>{evro(Math.round(c.stara))}</s> {evro(c.nova)}
              </p>
              <p className={st.tih}>Отстъпката за кутия е примерна.</p>
              <button
                type="button"
                className={st.btn}
                onClick={() => {
                  dobaviKutiya(izbrana);
                  setDobavena(k.ime);
                }}
              >
                Добави кутията · {evro(c.nova)}
              </button>
              {dobavena && (
                <p className={st.ok} role="status">
                  ✓ {dobavena} е в количката
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

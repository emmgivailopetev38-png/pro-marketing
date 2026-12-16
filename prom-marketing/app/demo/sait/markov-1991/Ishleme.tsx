"use client";

import { useState } from "react";
import o from "./osnova.module.css";
import st from "./sekcii2.module.css";
import { ISHLEME_IZDELIA, ISHLEME_MESO, KONTAKT, evro } from "./danni";

const MIN_KG = 30;

/** Ишлеме: избираш изделие и колко кг от всяко месо и виждаш сметката по техните цени за месото. */
export function Ishleme() {
  const [izdelie, setIzdelie] = useState("Луканка");
  const [kg, setKg] = useState<Record<string, number>>({ svinsko: 30 });
  const obshtoKg = Object.values(kg).reduce((a, b) => a + b, 0);
  const suma = ISHLEME_MESO.reduce((a, m) => a + (kg[m.id] ?? 0) * m.cena, 0);

  return (
    <section id="ishleme" className={`${o.sekciya} ${st.ishleme}`} aria-labelledby="ish-h">
      <div className={o.vatreshno}>
        <h2 id="ish-h" className={o.h2}>Ишлеме по твоята рецепта</h2>
        <p className={o.vavod}>Правим луканка, суджук, шпеков салам и чоризо по твоя рецепта. Ти избираш месото и подправките. Минимум {MIN_KG} кг от артикул.</p>

        <div className={st.ishRazp}>
          <div>
            <p className={st.etiketMalak} id="ish-izd">Какво да приготвим</p>
            <div className={st.chipoveSvetli} role="radiogroup" aria-labelledby="ish-izd">
              {ISHLEME_IZDELIA.map((x) => (
                <button key={x} type="button" role="radio" aria-checked={izdelie === x} onClick={() => setIzdelie(x)}>
                  {x}
                </button>
              ))}
            </div>
            <p className={st.etiketMalak}>Месо, в килограми (цените са за 1 кг с ДДС)</p>
            <div className={st.mesa}>
              {ISHLEME_MESO.map((m) => (
                <label key={m.id} className={st.meso}>
                  <span>
                    {m.ime} <small>{evro(m.cena)}/кг</small>
                  </span>
                  <input type="range" min={0} max={100} step={1} value={kg[m.id] ?? 0} onChange={(e) => setKg({ ...kg, [m.id]: Number(e.target.value) })} aria-label={`${m.ime} месо в килограми`} />
                  <output>{kg[m.id] ?? 0} кг</output>
                </label>
              ))}
            </div>
          </div>

          <div className={st.smetkaIsh} aria-live="polite">
            <p className={st.etiketMalak}>Твоята рецепта</p>
            <p className={st.ishIzd}>{izdelie}</p>
            <p>
              Месо общо: <b>{obshtoKg} кг</b>
            </p>
            <p className={st.ishSuma}>{evro(suma)}</p>
            <p className={st.tihMalko}>Ориентировъчно, само за месото по цените от сайта. Търговският отдел потвърждава крайната сума по телефона.</p>
            {obshtoKg < MIN_KG && <p className={st.preduprezhdenie}>Минимумът е {MIN_KG} кг от артикул. Още {MIN_KG - obshtoKg} кг.</p>}
            <a className={o.btn} href={KONTAKT.miroslav.href}>
              Обади се на Мирослав
            </a>
            <p className={st.tihMalko}>{KONTAKT.miroslav.tel} · търговски отдел</p>
          </div>
        </div>
      </div>
    </section>
  );
}

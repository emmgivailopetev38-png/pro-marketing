"use client";

import Image from "next/image";
import { useState } from "react";
import st from "./stai.module.css";
import { NOVA_GODINA, SNIMKA, STAI } from "./sait-danni";
import { evro } from "./smetki";

/* Стаите (без цени на нощувка, на сайта им няма) и новогодишният пакет с истинските цени. */

export function Stai() {
  const [zapitani, setZapitani] = useState<Record<string, boolean>>({});

  return (
    <section id="s-stai" className={st.stai} aria-labelledby="stai-z">
      <h2 id="stai-z" className={st.zagl}>
        Стаи и апартаменти
      </h2>
      <p className={st.uvod}>Настаняване след 14:00, освобождаване до 12:00.</p>
      <ul className={st.karti}>
        {STAI.map((s) => (
          <li key={s.id} className={st.karta}>
            <div className={st.snimkaKutia}>
              <Image src={s.snimka} alt={s.ime} fill sizes="(max-width: 700px) 92vw, 340px" className={st.snimka} />
            </div>
            <div className={st.tyalo}>
              <h3 className={st.ime}>{s.ime}</h3>
              <p className={st.kap}>{s.kapacitet}</p>
              <p>{s.opisanie}</p>
              <ul className={st.udobstva}>
                {s.udobstva.map((u) => (
                  <li key={u}>{u}</li>
                ))}
              </ul>
              {zapitani[s.id] ? (
                <p className={st.gotovo}>Запитването е при рецепцията ✓ · симулация</p>
              ) : (
                <button type="button" className={st.btnKontur} onClick={() => setZapitani((z) => ({ ...z, [s.id]: true }))}>
                  Запитване
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>

      <article className={st.ng}>
        <div className={st.ngSnimka}>
          <Image src={SNIMKA("lobi-2")} alt="Лобито на хотела" fill sizes="(max-width: 800px) 100vw, 460px" className={st.snimka} />
        </div>
        <div className={st.ngTyalo}>
          <h3 className={st.ngZagl}>Нова година 2027</h3>
          <p className={st.ngDati}>{NOVA_GODINA.dati}</p>
          <ul className={st.udobstva}>
            {NOVA_GODINA.vatre.map((v) => (
              <li key={v}>{v}</li>
            ))}
          </ul>
          <ul className={st.ngCeni}>
            {NOVA_GODINA.ceni.map((c) => (
              <li key={c.staya}>
                <span>{c.staya}</span>
                <b>{evro(c.centa).replace(",00", "")}</b>
              </li>
            ))}
          </ul>
          <p className={st.malko}>{NOVA_GODINA.belezhka}</p>
        </div>
      </article>
    </section>
  );
}

"use client";

import Image from "next/image";
import { useState } from "react";
import type { ZalaKey } from "../_zali3d/tipove";
import st from "./sait.module.css";
import { Korona } from "./Korona";
import { Relaks } from "./Relaks";
import { Restorant } from "./Restorant";
import { Rezervacia } from "./Rezervacia";
import { ADRES, SNIMKA } from "./sait-danni";
import { Stai } from "./Stai";
import { Zali } from "./Zali";

/* Демото на новия сайт в рамка като браузър. Вътре гласът е на хотела. */

const MENU = [
  { id: "s-stai", ime: "Стаи" },
  { id: "zali", ime: "Зали" },
  { id: "s-restorant", ime: "Ресторант „Лаута“" },
  { id: "s-relaks", ime: "Релакс клуб" },
  { id: "s-kontakti", ime: "Контакти" },
];

export function SaitDemo({
  zala,
  setZala,
  vlez,
  setVlez,
  govori,
}: {
  zala: ZalaKey;
  setZala: (z: ZalaKey) => void;
  vlez: number;
  setVlez: (f: (n: number) => number) => void;
  govori: () => void;
}) {
  const [menuOtvoreno, setMenuOtvoreno] = useState(false);

  return (
    <section id="sait" className={st.obkolka} aria-label="Демо на новия сайт на Парк Хотел Пловдив">
      <div className={st.brauzar}>
        <div className={st.adresLenta}>
          <span className={st.tochki} aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <span className={st.adres}>
            <span aria-hidden="true">🔒</span> parkhotelplovdiv.com
          </span>
          <span className={st.demoZnachka}>▶ Демо · примерен вид</span>
        </div>

        <div className={st.sait}>
          <header className={st.shapka}>
            <a href="#s-nachalo" className={st.logo} aria-label="Парк Хотел Пловдив, начало">
              <Korona className={st.logoKorona} />
              <span className={st.logoIme}>Park Hotel Plovdiv</span>
            </a>
            <nav className={st.menu} aria-label="Менюто на сайта">
              <button
                type="button"
                className={st.menuBtn}
                aria-expanded={menuOtvoreno}
                aria-controls="sait-menu"
                onClick={() => setMenuOtvoreno((o) => !o)}
              >
                {menuOtvoreno ? "✕ Затвори" : "☰ Меню"}
              </button>
              <ul id="sait-menu" className={menuOtvoreno ? st.menuSpisakOtvoren : st.menuSpisak}>
                {MENU.map((m) => (
                  <li key={m.id}>
                    <a href={`#${m.id}`} onClick={() => setMenuOtvoreno(false)}>
                      {m.ime}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
            <a href="#s-nachalo" className={st.rezervirai}>
              Резервирай
            </a>
          </header>

          <div id="s-nachalo" className={st.hero}>
            <Image src={SNIMKA("lobi-1")} alt="Лобито на Парк Хотел Пловдив" fill sizes="(max-width: 1120px) 100vw, 1120px" className={st.heroSnimka} />
            <div className={st.heroTekst}>
              <h2 className={st.heroZagl}>Сред дърветата на парк „Лаута“, в централната част на Пловдив</h2>
              <p className={st.heroPod}>54 стаи и апартаменти, конферентен център, ресторант „Лаута“ и Релакс клуб.</p>
            </div>
          </div>
          <Rezervacia />

          <Zali zala={zala} setZala={setZala} vlez={vlez} setVlez={setVlez} />
          <Restorant />
          <Stai />
          <Relaks />

          <footer id="s-kontakti" className={st.saitKrak}>
            <div className={st.krakMrezha}>
              <div>
                <p className={st.krakLogo}>
                  <Korona className={st.logoKorona} /> Park Hotel Plovdiv
                </p>
                <p>{ADRES}</p>
                <p>Рецепция 24 часа · безплатен паркинг до запълване · безжичен интернет</p>
              </div>
              <button type="button" className={st.btnZlato} onClick={govori}>
                📞 Обадете се на AI рецепцията
              </button>
            </div>
            <p className={st.krakMalko}>Демо на ProMarketing · снимките и текстовете са от сегашния сайт на хотела</p>
          </footer>

          <div className={st.plavasht}>
            <button type="button" className={st.plavashtBtn} onClick={govori}>
              📞 AI рецепция · 24 ч
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

"use client";

import { OTZIVI } from "./danni";
import { BalonAi, Glava, Primerno } from "./obshto";
import type { Grit } from "./useGrit";
import st from "./ekrani.module.css";

/* Отзиви: молба след ВСЯКО посещение (без филтриране на доволните), AI чернова
   на отговор за всеки отзив, под 4 звезди известява мениджъра. */

export function EkranOtzivi({ g }: { g: Grit }) {
  return (
    <div>
      <Glava ikona="⭐" ime="Отзиви" zaKogo="мениджърът" ai />
      <BalonAi kdo="🤖 AI · молба след посещение">
        Здравей! Аз съм AI асистентът на GRIT 🤖. Как мина при нас? Ще ни помогне, ако оставиш отзив в Google.
      </BalonAi>
      <p className={st.ekranTekst}>
        Молбата тръгва след всяко посещение. Google забранява да я пращаш само на доволните, затова не филтрираме.
      </p>
      <ul className={st.karti}>
        {OTZIVI.map((r) => {
          const s = g.otzivi[r.id] ?? 0;
          return (
            <li key={r.id} className={st.kartaRed}>
              <div className={st.kartaGore}>
                <b className={st.zvezdi} aria-label={`${r.zvezdi} звезди`}>
                  {"★".repeat(r.zvezdi)}
                  {"☆".repeat(5 - r.zvezdi)}
                </b>
                <Primerno />
                {r.zvezdi < 4 && <em className={`${st.znak} ${st.znakSvobod}`}>🔔 известие до мениджъра ✓</em>}
              </div>
              <p className={st.ekranTekst}>„{r.tekst}“</p>
              {s === 0 && (
                <button type="button" className={st.btn} onClick={() => g.stanaOtziv(r.id, 1)}>
                  🤖 AI чернова на отговор
                </button>
              )}
              {s >= 1 && <BalonAi kdo="🤖 AI · чернова за мениджъра">{r.chernova}</BalonAi>}
              {s === 1 && (
                <button type="button" className={st.btn} onClick={() => g.stanaOtziv(r.id, 2)}>
                  Одобрявам и пращам
                </button>
              )}
              {s === 2 && <p className={st.potvardeno}>✓ Отговорено от мениджъра</p>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

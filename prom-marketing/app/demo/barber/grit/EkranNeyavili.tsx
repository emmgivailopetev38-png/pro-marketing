"use client";

import { useState } from "react";
import { NEYAVILI } from "./danni";
import { BalonAi, Glava, Primerno } from "./obshto";
import { chasTekst, klyuch, majstorPo } from "./sastoyanie";
import type { Grit } from "./useGrit";
import st from "./ekrani.module.css";

/* Без неявили се: напомняне 24 ч и 2 ч преди, потвърждение с едно натискане,
   депозит за нови клиенти по избор. Освободеният час отива към листа за изчакване. */

type Stat = "potvarden" | "chaka" | "osvobodeno";

export function EkranNeyavili({ g }: { g: Grit }) {
  const [stat, setStat] = useState<Record<string, Stat>>(() =>
    Object.fromEntries(NEYAVILI.map((n) => [klyuch(n.den, n.majstor, n.chas), n.start as Stat])),
  );
  const [depozit, setDepozit] = useState(true);
  const chakashti = Object.values(stat).filter((s) => s === "chaka").length;
  const osvobodeni = NEYAVILI.filter((n) => stat[klyuch(n.den, n.majstor, n.chas)] === "osvobodeno");

  return (
    <div>
      <Glava ikona="🛡" ime="Без неявили се" zaKogo="рецепцията" />
      <p className={st.ekranTekst}>
        Напомняне 24 ч и 2 ч преди часа. Клиентът потвърждава с едно натискане. Утрешните часове <Primerno />:
      </p>
      <ul className={st.karti}>
        {NEYAVILI.map((n) => {
          const key = klyuch(n.den, n.majstor, n.chas);
          const s = stat[key];
          const z = g.grafik[key];
          const m = majstorPo(n.majstor);
          return (
            <li key={key} className={st.kartaRed}>
              <div className={st.kartaGore}>
                <b>
                  {chasTekst(n.chas)} · {z ? z.klient : "свободен час"}
                </b>
                <span>{m.kratko}</span>
                <em className={`${st.znak} ${s === "potvarden" ? st.znakOk : s === "osvobodeno" ? st.znakSvobod : ""}`}>
                  {s === "potvarden" ? "потвърден ✓" : s === "chaka" ? "чака потвърждение" : "освободен"}
                </em>
              </div>
              {s === "chaka" && (
                <div className={st.redBtn}>
                  <button type="button" className={st.btn} onClick={() => setStat((o) => ({ ...o, [key]: "potvarden" }))}>
                    Клиентът натисна „Идвам“
                  </button>
                  <button
                    type="button"
                    className={st.btnVtori}
                    onClick={() => {
                      setStat((o) => ({ ...o, [key]: "osvobodeno" }));
                      g.osvobodi(key);
                    }}
                  >
                    Няма отговор: освободи часа
                  </button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {osvobodeni.map((n) => (
        <BalonAi key={klyuch(n.den, n.majstor, n.chas)}>
          Освободи се час утре в {chasTekst(n.chas)} при {majstorPo(n.majstor).kratko}. Първият в листа за изчакване получава съобщение, а часът светва в графика.
        </BalonAi>
      ))}
      <p className={st.belezhka}>Чакат потвърждение: {chakashti}.</p>

      <div className={st.prevkluchvatel}>
        <button
          type="button"
          className={`${st.prevkl} ${depozit ? st.prevklVkl : ""}`}
          role="switch"
          aria-checked={depozit}
          onClick={() => setDepozit((v) => !v)}
        >
          <i />
          <span>Депозит за нови клиенти в петък вечер и събота (по избор)</span>
        </button>
        <p className={st.ekranTekst}>
          {depozit
            ? "Включен: нов клиент плаща депозит за час в петък вечер или в събота. Сумата я решаваш ти."
            : "Изключен: новите клиенти записват час без депозит."}
        </p>
      </div>
    </div>
  );
}

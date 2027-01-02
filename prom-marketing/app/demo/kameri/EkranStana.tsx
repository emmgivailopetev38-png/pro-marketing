"use client";

import { useState } from "react";
import type { Sabitie } from "./danni";
import { Kadar } from "./Kadar";
import { obektPo, vsichkiSabitia } from "./smetki";
import type { Den } from "./useKameri";
import st from "./ekrani.module.css";
import s from "./stana.module.css";

/* Стъпка 4: какво се е случило през деня. Маркираното го решава човек. */

const POPRAVEN = { kamera: "magazin-zala", opashka: 0, minavat: 2, maneken: "popraven" } as const;

export function EkranStana({ d }: { d: Den }) {
  const [otvoren, setOtvoren] = useState<string | null>("maneken");
  const sab = vsichkiSabitia(d.prag);
  const status = (x: Sabitie) => {
    if (x.vid === "greshka") return d.popraven ? { t: "поправено ✓", ok: true } : { t: "грешка на AI", ok: false };
    if (x.vid === "proveri" && !d.pregledani.includes(x.id)) return { t: "провери", ok: false };
    return { t: "наред е ✓", ok: true };
  };
  const chakat = d.ostavat;

  return (
    <div className={s.stana}>
      <p className={s.obobshtenie} aria-live="polite">
        <b>{sab.length} събития за деня.</b> {chakat === 0 ? "Записите са прегледани ✓" : `${chakat} ${chakat === 1 ? "чака" : "чакат"} теб.`}{d.popraven ? "" : " Има и 1 грешка на AI за поправяне."}
      </p>
      <ol className={s.spisak}>
        {sab.map((x) => {
          const akt = otvoren === x.id;
          const v = status(x);
          const kadar = x.vid === "greshka" && d.popraven ? POPRAVEN : x.kadar;
          return (
            <li key={x.id} className={`${s.sab} ${akt ? s.sabAkt : ""}`}>
              <button type="button" className={s.red} aria-expanded={akt} onClick={() => setOtvoren(akt ? null : x.id)}>
                <span className={s.mini} aria-hidden="true">
                  <Kadar opis={kadar} alt="" mini />
                </span>
                <span className={s.tekst}>
                  <small>
                    {x.chas}, {obektPo(x.obekt).kratko.toLowerCase()}
                  </small>
                  <b>{x.zaglavie}</b>
                  <span className={v.ok ? st.znakOk : st.znakProveri}>{v.t}</span>
                </span>
              </button>
              {akt ? (
                <div className={s.podrobno}>
                  <Kadar opis={kadar} alt={`Рисуван кадър от ${x.chas}: ${x.zaglavie}`} />
                  <p>{x.vid === "greshka" && d.popraven ? "Готово. Манекенът вече не се брои. Дневният брой е от линията на входа и остава същият." : x.tekst}</p>
                  {x.vid === "greshka" ? (
                    <button type="button" className={st.btn} onClick={d.popravi}>
                      {d.popraven ? "Върни грешката" : "Това е манекен"}
                    </button>
                  ) : null}
                  {x.vid === "proveri" ? (
                    <button type="button" className={st.btn} onClick={() => d.pregledai(x.id)}>
                      {d.pregledani.includes(x.id) ? "Върни за проверка" : "✓ Наред е"}
                    </button>
                  ) : null}
                </div>
              ) : null}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

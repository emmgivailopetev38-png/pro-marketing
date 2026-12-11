"use client";

import { CHASOVE, DNI, MAJSTORI, SALONI } from "./danni";
import { chasTekst, klyuch, svobodniNaMajstor } from "./sastoyanie";
import type { Grit } from "./useGrit";
import st from "./grit.module.css";

/* Графикът на салона от общото състояние. Всеки час е клетка с часа вътре:
   свободен (рамка), зает (тъмен), записан от AI (червен). Новият час свети. */

export function GrafikTabs({ g, dni }: { g: Grit; dni?: boolean }) {
  const { salon, den } = g.pogled;
  return (
    <div className={st.tabovePosoka}>
      <div className={st.tabove} role="group" aria-label="Салон">
        {SALONI.map((s) => (
        <button
          key={s.id}
          type="button"
          className={`${st.tab} ${salon === s.id ? st.tabAktiven : ""}`}
          aria-pressed={salon === s.id}
          onClick={() => g.setPogled({ salon: s.id, den })}
        >
          {s.ime}
        </button>
        ))}
      </div>
      {dni && (
        <div className={st.tabove} role="group" aria-label="Ден">
          {DNI.map((d) => (
            <button
              key={d.id}
              type="button"
              className={`${st.tab} ${den === d.id ? st.tabAktiven : ""}`}
              aria-pressed={den === d.id}
              onClick={() => g.setPogled({ salon, den: d.id })}
            >
              {d.ime}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function Grafik({ g, podrobno }: { g: Grit; podrobno?: boolean }) {
  const { salon, den } = g.pogled;
  const sv = g.sveti;
  return (
    <div className={st.grafik}>
      {MAJSTORI.filter((m) => m.salon === salon).map((m) => {
        const svobodni = svobodniNaMajstor(g.grafik, den, m.id);
        const parviChas = CHASOVE.find((c) => g.grafik[klyuch(den, m.id, c)]);
        const parvi = parviChas === undefined ? null : g.grafik[klyuch(den, m.id, parviChas)];
        return (
          <div key={m.id} className={st.majstor}>
            <p className={st.majstorIme}>{m.kratko}</p>
            <div className={st.kletki}>
              {CHASOVE.map((c) => {
                const key = klyuch(den, m.id, c);
                const z = g.grafik[key];
                const svetva = sv?.tip === "chas" && sv.key === key;
                const kl = [
                  st.kletka,
                  z ? (z.kak === "staro" ? st.zaeta : st.otAi) : st.svobodna,
                  svetva ? (sv.kak === "nov" ? st.svetiNov : st.svetiSvob) : "",
                ].join(" ");
                const opis = z ? `${chasTekst(c)}, ${z.klient}` : `${chasTekst(c)}, свободен`;
                return (
                  <span key={c} className={kl} role="img" aria-label={`${m.ime}, ${opis}`} title={opis}>
                    {c}
                  </span>
                );
              })}
            </div>
            {podrobno && (
              <p className={st.majstorMeta}>
                {m.ime}, {m.titla} · първи клиент {parviChas !== undefined && parvi ? `${chasTekst(parviChas)} ${parvi.klient}` : "няма"} · първи свободен {svobodni.length ? chasTekst(svobodni[0]) : "няма"}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}

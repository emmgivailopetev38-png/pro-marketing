"use client";

import { useState } from "react";
import { DIETI, SHOFYORI, UTRE } from "./danni";
import { Broi } from "./obshti";
import { METRO, MENU_UTRE, broevi, kg } from "./smetki";
import type { Den } from "./useDen";
import e from "./ekrani.module.css";

/* Кухнята: листът за утре се смята от маршрутите. Вторият таб е списъкът
   за Метро за седмицата, сметнат от менюто и порциите. */

export function EkranKuhnya({ d }: { d: Den }) {
  const [tab, setTab] = useState<"list" | "metro">("list");
  const b = broevi(d.promeni, UTRE);
  const belezhki = Object.entries(b.belezhki);

  return (
    <div>
      <div className={e.izborRed} role="tablist" aria-label="Кухнята">
        <button type="button" role="tab" aria-selected={tab === "list"} className={`${e.izborBtn} ${tab === "list" ? e.izborAkt : ""}`} onClick={() => setTab("list")}>
          🍲 Листът за утре
        </button>
        <button type="button" role="tab" aria-selected={tab === "metro"} className={`${e.izborBtn} ${tab === "metro" ? e.izborAkt : ""}`} onClick={() => setTab("metro")}>
          🛒 Метро · за седмицата
        </button>
      </div>

      {tab === "list" ? (
        <div role="tabpanel">
          <p className={e.kuhnyaGlava}>
            Вторник, 22.12 · <Broi n={b.obshto} /> порции · сметнато от маршрутите <small>(примерно)</small>
          </p>
          <div className={e.yastia}>
            {MENU_UTRE.map((m) => (
              <section key={m.yastie} className={e.yastie} aria-label={m.yastie}>
                <h3 className={e.yastieZ}>
                  {m.yastie} <span>{b.obshto}</span>
                </h3>
                <ul>
                  {DIETI.map((x) => (
                    <li key={x.id}>
                      <span className={e.dieta} data-dieta={x.id}>
                        {x.ime}
                      </span>
                      <span className={e.yastieIme}>{m.dieti[x.id]}</span>
                      <b>
                        <Broi n={b.dieti[x.id]} />
                      </b>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
          <p className={e.etiketi}>
            <b>Етикети:</b>{" "}
            {belezhki.map(([k, n]) => (
              <span key={k} className={e.etiket}>
                {k}: {n}
              </span>
            ))}
          </p>
          <p className={e.dreben}>За колите: {SHOFYORI.map((s) => `${s.ime} ${b.shofyori[s.id]}`).join(" · ")}. Промените от обажданията влизат сами до 15:00.</p>
        </div>
      ) : (
        <div role="tabpanel">
          <p className={e.kuhnyaGlava}>
            Седмицата 21–27.12 · по менюто ти × <Broi n={b.obshto} /> порции <small>(примерно)</small>
          </p>
          <ul className={e.metro}>
            {METRO.map((m) => {
              const vzeto = d.metro.includes(m.id);
              return (
                <li key={m.id}>
                  <label className={`${e.metroRed} ${vzeto ? e.metroVzeto : ""}`}>
                    <input type="checkbox" checked={vzeto} onChange={() => d.smeniMetro(m.id)} />
                    <span>{m.ime}</span>
                    <b>{kg(b.obshto, m.kgNaPorcia)} {m.ime.includes("(л)") ? "л" : "кг"}</b>
                  </label>
                </li>
              );
            })}
          </ul>
          <p className={e.dreben} aria-live="polite">
            Взето {d.metro.length} от {METRO.length}. Менюто за седмицата го пишеш ти, килограмите излизат оттам.
          </p>
        </div>
      )}
    </div>
  );
}

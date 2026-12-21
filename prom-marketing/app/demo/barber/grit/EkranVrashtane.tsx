"use client";

import { useState } from "react";
import { KLIENTI, REDOVNI_NAPOMNYANE, SPYASHTI, type Klient } from "./danni";
import { BalonAi, Glava, Primerno } from "./obshto";
import { chasTekst, majstorPo, parviSvoboden, salonNaMajstor } from "./sastoyanie";
import type { Grit } from "./useGrit";
import st from "./ekrani.module.css";

/* Връщане на клиенти: цикъл на подстригване по клиент и „спящи“ 45+ дни.
   Съобщението носи майстора и първия свободен час от графика. */

function sapobshtenie(k: Klient, g: Grit, spyasht: boolean) {
  const sl = parviSvoboden(g.grafik, "sry", [k.majstor]) ?? parviSvoboden(g.grafik, "chet", [k.majstor]);
  const ime = k.ime.split(" ")[0];
  const kyde = sl
    ? `${sl.den === "sry" ? "Днес" : "В четвъртък"} в ${chasTekst(sl.chas)} има свободен час при ${majstorPo(sl.majstor).kratko} в ${salonNaMajstor(sl.majstor).ime}.`
    : "Ще ти предложа първия свободен час.";
  const ai = `Здравей, ${ime}! Аз съм AI асистентът на GRIT 🤖.`;
  return spyasht
    ? `${ai} Не сме те виждали ${k.predi} седмици и ни липсваш. Имаме малка изненада за връщане (предложението го избираш ти). ${kyde} Да ти го запазя?`
    : `${ai} Минаха ${k.predi} седмици от последното ти подстригване, а цикълът ти е ${k.cikalSedm}. ${kyde} Да ти го запазя?`;
}

export function EkranVrashtane({ g }: { g: Grit }) {
  const [tab, setTab] = useState<"redovni" | "spyashti">("redovni");
  const spisak = tab === "redovni" ? KLIENTI.filter((k) => REDOVNI_NAPOMNYANE.includes(k.id)) : SPYASHTI;
  return (
    <div>
      <Glava ikona="🔁" ime="Връщане на клиенти" zaKogo="автоматично, всяка сутрин" ai />
      <div className={st.golyamoChislo}>
        <b>48{"\u00a0"}%</b>
        <span>Около толкова от клиентите на барбършопите идват само веднъж. Решението е напомняне по цикъла на всеки клиент. Squire, отчет 2026, по техни данни.</span>
      </div>
      <div className={st.tabove} role="group" aria-label="Кои клиенти">
        <button type="button" className={`${st.tab} ${tab === "redovni" ? st.tabAktiven : ""}`} aria-pressed={tab === "redovni"} onClick={() => setTab("redovni")}>
          По цикъл (3–4 седмици)
        </button>
        <button type="button" className={`${st.tab} ${tab === "spyashti" ? st.tabAktiven : ""}`} aria-pressed={tab === "spyashti"} onClick={() => setTab("spyashti")}>
          Спящи 45+ дни
        </button>
      </div>
      <ul className={st.karti}>
        {spisak.map((k) => {
          const izprateno = g.izprateni.includes(k.id);
          const zakusnenie = Math.min(100, Math.round((k.predi / k.cikalSedm) * 100));
          return (
            <li key={k.id} className={st.kartaRed}>
              <div className={st.kartaGore}>
                <b>{k.ime}</b> <Primerno />
                <span>
                  Цикъл {k.cikalSedm} седм. · последно преди {k.predi} седм.
                </span>
              </div>
              <div className={st.cikalLenta} aria-hidden="true">
                <i style={{ width: `${zakusnenie}%` }} />
              </div>
              {izprateno ? (
                <>
                  <BalonAi>{sapobshtenie(k, g, tab === "spyashti")}</BalonAi>
                  <p className={st.potvardeno}>✓ Изпратено във Viber. Часът чака {k.ime.split(" ")[0]}.</p>
                </>
              ) : (
                <button type="button" className={st.btn} onClick={() => g.izprati(k.id)}>
                  🤖 AI напомни на {k.ime.split(" ")[0]}
                </button>
              )}
            </li>
          );
        })}
      </ul>
      <p className={st.belezhka}>
        Изпратени тази сутрин: {g.izprateni.length}.
      </p>
    </div>
  );
}

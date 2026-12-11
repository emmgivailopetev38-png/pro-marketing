"use client";

import { useEffect, useRef } from "react";
import { DNI, SAOBSHTENIA } from "./danni";
import { klientTekst, otgovor } from "./chat";
import { Grafik } from "./Grafik";
import { usePechat } from "./hooks";
import { chasTekst, majstorPo, otKlyuch, salonPo } from "./sastoyanie";
import type { Grit } from "./useGrit";
import st from "./grit.module.css";

/* Уау-то: клиентът пише, AI отговаря (печата се като чат) и часът светва в графика. */

function Status({ g }: { g: Grit }) {
  const sv = g.sveti;
  const { salon, den } = g.pogled;
  const denIme = DNI.find((d) => d.id === den)?.ime ?? "";
  if (sv?.tip === "chas") {
    const s = otKlyuch(sv.key);
    const m = majstorPo(s.majstor);
    return (
      <p className={`${st.status} ${st.statusNov}`} role="status">
        {sv.kak === "nov"
          ? `★ Нов час: ${DNI.find((d) => d.id === s.den)?.ime} ${chasTekst(s.chas)}, ${m.kratko}, ${salonPo(m.salon).ime}. Записан от 🤖 AI (примерно)`
          : `Освободен час: ${chasTekst(s.chas)}, ${m.kratko}`}
      </p>
    );
  }
  if (sv?.tip === "salon") {
    const s = salonPo(sv.id);
    return (
      <p className={`${st.status} ${st.statusNov}`} role="status">
        📍 {s.ime}: {s.adres}. Това е салонът от въпроса.
      </p>
    );
  }
  if (sv?.tip === "predadeno") {
    return (
      <p className={`${st.status} ${st.statusPredai}`} role="status">
        👤 Предадено на салона ✓ ({g.predadeni.length}). Чака човек, графикът не се пипа.
      </p>
    );
  }
  return (
    <p className={st.status}>
      📅 {salonPo(salon).ime}, {denIme}. Рамка е свободен час, червено е записан от 🤖 AI. Примерно.
    </p>
  );
}

export function Recepcionist({ g }: { g: Grit }) {
  const p = usePechat();
  const chatRef = useRef<HTMLDivElement>(null);
  const plan = g.chat;
  const o = plan ? otgovor(plan, g.ton) : null;
  const gotovo = p.fasa === "gotovo" || (plan !== null && p.fasa === "tiho");
  const teche = p.fasa === "mislya" || p.fasa === "pishe";
  const pokazanTekst = o ? (gotovo ? o.tekst : o.tekst.slice(0, p.n)) : "";
  const vidiProverka = Boolean(o?.proverka) && (p.fasa === "pishe" || gotovo);

  useEffect(() => {
    const el = chatRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [p.n, p.fasa]);

  const natisni = (chip: (typeof SAOBSHTENIA)[number]["id"]) => {
    const pl = g.natisni(chip);
    p.start(otgovor(pl, g.ton).tekst.length, () => g.zavarshi(pl));
  };

  return (
    <section className={st.wow} aria-label="AI рецепционист">
      <div className={st.wowLyavo}>
        <div className={st.wowGlava}>
          <p className={st.kanal}>📷 Instagram</p>
          {teche ? (
            <button type="button" className={st.btnKraj} onClick={p.pokaziKraya}>
              Покажи края ▸
            </button>
          ) : (
            <div className={st.ton} role="group" aria-label="Как говори AI">
              <button type="button" aria-pressed={g.ton === "ti"} className={g.ton === "ti" ? st.tonAktiven : ""} onClick={() => g.setTon("ti")}>
                На ти
              </button>
              <button type="button" aria-pressed={g.ton === "vie"} className={g.ton === "vie" ? st.tonAktiven : ""} onClick={() => g.setTon("vie")}>
                На Вие
              </button>
            </div>
          )}
        </div>

        <div className={st.chipove} role="group" aria-label="Съобщения на клиент">
          {SAOBSHTENIA.map((s) => (
            <button
              key={s.id}
              type="button"
              className={`${st.chip} ${plan?.chip === s.id ? st.chipAktiven : ""}`}
              aria-pressed={plan?.chip === s.id}
              onClick={() => natisni(s.id)}
            >
              {s.tekst}
            </button>
          ))}
        </div>

        <div className={st.chat} ref={chatRef} aria-live="polite">
          {!plan || !o ? (
            <p className={st.chatPrazen}>
              Натисни съобщение на клиент. 🤖 AI отговаря и записва часа, докато спиш.
            </p>
          ) : (
            <>
              <p className={st.citat}>↩ Клиент: „{klientTekst(plan)}“</p>
              {vidiProverka && (
                <div className={st.proverka}>
                  <p>
                    {o.proverka} <s>{o.chernova}</s>
                  </p>
                </div>
              )}
              {p.fasa === "mislya" ? (
                <div className={st.balonAi} aria-label="AI пише">
                  <span className={st.kdo}>🤖 AI</span>
                  <span className={st.tochki}>
                    <i /> <i /> <i />
                  </span>
                </div>
              ) : (
                <div className={st.balonAi}>
                  <span className={st.kdo}>🤖 AI</span>
                  {pokazanTekst}
                  {gotovo && o.predai && <b className={st.predaden}>👤 Предадох на салона ✓</b>}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      <div className={st.wowDyasno}>
        <Status g={g} />
        <Grafik g={g} />
      </div>
    </section>
  );
}

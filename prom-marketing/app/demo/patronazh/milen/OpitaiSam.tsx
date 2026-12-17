"use client";

import { useState } from "react";
import { KLIENTI, OPITAI, OPIT_VIDOVE, SHOFYORI, UTRE, imeShofyor, type OpitVid } from "./danni";
import { broevi, opitPromyana } from "./smetki";
import type { Den } from "./useDen";
import e from "./ekrani.module.css";

/* „Опитай сам“: избираш клиент и промяна, натискаш „Запиши“ и маршрутът,
   кухнята и сутрешното съобщение се сменят навсякъде. */

export function OpitaiSam({ d }: { d: Den }) {
  const [klient, setKlient] = useState(OPITAI[0].id);
  const [vid, setVid] = useState<OpitVid>("bolnica");
  const [posledno, setPosledno] = useState<string | null>(null);

  const zapishi = () => {
    const k = KLIENTI.find((x) => x.id === klient);
    const nova = opitPromyana(klient, vid);
    if (!k || !nova) return;
    const stari = d.opiti.map((o) => o.promyana);
    const bez = d.promeni.filter((p) => !(p.vid !== "nov" && p.klient === klient && stari.includes(p)));
    const predi = broevi(bez, UTRE);
    const sled = broevi([...bez, nova], UTRE);
    d.opitai(klient, vid);
    const smeneni = SHOFYORI.filter((s) => predi.shofyori[s.id] !== sled.shofyori[s.id])
      .map((s) => `${s.ime} ${predi.shofyori[s.id]} → ${sled.shofyori[s.id]}`)
      .join(", ");
    const kuhnya = predi.obshto !== sled.obshto ? `, кухнята ${predi.obshto} → ${sled.obshto}` : "";
    const kakvo = nova.vid === "premestvane" ? `от утре е при ${imeShofyor(nova.kam)}` : nova.vid === "spira" ? `спира ${nova.ot}–${nova.do}.12` : "";
    setPosledno(`${k.ime} ${kakvo}. ${smeneni || "Утре не се сменя"}${kuhnya}.`);
  };

  const veche = d.opiti.some((o) => o.klient === klient);

  return (
    <section className={e.opitai} aria-labelledby="opitai-z">
      <h3 id="opitai-z" className={e.opitaiZ}>
        Опитай сам
      </h3>
      <p className={e.dreben}>Някой звъни за свой близък. Избери за кого и какво се сменя, после натисни „Запиши“.</p>

      <fieldset className={e.izbor}>
        <legend>Клиент (примерен)</legend>
        <div className={e.izborRed}>
          {OPITAI.map((o) => {
            const k = KLIENTI.find((x) => x.id === o.id);
            return (
              <button
                key={o.id}
                type="button"
                className={`${e.izborBtn} ${klient === o.id ? e.izborAkt : ""}`}
                aria-pressed={klient === o.id}
                onClick={() => {
                  setKlient(o.id);
                  setPosledno(null);
                }}
              >
                {k?.ime} <small>{k ? imeShofyor(k.shofyor) : ""}</small>
              </button>
            );
          })}
        </div>
      </fieldset>

      <fieldset className={e.izbor}>
        <legend>Промяна</legend>
        <div className={e.izborRed}>
          {OPIT_VIDOVE.map((v) => (
            <button
              key={v.id}
              type="button"
              className={`${e.izborBtn} ${vid === v.id ? e.izborAkt : ""}`}
              aria-pressed={vid === v.id}
              onClick={() => {
                setVid(v.id);
                setPosledno(null);
              }}
            >
              {v.ime}
            </button>
          ))}
        </div>
      </fieldset>

      <button type="button" className={e.btnZapishi} onClick={zapishi}>
        {veche ? "Запиши промяната" : "Запиши"}
      </button>
      <p className={e.opitaiRez} aria-live="polite">
        {posledno ? `Записано ✓ ${posledno} Виж „Какво стана“, шофьорите и сутрешното съобщение.` : ""}
      </p>
    </section>
  );
}

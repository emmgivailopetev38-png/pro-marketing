"use client";

import { useState } from "react";
import { CHAKASHTI, SEDMICA, SPECIALISTI, denKratko, usluga, type SpecId } from "./danni";
import { Etiketi, Tochka } from "./obshti";
import { min, svobodni } from "./smetki";
import type { Den } from "./useDen";
import e from "./ekrani.module.css";

/* Графикът: седмицата на всеки специалист, изгледът на психолога на телефона
   и листата на чакащите. Всичко идва от същия масив като записването. */

export function EkranGrafik({ d }: { d: Den }) {
  const [izbran, setIzbran] = useState<SpecId>("karm");
  const s = SPECIALISTI.find((x) => x.id === izbran)!;
  const dni = SEDMICA.filter((i) => s.rabota[i]);
  const psih = d.zaeti.filter((z) => z.spec === "psih" && z.den === 0).sort((a, b) => min(a.chas) - min(b.chas));

  return (
    <div className={e.grafik}>
      <fieldset className={e.izbor}>
        <legend>Специалист</legend>
        <div className={e.chipove}>
          {SPECIALISTI.map((x) => (
            <button key={x.id} type="button" className={`${e.chipBtn} ${izbran === x.id ? e.chipAkt : ""}`} aria-pressed={izbran === x.id} onClick={() => setIzbran(x.id)}>
              <Tochka id={x.id} /> {x.ime}
            </button>
          ))}
        </div>
      </fieldset>

      <div className={e.sedmica} style={{ borderTopColor: s.cvyat }}>
        {dni.map((den) => {
          const chasove = d.zaeti.filter((z) => z.spec === izbran && z.den === den).sort((a, b) => min(a.chas) - min(b.chas));
          const sv = svobodni(usluga(s.usluga).id, den, d.nastroiki.dalzh[s.usluga], d.zaeti.filter((z) => z.spec === izbran)).filter((x) => x.spec === izbran);
          return (
            <section key={den} className={e.denKol} aria-label={denKratko(den)}>
              <p className={e.denKolZ}>
                <b>{denKratko(den)}</b> · {chasove.length} часа{sv.length ? ` · ${sv.length} свободни` : " · пълно"}
              </p>
              <ul className={e.denSpisak}>
                {chasove.map((z) => (
                  <li key={z.id} className={`${e.denChas} ${z.opit ? e.svetne : ""}`}>
                    <span className={e.denChasVreme}>{z.chas}</span>
                    <span>
                      {z.dete}
                      <Etiketi z={z} />
                      {z.belezhka ? <span className={e.belezhka}>✎ {z.belezhka}</span> : null}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>

      <div className={e.dvaStalba}>
        <div className={e.panel}>
          <button type="button" className={e.prevkl} aria-pressed={d.psihIzgled} onClick={() => d.setPsihIzgled(!d.psihIzgled)}>
            <span className={e.prevklKutia} aria-hidden="true" />
            Изгледът на психолога
          </button>
          <p className={e.dreben}>Всеки специалист вижда само своя ден, на телефона си. Новите часове и бележките идват веднага.</p>
          {d.psihIzgled ? (
            <div className={`${e.telefon} ${e.telMal}`}>
              <div className={e.telLenta}>
                <span className={e.telAvatar} aria-hidden="true">
                  П
                </span>
                <span>
                  <b>Психолог · моят ден</b>
                  <small>понеделник, 11.01</small>
                </span>
              </div>
              <ul className={e.telSpisak}>
                {psih.map((z) => (
                  <li key={z.id}>
                    <b>{z.chas}</b> {z.dete}
                    {z.novo ? <span className={`${e.et} ${e.etNovo}`}>ново семейство</span> : null}
                    {z.belezhka ? <span className={e.belezhka}>✎ {z.belezhka}</span> : null}
                  </li>
                ))}
              </ul>
              <p className={e.telDolu}>Следващият ден: сряда, {d.zaeti.filter((z) => z.spec === "psih" && z.den === 2).length} часа</p>
            </div>
          ) : null}
        </div>

        <div className={e.panel}>
          <h3 className={e.panelZ}>Листата на чакащите</h3>
          <p className={e.dreben}>Отмени ли някой, първият подходящ получава съобщение и отговаря с „Да“.</p>
          <ul className={e.chakashti}>
            {CHAKASHTI.map((w, i) => {
              const poluchi = i === 0 && d.hodove > 2;
              return (
                <li key={w.id} className={poluchi ? e.chakaOk : ""}>
                  <b>
                    {w.roditel} · {w.dete}
                  </b>
                  <span>
                    {usluga(w.usluga).ime} · {w.kakvo}
                  </span>
                  <span className={poluchi ? e.etZel : e.etZhalto}>{poluchi ? "✓ получи час днес в 15:00" : "чака"}</span>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </div>
  );
}

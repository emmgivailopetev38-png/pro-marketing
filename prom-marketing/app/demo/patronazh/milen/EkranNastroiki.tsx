"use client";

import { SABITIA, type PredavaPri } from "./danni";
import { AI } from "./obshti";
import { PREDAVA, denObobshtenie } from "./smetki";
import type { Den } from "./useDen";
import e from "./ekrani.module.css";

/* Настройките: името на фирмата сменя поздрава веднага; отметките решават
   кога асистентът предава обаждането на Милен. */

const PRIMER: Record<PredavaPri, string> = {
  oplakvane: "„Вчерашната супа беше много солена.“",
  pochinal: "„Баща ми почина снощи.“",
  alergia: "„Записвам мама, алергична е към ядки.“",
  nesiguren: "Шумна линия: „Ботев 5 или 15?“",
  chovek: "„Искам да говоря с Милен.“",
};

export function EkranNastroiki({ d }: { d: Den }) {
  const ime = d.firma.trim();
  const ob = denObobshtenie(SABITIA.length, d.opiti.length, d.predava);

  return (
    <div className={e.dvaStalba}>
      <section>
        <label className={e.pole}>
          <span>Името на фирмата ти</span>
          <input
            type="text"
            value={d.firma}
            maxLength={40}
            placeholder="Домашен патронаж …"
            onChange={(ev) => d.setFirma(ev.target.value)}
            autoComplete="off"
          />
        </label>
        <p className={e.repAi} aria-live="polite">
          <AI /> {ime ? `Здравейте, AI асистентът на ${ime} е. С какво да помогна?` : "Здравейте, AI асистентът на домашния патронаж е. С какво да помогна?"}
        </p>
        <p className={e.dreben}>Така вдига на всяко обаждане. Името стои и горе в лентата на системата.</p>
      </section>

      <section className={e.panelMilen} aria-labelledby="predava-z">
        <h3 id="predava-z" className={e.panelZ}>
          Кога предава на теб
        </h3>
        <ul className={e.otmetki}>
          {PREDAVA.map((p) => {
            const vkl = d.predava[p.id];
            return (
              <li key={p.id}>
                <label className={e.otmetka}>
                  <input type="checkbox" checked={vkl} disabled={p.zaklyucheno} onChange={() => d.smeniPredava(p.id)} />
                  <span>
                    {p.ime}
                    {p.zaklyucheno ? <small> 🔒 винаги включено</small> : null}
                  </span>
                </label>
                <p className={e.primerRed}>
                  {PRIMER[p.id]} →{" "}
                  {vkl ? <span className={e.predadenoMal}>предадено на теб</span> : <span>записва го сам, виждаш го в отчета</span>}
                </p>
              </li>
            );
          })}
        </ul>
        <p className={e.dreben} aria-live="polite">
          С тези отметки в примерния ден до теб стигат {ob.predadeni} от {ob.obazhdania} обаждания.
        </p>
      </section>
    </div>
  );
}

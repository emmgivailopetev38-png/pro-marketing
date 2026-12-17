"use client";

import { RAZGOVOR, type Ton } from "./danni";
import { KogaIzbor } from "./EkranAsistent";
import type { Xs } from "./useXs";
import e from "./ekrani.module.css";

/* Настройките: тонът на асистента (виждате ефекта веднага), кога Ви вика и какво не обещава. */

const TONOVE: { id: Ton; ime: string }[] = [
  { id: "energichno", ime: "Кратко и енергично" },
  { id: "spokoino", ime: "Спокойно и подробно" },
];

const NE_OBESHTAVA = [
  "Отстъпки и промоции, които не сте пуснали Вие",
  "Резултати („минус 10 кг за месец“)",
  "Цени извън Вашия списък",
  "Медицински съвети",
];

export function EkranNastroiki({ d }: { d: Xs }) {
  const primer = RAZGOVOR[0];
  const otgovor = primer.repliki[1].t;
  return (
    <div className={e.dvaStalba}>
      <div className={e.nastr}>
        <section>
          <h3 className={e.panelZ}>Тон на отговорите</h3>
          <div className={e.chipove} role="radiogroup" aria-label="Тон на отговорите">
            {TONOVE.map((t) => (
              <button key={t.id} type="button" role="radio" aria-checked={d.ton === t.id} className={`${e.chipBtn} ${d.ton === t.id ? e.chipAkt : ""}`} onClick={() => d.setTon(t.id)}>
                {t.ime}
              </button>
            ))}
          </div>
          <div className={e.razgovor} aria-live="polite">
            <p className={e.bKlient}>{primer.repliki[0].t as string}</p>
            <div className={e.bAi}>
              <span className={e.bAiZ}>🤖 AI асистентът на XS GYM</span>
              <p key={d.ton} className={e.svetne}>
                {typeof otgovor === "string" ? otgovor : otgovor[d.ton]}
              </p>
            </div>
          </div>
        </section>

        <section>
          <h3 className={e.panelZ}>Кога да Ви вика</h3>
          <KogaIzbor d={d} />
          <p className={e.dreben}>Персоналните въпроси и оплакванията идват при Вас винаги.</p>
        </section>
      </div>

      <section className={e.panel}>
        <h3 className={e.panelZ}>Какво асистентът не обещава</h3>
        <ul className={e.neSpisak}>
          {NE_OBESHTAVA.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
        <p className={e.dreben}>Не знае ли нещо, казва го честно и пита Вас. Постовете и отговорите на отзивите излизат само с Вашето одобрение.</p>
      </section>
    </div>
  );
}

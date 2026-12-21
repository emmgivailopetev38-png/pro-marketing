"use client";

import type { Ogledi } from "./danni";
import type { Im } from "./useImoti";
import e from "./ekrani.module.css";

/* Вие решавате: кой записва огледите. Изборът сменя разговора в „Купувачите“ и отчета. */

const IZBOR: { id: Ogledi; ime: string; opisanie: string }[] = [
  { id: "asistent", ime: "Асистентът ги записва", opisanie: "Предлага 2 свободни часа от календара Ви и записва човека." },
  { id: "broker", ime: "Предава на брокера", opisanie: "Взима телефона и пита кога е удобно. Часа го уговаряте Вие." },
];

const NIKOGA = [
  "Не казва последна цена и не се пазари. Това е при брокера.",
  "Не обещава нищо, което не пише в обявата.",
  "Не иска ЕГН, карта или пари.",
  "Не се представя за човек. В първото изречение казва, че е AI асистентът на агенцията.",
];

export function EkranNastroiki({ d }: { d: Im }) {
  const red = d.redove.find((x) => x.conv === "a1" && x.koi === "ai" && x.t !== d.redove.find((y) => y.conv === "a1" && y.koi === "ai")?.t);
  return (
    <div className={e.nastr}>
      <section aria-labelledby="ogledi-z">
        <h3 id="ogledi-z" className={e.malZ}>
          Огледите
        </h3>
        <div className={e.izborNastr} role="radiogroup" aria-label="Кой записва огледите">
          {IZBOR.map((x) => (
            <button key={x.id} type="button" role="radio" aria-checked={d.ogledi === x.id} className={`${e.nastrBtn} ${d.ogledi === x.id ? e.chipAkt : ""}`} onClick={() => d.setOgledi(x.id)}>
              <b>{x.ime}</b>
              <span>{x.opisanie}</span>
            </button>
          ))}
        </div>
        <div className={e.primerOtg}>
          <p className={e.bKlient}>Да, може ли в събота?</p>
          <p key={d.ogledi} className={`${e.bAi} ${e.svetne}`}>
            <span className={e.bAiZ}>🤖 AI асистент</span>
            {red?.t}
          </p>
        </div>
        <p className={e.dreben}>Смяната важи веднага, и в „Купувачите“, и в отчета в понеделник.</p>
      </section>

      <section aria-labelledby="nikoga-z">
        <h3 id="nikoga-z" className={e.malZ}>
          Какво асистентът никога не прави
        </h3>
        <ul className={e.neSpisak}>
          {NIKOGA.map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}

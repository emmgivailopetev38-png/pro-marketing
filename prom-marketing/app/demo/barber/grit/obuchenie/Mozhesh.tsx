"use client";

import { useState } from "react";
import { MOZHESH } from "./programa";
import st from "./obuchenie.module.css";

export function Mozhesh() {
  const [on, setOn] = useState<boolean[]>(MOZHESH.map(() => false));
  const br = on.filter(Boolean).length;
  return (
    <section className={`${st.obvivka} ${st.blok}`} aria-labelledby="moz-h">
      <h2 id="moz-h" className={`${st.disp} ${st.blokH}`}>След 8 седмици можеш сам</h2>
      <p className={st.blokP}>Отметни какво би искал да можеш.</p>
      <div className={st.mozh}>
        {MOZHESH.map((t, i) => (
          <label key={t}>
            <input
              type="checkbox"
              checked={on[i]}
              onChange={() => setOn(on.map((x, j) => (j === i ? !x : x)))}
            />
            <span>{t}</span>
          </label>
        ))}
      </div>
      <p className={st.broj} aria-live="polite">
        <span>{br}</span> от {MOZHESH.length}
        {br === MOZHESH.length ? ": това е целта на 8-те седмици." : ""}
      </p>
    </section>
  );
}

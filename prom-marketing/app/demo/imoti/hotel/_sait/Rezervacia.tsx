"use client";

import { useState } from "react";
import st from "./sait.module.css";
import { data, noshtuvki, staiZa } from "./smetki";

/* Лентата за резервация под снимката. „Провери“ показва кои стаи събират гостите
   (по капацитета от сайта) с „свободна · примерно“. Цени на нощувка няма на сайта, затова няма и тук. */

export function Rezervacia() {
  const [ot, setOt] = useState("");
  const [do_, setDo] = useState("");
  const [gosti, setGosti] = useState(2);
  const [rezultat, setRezultat] = useState<null | { ot: string; do_: string; gosti: number }>(null);
  const [greshka, setGreshka] = useState("");
  const [izpratena, setIzpratena] = useState<string | null>(null);

  function proveri(e: React.FormEvent) {
    e.preventDefault();
    setIzpratena(null);
    if (!ot || !do_) {
      setGreshka("Изберете датата на пристигане и на заминаване.");
      setRezultat(null);
      return;
    }
    if (noshtuvki(ot, do_) < 1) {
      setGreshka("Заминаването е преди пристигането. Сменете една от датите.");
      setRezultat(null);
      return;
    }
    setGreshka("");
    setRezultat({ ot, do_, gosti });
  }

  const n = rezultat ? noshtuvki(rezultat.ot, rezultat.do_) : 0;

  return (
    <div className={st.rezervacia}>
      <form className={st.rezForma} onSubmit={proveri} noValidate>
        <label className={st.pole}>
          <span>Пристигане</span>
          <input type="date" value={ot} onChange={(e) => setOt(e.target.value)} />
        </label>
        <label className={st.pole}>
          <span>Заминаване</span>
          <input type="date" value={do_} onChange={(e) => setDo(e.target.value)} />
        </label>
        <label className={st.pole}>
          <span>Гости</span>
          <select value={gosti} onChange={(e) => setGosti(Number(e.target.value))}>
            {[1, 2, 3, 4].map((g) => (
              <option key={g} value={g}>
                {g} {g === 1 ? "възрастен" : "възрастни"}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className={st.btnZlato}>
          Провери
        </button>
      </form>

      {greshka && (
        <p className={st.greshkaRed} role="alert">
          {greshka}
        </p>
      )}

      {rezultat && (
        <div className={st.rezRezultat} aria-live="polite">
          <p className={st.rezNad}>
            {data(rezultat.ot)} до {data(rezultat.do_)} · {n} {n === 1 ? "нощувка" : "нощувки"} · {rezultat.gosti}{" "}
            {rezultat.gosti === 1 ? "гост" : "гости"} <span className={st.primerno}>примерно</span>
          </p>
          <ul className={st.rezSpisak}>
            {staiZa(rezultat.gosti).map((s) => (
              <li key={s.id}>
                <span>
                  <b>{s.ime}</b> · свободна
                </span>
                {izpratena === s.id ? (
                  <span className={st.gotovo}>Запитването е при рецепцията ✓</span>
                ) : (
                  <button type="button" className={st.btnKontur} onClick={() => setIzpratena(s.id)}>
                    Запитване
                  </button>
                )}
              </li>
            ))}
          </ul>
          <p className={st.malko}>Цената за датите идва от рецепцията заедно с потвърждението. Симулация.</p>
        </div>
      )}
    </div>
  );
}

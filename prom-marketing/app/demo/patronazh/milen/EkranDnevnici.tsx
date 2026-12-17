"use client";

import { useState } from "react";
import { BARZI, HLADILNICI } from "./smetki";
import type { Den } from "./useDen";
import e from "./ekrani.module.css";

/* Дневниците за самоконтрол: служителят въвежда температурата от телефона
   с 2 натискания. Извън нормата → сигнал до Милен. */

const fmt = (v: number) => `${v.toLocaleString("bg-BG", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} °C`;

const PREGLED = [
  { den: "01.12", sutrin: "2,6", vecher: "3,1", koi: "Г. Т." },
  { den: "02.12", sutrin: "2,9", vecher: "3,4", koi: "Г. Т." },
  { den: "03.12", sutrin: "3,0", vecher: "2,8", koi: "Н. С." },
  { den: "…", sutrin: "…", vecher: "…", koi: "…" },
  { den: "21.12", sutrin: "2,1", vecher: "още не", koi: "Г. Т." },
];

export function EkranDnevnici({ d }: { d: Den }) {
  const [izbran, setIzbran] = useState<string | null>(null);
  const [pregled, setPregled] = useState(false);
  const stoinost = (id: string) => d.termometar[id] ?? HLADILNICI.find((h) => h.id === id)?.stoinost;
  const vavedeni = HLADILNICI.filter((h) => stoinost(h.id) !== undefined).length;
  const h = HLADILNICI.find((x) => x.id === izbran);

  return (
    <div className={e.dvaStalba}>
      <div>
        <p className={e.kuhnyaGlava}>
          Сутрешният обход · понеделник, 21.12 · <b>{vavedeni} от {HLADILNICI.length}</b> въведени
        </p>
        <ul className={e.hladilnici}>
          {HLADILNICI.map((x) => {
            const v = stoinost(x.id);
            const izvan = v !== undefined && (v < x.min || v > x.max);
            return (
              <li key={x.id}>
                <button
                  type="button"
                  className={`${e.hladilnik} ${izvan ? e.izvan : ""} ${v === undefined ? e.prazen : ""} ${izbran === x.id ? e.izborAkt : ""}`}
                  onClick={() => setIzbran(x.id)}
                  aria-pressed={izbran === x.id}
                >
                  <span>{x.ime}</span>
                  <b>{v === undefined ? "въведи" : fmt(v)}</b>
                </button>
                {izvan ? <p className={e.signal}>Извън нормата {x.norma} · сигнал до Милен 07:05 · проверено 07:20 ✓</p> : null}
              </li>
            );
          })}
        </ul>
      </div>

      <section className={e.panelMilen} aria-labelledby="dnevnik-z">
        <h3 id="dnevnik-z" className={e.panelZ}>
          {h ? h.ime : "Натисни хладилник"}
        </h3>
        {h ? (
          <>
            <p className={e.dreben}>Норма {h.norma}. Натисни температурата, която виждаш.</p>
            <div className={e.izborRed}>
              {(BARZI[h.norma] ?? [3.2, 4.1, 5.6]).map((v) => (
                <button
                  key={v}
                  type="button"
                  className={e.btnTemp}
                  onClick={() => {
                    d.zapishi(h.id, v);
                    setIzbran(null);
                  }}
                >
                  {fmt(v)}
                </button>
              ))}
            </div>
          </>
        ) : (
          <p className={e.dreben}>Служителят го прави от телефона си, сутрин и вечер. Два от хладилниците в Кухня 2 още чакат.</p>
        )}
        <p aria-live="polite" className={e.dreben}>
          {vavedeni === HLADILNICI.length ? "Сутрешният обход е готов ✓" : ""}
        </p>

        <button type="button" className={e.btnZapishi} onClick={() => setPregled(!pregled)} aria-expanded={pregled}>
          {pregled ? "Скрий дневника" : "Дневникът за месеца е готов за проверка"}
        </button>
        {pregled ? (
          <div className={e.pregled}>
            <p>
              <b>Температурен дневник · Камера месо · декември</b>
            </p>
            <table>
              <thead>
                <tr>
                  <th scope="col">Дата</th>
                  <th scope="col">Сутрин</th>
                  <th scope="col">Вечер</th>
                  <th scope="col">Подпис</th>
                </tr>
              </thead>
              <tbody>
                {PREGLED.map((r, i) => (
                  <tr key={i}>
                    <td>{r.den}</td>
                    <td>{r.sutrin}</td>
                    <td>{r.vecher}</td>
                    <td>{r.koi}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className={e.dreben}>Примерен преглед. За проверка от Агенцията по храните го разпечатваш или го показваш от телефона.</p>
          </div>
        ) : null}
      </section>
    </div>
  );
}

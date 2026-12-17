"use client";

import { useState } from "react";
import { DNES, DOSTAVENI_BAZA, SHOFYORI, imeDieta, type Shofyor } from "./danni";
import { Broi } from "./obshti";
import { broevi, klientiZa } from "./smetki";
import type { Den } from "./useDen";
import e from "./ekrani.module.css";

/* Шофьорите: маршрутът за днес на телефона, с голям бутон „✓ Доставено“.
   До него изгледът на Милен: докъде е всеки и в колко часа. */

export function EkranShofyori({ d }: { d: Den }) {
  const [koi, setKoi] = useState<Shofyor>("dimo");
  const dnes = klientiZa(d.promeni, DNES);
  const b = broevi(d.promeni, DNES);
  const moi = d.dostaveni[koi];
  const promeni = dnes.filter((r) => r.etiketi.length > 0 && (r.k.shofyor === koi || r.shofyor === koi));
  const marshrut = dnes.filter((r) => r.aktiven && r.shofyor === koi && !r.k.dostaveno && !moi.some((x) => x.id === r.k.id));
  const dostaveniBroi = (s: Shofyor) => DOSTAVENI_BAZA[s].broi + d.dostaveni[s].length;
  const posledno = (s: Shofyor) => {
    const x = d.dostaveni[s][d.dostaveni[s].length - 1];
    if (!x) return { chas: DOSTAVENI_BAZA[s].chas, kade: DOSTAVENI_BAZA[s].kade };
    return { chas: x.chas, kade: dnes.find((r) => r.k.id === x.id)?.adres ?? "" };
  };
  const ime = SHOFYORI.find((s) => s.id === koi)?.ime;

  return (
    <div className={e.dvaStalba}>
      <div>
        <div className={e.izborRed} role="group" aria-label="Чий телефон гледаш">
          {SHOFYORI.map((s) => (
            <button
              key={s.id}
              type="button"
              className={`${e.izborBtn} ${koi === s.id ? e.izborAkt : ""}`}
              aria-pressed={koi === s.id}
              onClick={() => setKoi(s.id)}
            >
              🚚 {s.ime}
            </button>
          ))}
        </div>

        <div className={`${e.telefon} ${e.telefonShofyor}`}>
          <div className={e.telLenta}>
            <span className={e.telAvatar} aria-hidden="true">
              {ime?.[0]}
            </span>
            <span>
              <b>{ime} · маршрутът за днес</b>
              <small>понеделник, 21.12 · примерно, 11:45</small>
            </span>
          </div>
          <p className={e.napredak}>
            <Broi n={dostaveniBroi(koi)} /> от {b.shofyori[koi]} доставени
          </p>

          <div className={e.telSadarzhanie}>
            {promeni.length === 0 ? (
              <p className={e.patekaPrazno}>Днес още няма промени.</p>
            ) : (
              <ul className={e.promeniDnes} aria-label="Промените от днес">
                {promeni.map((r) => {
                  const nov = r.etiketi.some((t) => t.startsWith("нов ·"));
                  const neNosi = !r.aktiven && !nov;
                  return (
                    <li key={r.k.id} className={neNosi ? e.neSeNosi : undefined}>
                      <b>{r.k.ime}</b> {r.etiketi.join(" · ")}
                      {neNosi ? <span className={e.neNosi}>не се носи</span> : null}
                    </li>
                  );
                })}
              </ul>
            )}

            <ul className={e.marshrut}>
              {marshrut.slice(0, 6).map((r) => (
                <li key={r.k.id} className={e.adresRed}>
                  <div>
                    <p className={e.adres}>{r.adres}</p>
                    <p>
                      {r.k.ime} <span className={e.dieta} data-dieta={r.k.dieta}>{imeDieta(r.k.dieta)}</span>
                    </p>
                    {r.belezhki.length ? <p className={e.belezhka}>{r.belezhki.join(" · ")}</p> : null}
                  </div>
                  <button type="button" className={e.btnDostaveno} onClick={() => d.dostavi(koi, r.k.id)}>
                    ✓ Доставено
                  </button>
                </li>
              ))}
              {marshrut.length === 0 ? <li className={e.patekaPrazno}>Видимите адреси са доставени ✓</li> : null}
            </ul>
            {moi.length ? (
              <p className={e.dreben} aria-live="polite">
                Последно: {moi[moi.length - 1].chas} ✓ · Милен го вижда веднага.
              </p>
            ) : null}
          </div>
        </div>
      </div>

      <section className={e.panelMilen} aria-labelledby="milen-z">
        <h3 id="milen-z" className={e.panelZ}>
          Ти виждаш докъде са
        </h3>
        <ul className={e.progres}>
          {SHOFYORI.map((s) => {
            const n = dostaveniBroi(s.id);
            const ot = b.shofyori[s.id];
            const p = posledno(s.id);
            return (
              <li key={s.id}>
                <p>
                  <b>{s.ime}</b> · <Broi n={n} /> от {ot}
                </p>
                <div className={e.lentaProgres} aria-hidden="true">
                  <span style={{ transform: `scaleX(${Math.min(1, n / ot)})` }} />
                </div>
                <p className={e.dreben}>
                  последно {p.chas}, {p.kade}
                </p>
              </li>
            );
          })}
        </ul>
        <p className={e.dreben}>Внукът от Варна пита „доставихте ли?“, асистентът му казва часа оттук.</p>
      </section>
    </div>
  );
}

"use client";

import { FIRMA, USLUGI, evro, usluga } from "./danni";
import { Kashta } from "./obshti";
import type { Bs } from "./useBulstroy";
import e from "./ekrani.module.css";

/* Стъпка 1: сайтът на фирмата, страницата за покриви. Клиентът избира ремонт и площ,
   вижда ориентировъчна цена и праща запитване със снимка. */

export function EkranSait({ d, prati }: { d: Bs; prati: () => void }) {
  const u = usluga(d.uslugaId);
  return (
    <div className={e.brauzar}>
      <p className={e.brauzarAdres}>🔒 сайтът на {FIRMA.ime} · Покриви</p>
      <div className={e.saitGlava}>
        <b>Ремонт на покриви с гаранция</b>
        <span>
          {FIRMA.ime} · {FIRMA.grad} · гаранция {d.garancia} години
        </span>
      </div>

      <div className={e.saitMrezha}>
        <div className={e.forma}>
          <p className={e.malZ}>1. Какъв ремонт Ви трябва?</p>
          <div className={e.uslugi}>
            {USLUGI.map((x) => (
              <button
                key={x.id}
                type="button"
                className={`${e.uslugaBtn} ${x.id === d.uslugaId ? e.uslugaAkt : ""}`}
                aria-pressed={x.id === d.uslugaId}
                onClick={() => d.setUslugaId(x.id)}
                disabled={d.izprateno}
              >
                <b>{x.ime}</b>
                <span>{x.kratko}</span>
              </button>
            ))}
          </div>

          <label className={e.pole}>
            2. Колко е покривът? <small>в кв.м, приблизително</small>
            <input
              type="number"
              inputMode="numeric"
              min={10}
              max={2000}
              value={d.ploshtTekst}
              onChange={(ev) => d.setPloshtTekst(ev.target.value)}
              disabled={d.izprateno}
            />
          </label>

          <div className={e.orientir} aria-live="polite">
            <span>Ориентировъчно за {d.plosht} кв.м</span>
            <b>
              от {evro(u.otKvm * d.plosht)} до {evro(u.doKvm * d.plosht)}
            </b>
            <small>примерни цени · точната е след оглед</small>
          </div>
        </div>

        <div className={e.forma}>
          <p className={e.malZ}>3. Снимка и телефон</p>
          <Kashta komini />
          <p className={e.klientRed}>Стефан · кв. Здравец · 08XX XXX XXX</p>
          {d.izprateno ? (
            <div className={e.gotovoBlok}>
              <b>Запитването е пратено ✓</b>
              <span>Стефан вижда: „Благодарим! Офертата идва днес.“</span>
            </div>
          ) : (
            <button type="button" className={`${e.btnGlavenMal} ${e.svetva}`} onClick={prati}>
              Изпратете запитването ➤
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

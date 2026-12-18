"use client";

import { ETAPI_PORACHKA, SMS_ETAP } from "./danni";
import type { Bs } from "./useBulstroy";
import e from "./ekrani.module.css";

/* Поръчките: всички на едно място, по етапи. „Напред“ мести поръчката и праща SMS на клиента сам. */

export function EkranPorachki({ d }: { d: Bs }) {
  return (
    <div className={e.porachki}>
      <dl className={e.broyachi}>
        {(["Запитване", "Оферта", "В работа"] as const).map((et) => (
          <div key={et}>
            <dt>{et}</dt>
            <dd>{d.porachki.filter((p) => p.etap === et).length}</dd>
          </div>
        ))}
      </dl>

      {d.sms ? (
        <p key={`${d.sms.klient}-${d.sms.etap}`} className={`${e.smsBelezhka} ${e.svetne}`} aria-live="polite">
          📱 SMS до {d.sms.klient}, пратен сам: „{SMS_ETAP[d.sms.etap as keyof typeof SMS_ETAP]}“
        </p>
      ) : null}

      <ul className={e.porSpisak}>
        {d.porachki.map((p) => {
          const i = ETAPI_PORACHKA.indexOf(p.etap);
          const krai = i >= ETAPI_PORACHKA.length - 1;
          return (
            <li key={p.id} className={`${e.porKarta} ${p.id === "nova" ? e.porNova : ""}`}>
              <div className={e.porGlava}>
                <b>{p.klient}</b>
                {p.id === "nova" ? <span className={e.novo}>НОВО</span> : null}
              </div>
              <span className={e.porKakvo}>{p.kakvo}</span>
              <ol className={e.porEtapi} aria-label={`Етап: ${p.etap}`}>
                {ETAPI_PORACHKA.map((et, j) => (
                  <li key={et} className={j < i ? e.porMinal : j === i ? e.porSega : ""} title={et}>
                    <span>{et}</span>
                  </li>
                ))}
              </ol>
              {krai ? (
                <span className={e.gotovoMal}>✓ Готово · гаранционната карта е пратена</span>
              ) : (
                <button type="button" className={e.btnMal} onClick={() => d.napredPorachka(p.id)}>
                  Напред: {ETAPI_PORACHKA[i + 1]} →
                </button>
              )}
            </li>
          );
        })}
      </ul>
      <p className={e.dreben}>Клиентите и поръчките са примерни. Текстовете на SMS-ите са Ваши и се сменят.</p>
    </div>
  );
}

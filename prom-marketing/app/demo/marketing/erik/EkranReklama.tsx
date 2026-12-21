"use client";

import { evro, fmt, reklama, reklamaChisla, snimka } from "./danni";
import { Kadar } from "./Snimki";
import type { Mashina } from "./useMashina";
import st from "./ekrani.module.css";

/* Рекламата: черновата за седмицата, хванатата грешка и отчетът ѝ.
   Рекламите винаги чакат „Одобри“ от Ерик. Числата са примерни. */

export function EkranReklama({ m }: { m: Mashina }) {
  const ad = reklama(m.biznes);
  const ch = reklamaChisla(ad, m.pomalko);
  const plochki = [
    { ime: "Похарчено", st: evro(ch.pohartcheno) },
    { ime: "Показвания", st: fmt(ch.pokazvania) },
    { ime: "Кликове", st: fmt(ch.klikove) },
    { ime: "Запитвания от формата", st: String(ch.zapitvania) },
  ];

  return (
    <div className={st.reklamaMrezha}>
      <div>
        <p className={st.ekranUvod}>Кампания: {ad.ime}</p>
        <p className={m.reklamaOk ? st.statusOk : st.chaka} role="status">
          {m.reklamaOk ? "Одобрена ✓ Тръгва, след като Meta я прегледа." : "Чернова · чака твоето „Одобри“"}
        </p>
        <dl className={st.reklamaDanni}>
          <div>
            <dt>Цел</dt>
            <dd>Запитвания (форма във Facebook)</dd>
          </div>
          <div>
            <dt>Къде</dt>
            <dd>Facebook и Instagram</dd>
          </div>
          <div>
            <dt>Кой я вижда</dt>
            <dd>{ad.auditoria}</dd>
          </div>
          <div>
            <dt>Бюджет (примерно)</dt>
            <dd>
              {ch.budjet} € на ден, {ad.dni} дни (до {ch.limit} €){m.pomalko ? " · намален ✓" : ""}
            </dd>
          </div>
        </dl>

        <div className={st.hvanato}>
          <p className={st.hvanatoZ}>⛔ Спрях 1 нещо, преди да стигне до теб</p>
          <p>
            <s>{ad.spryano.kakvo}</s>
          </p>
          <p className={st.dreben}>{ad.spryano.zashto}</p>
          <p>
            Сложих вместо него: <b>{ad.spryano.vmesto}</b>.
          </p>
        </div>

        {!m.reklamaOk ? (
          <div className={st.redBtn}>
            <button type="button" className={st.btnGlaven} onClick={m.odobriReklama}>
              Одобри рекламата
            </button>
            {!m.pomalko ? (
              <button type="button" className={st.btnTihMalak} onClick={m.namaliBudjet}>
                Поправи: по-малък бюджет
              </button>
            ) : null}
          </div>
        ) : null}
      </div>

      <div>
        <div className={st.reklamaKadar}>
          <Kadar scena={snimka(ad.snimka).scena} biznes={m.biznes} nadpis={ad.nadpis} etiket="примерна" />
          <div className={st.reklamaTekst}>
            {ad.redove.map((r) => (
              <p key={r}>{r}</p>
            ))}
            <span className={st.fbCta}>Изпрати запитване</span>
          </div>
        </div>
        <p className={st.dreben}>Рекламата с твоята снимка и твоя дизайн. Снимката е примерна.</p>

        <h3 className={st.h3}>След 5 дни отчетът ѝ изглежда така (примерно)</h3>
        <ul className={st.plochki}>
          {plochki.map((p) => (
            <li key={p.ime}>
              <small>{p.ime}</small>
              <b>{p.st}</b>
            </li>
          ))}
        </ul>
        <p className={st.dreben}>
          {m.reklamaOk ? "Същите числа влизат в отчета в понеделник." : "В отчета в понеделник влизат, щом я одобриш. Дотогава рекламата не харчи нищо."}
        </p>
      </div>
    </div>
  );
}

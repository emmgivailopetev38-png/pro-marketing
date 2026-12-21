"use client";

import { useEffect, useState } from "react";
import { FIRMA, chislo } from "./danni";
import { PALEN, otchet, type Sastoyanie } from "./useBulstroy";
import e from "./ekrani.module.css";

/* Общите парчета: рисунката на къщата с покрива (само форми, без снимки), сградата, отчетът. */

export function Kashta({ komini = false }: { komini?: boolean }) {
  return (
    <span className={e.kashtaRis} role="img" aria-label="Примерна снимка: къща на 2 етажа с керемиден покрив и 2 комина">
      <span className={e.nebe} aria-hidden="true" />
      {komini ? (
        <>
          <span className={`${e.komin} ${e.komin1}`} aria-hidden="true" />
          <span className={`${e.komin} ${e.komin2}`} aria-hidden="true" />
        </>
      ) : null}
      <span className={e.pokriv} aria-hidden="true" />
      <span className={e.stena} aria-hidden="true">
        {Array.from({ length: 4 }, (_, i) => (
          <span key={i} className={e.prozorec} />
        ))}
      </span>
      <span className={e.zemya} aria-hidden="true" />
      <span className={e.primerna}>примерна снимка</span>
    </span>
  );
}

/** Новата сграда: 5 етажа, по 4 апартамента. */
export function Sgrada({ mal = false }: { mal?: boolean }) {
  return (
    <span className={`${e.sgrada} ${mal ? e.sgradaMal : ""}`} role="img" aria-label="Примерна визия на новата жилищна сграда">
      <span className={e.nebe2} aria-hidden="true" />
      <span className={e.blok} aria-hidden="true">
        {Array.from({ length: 20 }, (_, i) => (
          <span key={i} className={`${e.blokProzorec} ${i % 7 === 2 ? e.blokSvetne : ""}`} />
        ))}
      </span>
      <span className={e.zemya} aria-hidden="true" />
      {!mal ? <span className={e.primerna}>примерна визия</span> : null}
    </span>
  );
}

function redoveOtchet(s: Sastoyanie) {
  const o = otchet(s);
  return [
    { ik: "🏠", t: `Запитвания за покриви: ${o.pokrivi}. Офертите се направиха сами по Вашите цени.` },
    { ik: "📄", t: `Одобрихте ${o.oferti} оферти. Приеха ${o.prieti}${o.prieti ? ` и влязоха в Поръчките` : ""}.` },
    { ik: "🏢", t: `Купувачи за новата сграда: ${o.kupuvachi}. ${o.ogledi ? `${o.ogledi} записа оглед сам от сайта.` : "Огледи от сайта: 0."}` },
    { ik: "🌙", t: `${o.nosht} запитвания дойдоха след 21:00. Всеки получи потвърждение веднага, офертите Ви чакаха сутринта.` },
    { ik: "🛡", t: `Всяка оферта е с гаранция ${o.garancia} години, както сте я настроили.` },
    { ik: "⏱", t: `Вие отделихте около ${o.minuti} минути: одобрения и обаждания на купувачи.` },
  ];
}

/** Отчетът в понеделник в 8:00 като чат на телефона, с „Пише…“ преди всеки ред. */
export function Otchet({ s, malkoDvizhenie }: { s: Sastoyanie; malkoDvizhenie: boolean }) {
  const r = redoveOtchet(s);
  const [pokazani, setPokazani] = useState(0);
  const vsichki = r.length + 1;
  const vidimi = malkoDvizhenie ? vsichki : pokazani;

  useEffect(() => {
    if (malkoDvizhenie || pokazani >= vsichki) return;
    const t = window.setTimeout(() => setPokazani((n) => n + 1), pokazani === 0 ? 600 : 800);
    return () => window.clearTimeout(t);
  }, [pokazani, vsichki, malkoDvizhenie]);

  return (
    <div className={e.telefon}>
      <div className={e.telLenta}>
        <span className={e.telAvatar} aria-hidden="true">
          РБ
        </span>
        <span>
          <b>{FIRMA.ime} · седмицата</b>
          <small>08:00 · понеделник, 11.01</small>
        </span>
      </div>
      <div className={e.chat} aria-live="polite">
        {vidimi >= 1 ? <p className={e.balonZ}>Добро утро! Седмицата 04–10.01:</p> : null}
        {r.slice(0, Math.max(0, vidimi - 1)).map((x) => (
          <p key={x.ik} className={e.balonO}>
            <span aria-hidden="true">{x.ik}</span> {x.t}
          </p>
        ))}
        {vidimi < vsichki ? <p className={e.pishe}>Пише…</p> : null}
      </div>
      {vidimi >= vsichki ? (
        <div className={e.gotovo}>
          <b>Седмицата е отчетена ✓</b>
          <span>Числата са примерни, от симулацията.</span>
        </div>
      ) : null}
    </div>
  );
}

/** Малката картинка на отчета (краят на страницата). */
export function OtchetMini({ s }: { s?: Sastoyanie }) {
  const o = otchet(s ?? PALEN);
  return (
    <figure className={e.mini} aria-label={`Пример: седмицата на фирмата, ${o.zapitvania} запитвания, ${o.prieti} приети оферти`}>
      <p className={e.miniLenta}>
        <b>{FIRMA.ime}</b> · понеделник, 8:00
      </p>
      <dl className={e.miniChisla}>
        <div>
          <dt>запитвания от сайта</dt>
          <dd>{chislo(o.zapitvania)}</dd>
        </div>
        <div>
          <dt>готови оферти</dt>
          <dd>{o.oferti}</dd>
        </div>
        <div>
          <dt>приети</dt>
          <dd>{o.prieti}</dd>
        </div>
        <div>
          <dt>купувачи за сградата</dt>
          <dd>{o.kupuvachi}</dd>
        </div>
      </dl>
      <p className={e.miniGotovo}>Вие: около {o.minuti} минути за седмицата ✓</p>
      <figcaption className={e.miniPodpis}>Примерни числа от симулацията.</figcaption>
    </figure>
  );
}

"use client";

import { useEffect, useState } from "react";
import { FIRMA, cenaTekst, chislo, type Obyava } from "./danni";
import { PALEN, otchet, type Sastoyanie } from "./smetki";
import e from "./ekrani.module.css";

/* Общите парчета: рисунката на имота (само форми, без снимки), числото, което светва, отчетът. */

export function Broi({ n }: { n: number }) {
  return (
    <span key={n} className={e.broi}>
      {chislo(n)}
    </span>
  );
}

/** Рисунката на имота: сграда, къща с двор, светла стая, витрина или поле. */
export function Snimka({ o, korica = false, mal = false }: { o: Obyava; korica?: boolean; mal?: boolean }) {
  return (
    <span className={`${e.snimka} ${e[`ris_${o.ris}`]} ${mal ? e.snimkaMal : ""}`} role="img" aria-label={`Примерна снимка: ${o.zaglavie}`}>
      <span className={e.risNebe} aria-hidden="true" />
      {o.ris === "grad" || o.ris === "svetlo" ? (
        <span className={e.blok} aria-hidden="true">
          {Array.from({ length: 12 }, (_, i) => (
            <span key={i} className={e.prozorec} />
          ))}
        </span>
      ) : null}
      {o.ris === "dvor" ? (
        <span className={e.kashta} aria-hidden="true">
          <span className={e.pokriv} />
          <span className={e.stena} />
          <span className={e.vrata} />
        </span>
      ) : null}
      {o.ris === "ofis" ? <span className={e.vitrina} aria-hidden="true" /> : null}
      {o.ris === "pole" ? <span className={e.niva} aria-hidden="true" /> : null}
      <span className={e.zemya} aria-hidden="true" />
      {!mal ? <span className={e.primerna}>примерна снимка</span> : null}
      {korica ? <span className={e.korica}>{o.korica}</span> : null}
    </span>
  );
}

/** Картата на обявата в сайта. */
export function ObyavaKarta({ o, nova = false }: { o: Obyava; nova?: boolean }) {
  return (
    <span className={e.karta}>
      <Snimka o={o} mal />
      {nova ? <span className={e.novo}>НОВО</span> : null}
      <span className={e.kartaTyalo}>
        <b>{o.zaglavie}</b>
        <span className={e.kartaInfo}>
          {o.kvartal} · {chislo(o.kvm)} кв.м{o.etaj ? ` · ет. ${o.etaj}` : ""}
        </span>
        <span className={e.kartaCena}>
          {cenaTekst(o)} <small>примерно</small>
        </span>
      </span>
    </span>
  );
}

function redoveOtchet(s: Sastoyanie) {
  const o = otchet(s);
  return [
    o.obyavi
      ? { ik: "🏠", t: `Пуснахте ${o.obyavi} нови обяви. Видяха ги ${chislo(o.vidyali)} души във Facebook и Instagram.` }
      : { ik: "🏠", t: "Нови обяви: 0. Пратете обява и я одобрете, и тя ще е тук." },
    { ik: "🌐", t: `В сайта има ${o.vSaita} обяви, подредени по продажба, наем и квартал.` },
    { ik: "💬", t: `Запитвания: ${o.zapitvania}. Асистентът отговори сам на ${o.sam}, на брокера предаде ${o.predadeni}.` },
    { ik: "🔑", t: s.ogledi === "asistent" ? `Записани огледи: ${o.ogledi}. Всеки е в календара с часа и телефона.` : `Искания за оглед: ${o.ogledi}. Брокерът ги получи с телефона на човека.` },
    { ik: "🌙", t: `${o.nosht} запитвания дойдоха след 21:00. Отговорени са за минута.` },
    { ik: "🧠", t: `Научи ${o.nauchi} нов отговор от Вас: паркомястото в Центъра.` },
    { ik: "⏱", t: `Вие отделихте ${o.minuti} минути: ${o.obyavi ? "одобрихте обявите и " : ""}поехте ${o.predadeni} предадени запитвания.` },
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
          ВИ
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
    <figure className={e.mini} aria-label={`Пример: седмицата на агенцията, ${o.zapitvania} запитвания, ${o.ogledi} огледа`}>
      <p className={e.miniLenta}>
        <b>{FIRMA.ime}</b> · понеделник, 8:00
      </p>
      <dl className={e.miniChisla}>
        <div>
          <dt>обяви в сайта</dt>
          <dd>{o.vSaita}</dd>
        </div>
        <div>
          <dt>души видяха новите</dt>
          <dd>{chislo(o.vidyali)}</dd>
        </div>
        <div>
          <dt>запитвания</dt>
          <dd>{o.zapitvania}</dd>
        </div>
        <div>
          <dt>огледа</dt>
          <dd>{o.ogledi}</dd>
        </div>
      </dl>
      <p className={e.miniGotovo}>Вие: {o.minuti} минути за цялата седмица ✓</p>
      <figcaption className={e.miniPodpis}>Примерни числа от симулацията.</figcaption>
    </figure>
  );
}

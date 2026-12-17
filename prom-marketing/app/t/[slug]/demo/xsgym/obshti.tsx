"use client";

import { useEffect, useState } from "react";
import type { Klip, KogaVika } from "./danni";
import { otchet, type Sastoyanie } from "./smetki";
import e from "./ekrani.module.css";

/* Общите парчета: кадърът на клипа (CSS картинка), числото, което светва, и отчетът в понеделник. */

const bg = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0");

/** Число, което светва за миг, когато се смени (без анимация при „Намали движението“). */
export function Broi({ n }: { n: number }) {
  return (
    <span key={n} className={e.broi}>
      {bg(n)}
    </span>
  );
}

/** Рисунката в клипа: сутрешна зала, щанга или новият уред. Само форми, без снимки. */
function Risunka({ id }: { id: Klip["id"] }) {
  if (id === "sutrin")
    return (
      <span className={`${e.ris} ${e.risSutrin}`} aria-hidden="true">
        <span className={e.slance} />
        <span className={e.prozorec} />
        <span className={e.chasCifri}>06:30</span>
      </span>
    );
  if (id === "trenirovka")
    return (
      <span className={`${e.ris} ${e.risShtanga}`} aria-hidden="true">
        <span className={e.lost} />
        <span className={`${e.disk} ${e.diskL}`} />
        <span className={`${e.disk} ${e.diskL2}`} />
        <span className={`${e.disk} ${e.diskD}`} />
        <span className={`${e.disk} ${e.diskD2}`} />
        <span className={e.pod} />
      </span>
    );
  return (
    <span className={`${e.ris} ${e.risUred}`} aria-hidden="true">
      <span className={e.ramka} />
      <span className={e.kabel} />
      <span className={e.teglo} />
      <span className={e.sedalka} />
    </span>
  );
}

/** Кадърът на клипа. gotovi = колко етапа са минали: 1 надписи, 2 корица, 3 текст, 4 в календара. */
export function KlipKadar({ k, gotovi = 0, mal = false }: { k: Klip; gotovi?: number; mal?: boolean }) {
  return (
    <span className={`${e.kadar} ${mal ? e.kadarMal : ""}`} role="img" aria-label={`Примерен клип: ${k.ime}${gotovi >= 2 ? `, корица „${k.korica}“` : ""}`}>
      <Risunka id={k.id} />
      <span className={e.primerenKlip}>примерен клип</span>
      {gotovi >= 2 ? <span className={e.korica}>{k.korica}</span> : null}
      {gotovi >= 1 && !mal ? <span className={e.nadpis}>{k.nadpisi[gotovi >= 2 ? 2 : 0]}</span> : null}
      {gotovi >= 1 && !mal ? <span className={e.aiZnak}>🤖 надписи с AI</span> : null}
    </span>
  );
}

function redoveOtchet(s: Sastoyanie) {
  const o = otchet(s);
  return [
    o.reels
      ? { ik: "🎬", t: `Излязоха ${o.reels} рийла във Facebook и Instagram. Видяха ги ${bg(o.vidyali)} души.` }
      : { ik: "🎬", t: "Рийли: 0. Пратете клип и одобрете седмицата, и той ще е тук." },
    { ik: "💬", t: `Въпроси: ${o.vaprosi}. Асистентът отговори сам на ${o.sam}, на Вас предаде ${o.predadeni}.` },
    { ik: "🌙", t: `${o.nosht} въпроса дойдоха след 23:00. Отговорени са за минута.` },
    { ik: "🏋️", t: `Записани за пробна тренировка: ${o.proba}.` },
    { ik: "🧠", t: `Научи ${o.nauchi} нов отговор от Вас: паркингът.` },
    { ik: "⏱", t: `Вие отделихте ${o.minuti} минути: ${o.reels ? "одобрихте седмицата и " : ""}отговорихте на ${o.predadeni} въпроса.` },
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
          XS
        </span>
        <span>
          <b>XS GYM · седмицата онлайн</b>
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

/** Малката картинка на отчета (началото и краят на страницата). */
export function OtchetMini({ s }: { s?: Sastoyanie }) {
  const o = otchet(s ?? { prateni: ["sutrin", "trenirovka", "ured"], odobreno: true, koga: "personalni" as KogaVika });
  return (
    <figure className={e.mini} aria-label={`Пример: седмицата на XS GYM онлайн, ${o.reels} рийла, ${o.sam} отговорени въпроса`}>
      <p className={e.miniLenta}>
        <b>XS GYM</b> · понеделник, 8:00
      </p>
      <dl className={e.miniChisla}>
        <div>
          <dt>рийла излязоха</dt>
          <dd>{o.reels}</dd>
        </div>
        <div>
          <dt>души ги видяха</dt>
          <dd>{bg(o.vidyali)}</dd>
        </div>
        <div>
          <dt>въпроса отговори асистентът</dt>
          <dd>{o.sam}</dd>
        </div>
        <div>
          <dt>записани за пробна</dt>
          <dd>{o.proba}</dd>
        </div>
      </dl>
      <p className={e.miniGotovo}>Вие: {o.minuti} минути за цялата седмица ✓</p>
      <figcaption className={e.miniPodpis}>Примерни числа от симулацията по-долу.</figcaption>
    </figure>
  );
}

"use client";

import { useEffect, useState } from "react";
import { DIETI, SABITIA, SHOFYORI, type Promyana } from "./danni";
import { PREDAVA_NACHALO, sutrin, type Predava } from "./smetki";
import e from "./ekrani.module.css";

/* Общи парчета: числото, което светва при смяна, и сутрешното съобщение в 5:00. */

/** Число, което светва за миг, когато се смени (без анимация при „Намали движението“). */
export function Broi({ n, ton }: { n: number; ton?: "tamen" }) {
  return (
    <span key={n} className={`${e.broi} ${ton === "tamen" ? e.broiTamen : ""}`}>
      {n.toLocaleString("bg-BG")}
    </span>
  );
}

export const AI = () => <span className={e.aiZnak}>🤖 AI асистент</span>;

/** Целият ден (всичките 9 обаждания) плюс „Опитай сам“: утрото след него. */
export const celiyDen = (opiti: Promyana[]) => [...SABITIA.flatMap((s) => s.promeni), ...opiti];

function redove(promeni: Promyana[], opiti: number, predava: Predava) {
  const { b, d } = sutrin(promeni, SABITIA.length, opiti, predava);
  const dieti = DIETI.map((x) => `${x.ime} ${b.dieti[x.id]}`).join(" · ");
  const marshruti = SHOFYORI.map((s) => `${s.ime} ${b.shofyori[s.id]}`).join(" · ");
  return [
    { ik: "🍲", t: `Кухнята за днес: ${b.obshto} порции · ${dieti}` },
    { ik: "🚚", t: `Маршрутите са в телефоните: ${marshruti}` },
    { ik: "📞", t: `Вчера: ${d.obazhdania} обаждания · ${d.sami} записани сами · ${d.predadeni} предадени на теб · всички приключени` },
    { ik: "🌡", t: "Дневниците: 1 сигнал (млечни 3, 7,8 °C), проверен в 07:20" },
    { ik: "✓", t: "Нищо не е забравено." },
  ];
}

/** Сутрешното съобщение като чат на телефона, с „Пише…“ преди всеки ред. */
export function Sutrin({
  promeni,
  opiti,
  predava,
  malkoDvizhenie,
}: {
  promeni: Promyana[];
  opiti: number;
  predava: Predava;
  malkoDvizhenie: boolean;
}) {
  const r = redove(promeni, opiti, predava);
  const [pokazani, setPokazani] = useState(0);
  const vsichki = r.length + 1;
  const vidimi = malkoDvizhenie ? vsichki : pokazani;

  useEffect(() => {
    if (malkoDvizhenie || pokazani >= vsichki) return;
    const t = window.setTimeout(() => setPokazani((n) => n + 1), pokazani === 0 ? 700 : 900);
    return () => window.clearTimeout(t);
  }, [pokazani, vsichki, malkoDvizhenie]);

  return (
    <div className={e.telefon}>
      <div className={e.telLenta}>
        <span className={e.telAvatar} aria-hidden="true">
          П
        </span>
        <span>
          <b>Патронажът</b>
          <small>05:00 · вторник, 22.12</small>
        </span>
      </div>
      <div className={e.chat} aria-live="polite">
        {vidimi >= 1 ? <p className={e.balonZ}>Добро утро, Милен · вторник, 22.12</p> : null}
        {r.slice(0, Math.max(0, vidimi - 1)).map((x) => (
          <p key={x.ik} className={e.balon}>
            <span aria-hidden="true">{x.ik}</span> {x.t}
          </p>
        ))}
        {vidimi < vsichki ? <p className={e.pishe}>Пише…</p> : null}
      </div>
      {vidimi >= vsichki ? (
        <div className={e.gotovDen}>
          <b>Готово за деня ✓</b>
          <span>Ти отиваш в кухнята.</span>
        </div>
      ) : null}
    </div>
  );
}

/** Малката картинка на сутрешното съобщение (началото и краят на страницата). */
export function SutrinMini({ opiti = [], predava = PREDAVA_NACHALO }: { opiti?: Promyana[]; predava?: Predava }) {
  const r = redove(celiyDen(opiti), opiti.length, predava);
  return (
    <figure className={e.mini} aria-label="Пример: сутрешното съобщение в 5:00">
      <p className={e.miniLenta}>
        <b>05:00</b> · съобщение до Милен
      </p>
      <p className={e.balonZ}>Добро утро, Милен</p>
      {r.slice(0, 3).map((x) => (
        <p key={x.ik} className={e.balon}>
          <span aria-hidden="true">{x.ik}</span> {x.t}
        </p>
      ))}
      <p className={e.miniGotovo}>Готово за деня ✓</p>
      <figcaption className={e.miniPodpis}>Примерни числа от симулацията по-долу</figcaption>
    </figure>
  );
}

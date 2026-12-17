"use client";

import type { RefObject } from "react";
import type { DemoKontakt } from "@/app/demo/demo-kontakt";
import { Krai } from "./Krai";
import type { Xs } from "./useXs";
import st from "./xs.module.css";

/* Разделите под демото: накратко, какво се променя в деня, как се учи, после. Въпросите и краят са в Krai.tsx. */

const NAKRATKO = [
  { koi: "Вие", kakvo: "снимате клип на телефона и го пращате във Viber. В неделя одобрявате седмицата с едно натискане, а в понеделник в 8:00 получавате отчета." },
  { koi: "Клиентите Ви", kakvo: "получават отговор за минута в Messenger, Instagram и коментарите, и в 23:30. Записват се за пробна тренировка направо в чата." },
  { koi: "Хората в Русе", kakvo: "виждат XS GYM в Google, във Facebook и в Instagram всяка седмица, с нови клипове от залата." },
];

const PROMYANA = [
  { dnes: "Отговаряте сами на всяко съобщение, между тренировките.", s: "Асистентът отговаря сам. На Вас предава само каквото сте избрали." },
  { dnes: "За всеки пост пишете текст.", s: "Пращате клипа. Надписите, текстът и корицата идват готови за одобрение." },
  { dnes: "Постът излиза, когато остане време.", s: "Постовете излизат по график, във Facebook и в Instagram наведнъж." },
  { dnes: "Въпрос в 23:30 чака до сутринта.", s: "Отговорът идва за минута, и в 23:30." },
  { dnes: "За залата се научава от уста на уста.", s: "Google профилът и местната реклама Ви показват на хората около центъра." },
];

const UCHI = [
  { z: "От Вашите отговори", t: "Цените на картите и правилата ни ги давате веднъж. Каквото асистентът не знае, го пита Вас и научава от отговора Ви." },
  { z: "От клиповете", t: "Надписите и текстовете следват стила на залата и мотото Ви „TRAIN HARD. STAY STRONG.“" },
  { z: "Facebook и Instagram", t: "Свързваме ги с Вашата страница и с профила @xsgym.ruse. Асистентът отговаря в съобщенията и в коментарите." },
  { z: "Вие одобрявате", t: "Постовете и отговорите на отзивите излизат само с Вашето одобрение. Одобрен пост спирате с едно натискане." },
  { z: "Всяка седмица", t: "В понеделник в 8:00 получавате отчета: какво излезе и кой се записа за пробна тренировка." },
];

const POSLE = [
  "Напомняне сутринта до записаните за пробна тренировка.",
  "Асистентът да отговаря и във Viber.",
  "Готови постове за празниците и за промоциите, които пуснете Вие.",
  "Месечен преглед кои клипове събират най-много хора.",
];

export function Sekcii({
  kraiRef,
  otnachalo,
  d,
  kontakt,
  preprati,
}: {
  kraiRef: RefObject<HTMLElement | null>;
  otnachalo: () => void;
  d: Xs;
  kontakt: DemoKontakt;
  preprati: string;
}) {
  return (
    <>
      <section ref={kraiRef} className={st.sekcia} aria-labelledby="nakratko-z">
        <div className={st.obvivka}>
          <h2 id="nakratko-z" className={st.h2}>
            Накратко: какво получавате
          </h2>
          <ul className={st.nakratko}>
            {NAKRATKO.map((n) => (
              <li key={n.koi}>
                <b>{n.koi}</b> {n.kakvo}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className={`${st.sekcia} ${st.sekciaTon}`} aria-labelledby="promyana-z">
        <div className={st.obvivka}>
          <h2 id="promyana-z" className={st.h2}>
            Какво се променя в деня Ви
          </h2>
          <div className={st.den} role="table" aria-label="Днес и с асистента">
            <div className={st.denRed} role="row">
              <span role="columnheader" className={st.denGlava}>
                Днес
              </span>
              <span role="columnheader" className={st.denGlava}>
                С асистента
              </span>
            </div>
            {PROMYANA.map((x) => (
              <div key={x.dnes} className={st.denRed} role="row">
                <span role="cell" className={st.denDnes}>
                  {x.dnes}
                </span>
                <span role="cell" className={st.denS}>
                  {x.s}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className={st.sekcia} aria-labelledby="uchi-z">
        <div className={st.obvivka}>
          <h2 id="uchi-z" className={st.h2}>
            Как се учи
          </h2>
          <dl className={st.uchi}>
            {UCHI.map((u) => (
              <div key={u.z}>
                <dt>{u.z}</dt>
                <dd>{u.t}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className={`${st.sekcia} ${st.sekciaTon}`} aria-labelledby="posle-z">
        <div className={st.obvivka}>
          <h2 id="posle-z" className={st.h2}>
            После, когато решите
          </h2>
          <ul className={st.posle}>
            {POSLE.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </div>
      </section>

      <Krai otnachalo={otnachalo} d={d} kontakt={kontakt} preprati={preprati} />
    </>
  );
}

"use client";

import type { RefObject } from "react";
import type { DemoKontakt } from "@/app/demo/demo-kontakt";
import { Krai } from "./Krai";
import type { Im } from "./useImoti";
import st from "./im.module.css";

/* Разделите под демото: накратко, какво се променя в деня, как се нагажда, после. Въпросите и краят са в Krai.tsx. */

const NAKRATKO = [
  { koi: "Вие", kakvo: "пращате обявата от телефона: линка от imot.bg или снимките. Одобрявате с едно натискане, а в понеделник в 8:00 получавате отчета." },
  { koi: "Купувачите", kakvo: "намират всички Ваши обяви на едно място, подредени по продажба, наем, квартал и тип. Питат и получават отговор за минута, и в 23:00." },
  { koi: "Хората в Русе", kakvo: "виждат всяка нова обява във Facebook, в Instagram и в групите за имоти в града." },
];

const PROMYANA = [
  { dnes: "Обявите са само в профила в imot.bg.", s: "Всяка обява е и в Вашия сайт, със своя страница и линк." },
  { dnes: "Купувачът търси Вашите обяви между всички останали.", s: "Вижда само Вашите, подредени по продажба, наем, квартал и тип." },
  { dnes: "Новата обява стига до хората, които влизат в imot.bg.", s: "Излиза и като пост във Facebook, Instagram и групите в Русе." },
  { dnes: "Въпрос в 23:00 чака до сутринта.", s: "Асистентът отговаря за минута и записва огледа." },
];

const UCHI = [
  { z: "От Вашите обяви", t: "Взима снимките и данните от обявата, която пратите. Текстът и страницата чакат одобрението Ви." },
  { z: "От Вашите отговори", t: "Каквото асистентът не знае, пита Вас и научава от отговора Ви. Цената и пазарлъка винаги ги води брокерът." },
  { z: "Вашият календар", t: "Огледите влизат в календара на брокера с часа, адреса и телефона на човека." },
  { z: "Facebook и Instagram", t: "Свързваме сайта със страницата и профила на агенцията. Постовете излизат от Ваше име." },
  { z: "Всяка седмица", t: "В понеделник в 8:00 получавате отчета: колко хора видяха обявите, колко питаха и колко огледа има." },
];

const POSLE = [
  "Продадена или отдадена обява излиза от сайта сама, с отметка „продаден“ в поста.",
  "Купувачът оставя какво търси, а системата му праща новите обяви, които пасват.",
  "Страница за собственици, които искат да продадат с Вас.",
  "Асистентът да отговаря и във Viber.",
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
  d: Im;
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
            Какво се променя
          </h2>
          <div className={st.den} role="table" aria-label="Днес и със системата">
            <div className={st.denRed} role="row">
              <span role="columnheader" className={st.denGlava}>
                Днес
              </span>
              <span role="columnheader" className={st.denGlava}>
                Със системата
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
            Как се нагажда към Вас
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

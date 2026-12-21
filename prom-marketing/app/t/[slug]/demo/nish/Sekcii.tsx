"use client";

import type { RefObject } from "react";
import type { DemoKontakt } from "@/app/demo/demo-kontakt";
import { vitrinaNaKontakt } from "@/app/demo/demo-kontakt";
import type { Zapis } from "./danni";
import { Krai } from "./Krai";
import st from "./nish.module.css";

/* Разделите под демото: накратко, какво се променя, как се нагажда,
   какво вече работи при други, после. Въпросите и краят са в Krai.tsx. */

const NAKRATKO = [
  { koi: "Вие", kakvo: "одобрявате постовете с едно натискане, а в понеделник в 8:00 получавате отчета за седмицата." },
  { koi: "Екипът", kakvo: "вижда общия график, а всеки специалист и своя ден на телефона, с бележките на родителите. По време на преглед никой не звъни." },
  { koi: "Рецепцията", kakvo: "записва по телефона в същия график и получава въпросите, на които системата няма отговор." },
  { koi: "Родителите", kakvo: "си записват час за 30 секунди, денонощно, от Facebook, Google, сайта или Viber. Предния ден получават напомняне." },
];

const PROMYANA = [
  { dnes: "Всеки специалист записва отделно.", s: "Един общ график. Всеки вижда своя ден на телефона." },
  { dnes: "Родителят търси кой от 7-те номера да набере.", s: "Един линк навсякъде: бутонът „Запазете“ във Facebook, Google, сайта и Viber." },
  { dnes: "Записването минава през телефоните на специалистите.", s: "Родителите се записват сами, и в 21:40." },
  { dnes: "Ако родител забрави часа си, мястото остава празно.", s: "Напомняне предния ден, с „Потвърждавам“ и „Сменям“." },
  { dnes: "Ако някой отмени, часът трудно се запълва.", s: "Отива при чакащите. Взима го първият, който каже „Да“." },
  { dnes: "Постовете във Facebook чакат свободна минута.", s: "2 готови поста седмично. Вие само ги одобрявате." },
];

const NAGAJDA = [
  { z: "Специалистите и услугите", t: "Въвеждаме ги веднъж, заедно с Вас: кой какво прави, колко трае часът и в кои дни работи." },
  { z: "Линкът", t: "Слагаме го в бутона „Запазете“ на Facebook страницата, в Google профила и на сегашния сайт. Нов сайт не е нужен." },
  { z: "Напомнянията", t: "Идват по Viber или SMS, според родителя." },
  { z: "Данните за детето", t: "Пазят се само име, възраст и телефон на родителя. Без диагнози." },
  { z: "Кое е онлайн", t: "Решавате Вие. Всяка услуга може да остане само по телефона." },
  { z: "Всяка седмица", t: "Гледаме заедно как върви записването и поправяме каквото трябва." },
];

const POSLE = [
  "Асистент във Facebook Messenger и Viber, който отговаря на родителите (работно време, какво да носят) и записва час.",
  "Записване за събития с брой места: срещите за кърмещи майки, празникът на кърменето.",
  "Записване за групи: Монтесори, плуване.",
  "Нов сайт с вградено записване, когато решите.",
];

export function Sekcii({
  kraiRef,
  otnachalo,
  opiti,
  kontakt,
  celoIme,
  preprati,
}: {
  kraiRef: RefObject<HTMLElement | null>;
  otnachalo: () => void;
  opiti: Zapis[];
  kontakt: DemoKontakt;
  celoIme: string;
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

      <section className={st.sekcia} aria-labelledby="nagajda-z">
        <div className={st.obvivka}>
          <h2 id="nagajda-z" className={st.h2}>
            Как се нагажда към Вас
          </h2>
          <dl className={st.nagajda}>
            {NAGAJDA.map((u) => (
              <div key={u.z}>
                <dt>{u.z}</dt>
                <dd>{u.t}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className={`${st.sekcia} ${st.sekciaTon}`} aria-labelledby="drugi-z">
        <div className={st.obvivka}>
          <h2 id="drugi-z" className={st.h2}>
            Това вече работи при други
          </h2>
          <div className={st.drugi}>
            <figure className={st.video}>
              <video src="/otzivi/video/ivo.mp4" poster="/otzivi/video/ivo.jpg" controls preload="none" playsInline width={400} height={500} />
              <figcaption>
                <b>Иво · кредитен консултант, Плевен</b>
                <span>AI система за заявките му</span>
                <span>Договор с клиент за под 2 минути</span>
              </figcaption>
            </figure>
            <p className={st.drugiTekst}>
              <a href={vitrinaNaKontakt(kontakt)}>Още видео отзиви от наши клиенти →</a>
            </p>
          </div>
        </div>
      </section>

      <section className={st.sekcia} aria-labelledby="posle-z">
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

      <Krai otnachalo={otnachalo} opiti={opiti} kontakt={kontakt} celoIme={celoIme} preprati={preprati} />
    </>
  );
}

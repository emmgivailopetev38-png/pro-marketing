"use client";

import { useState, type RefObject } from "react";
import type { Promyana } from "./danni";
import { Krai } from "./Krai";
import type { Predava } from "./smetki";
import st from "./milen.module.css";

/* Разделите под демото: накратко, какво се сменя в деня, как се нагажда,
   какво вече работи при други, после. Въпросите и краят са в Krai.tsx. */

const NAKRATKO = [
  { koi: "Ти", kakvo: "получаваш готовия ден на телефона в 5:00. До теб стигат само обажданията, които сам избереш в „Настройки“. В края на месеца идва отчетът." },
  { koi: "Асистентът", kakvo: "вдига на 7-те ти номера, казва, че е AI, и записва промяната. Маршрутът и кухнята се сменят веднага." },
  { koi: "Шофьорите", kakvo: "виждат маршрута на телефона, с промените отгоре, и натискат „✓ Доставено“. Ти виждаш часа." },
  { koi: "Кухнята", kakvo: "получава листа за утре, сметнат от маршрутите, с диетите и етикетите като „без лук“. Дневниците се пишат от телефона." },
];

const PROMYANA = [
  { dnes: "В 5:00 графикът в Excel и 10+ корекции на шофьор.", s: "Маршрутите са готови от предния ден. Промените влизат сами, докато хората звънят." },
  { dnes: "Бройките за кухнята ги смяташ втори път.", s: "Листът за кухнята се смята от маршрутите." },
  { dnes: "130–150 обаждания на 7 номера и листчета.", s: "Асистентът вдига и записва. До теб стигат само тези, които сам избереш (в примерния ден 5 от 136)." },
  { dnes: "Графикът е на хартия.", s: "Шофьорът вижда промяната на телефона. Ти виждаш в колко часа е доставено." },
  { dnes: "Температурните дневници за 15–20 хладилни съоръжения ги водиш всеки ден.", s: "Пишат се от телефона и са готови за показване при проверка." },
  { dnes: "Статистиката в края на месеца я правиш на ръка.", s: "Отчетът идва готов." },
];

const NAGAJDA = [
  { z: "Клиентите от Excel", t: "Качваме ги веднъж, с диетите, бележките и адресите." },
  { z: "Менюто за седмицата", t: "Пишеш го ти или го качваш. От него излизат листът за кухнята и списъкът за Метро." },
  { z: "Какво знае асистентът", t: "Менюто, диетите и протокола ти за нов клиент: заболявания, алергии, какво не яде, възраст, ТЕЛК." },
  { z: "Номерата ти", t: "Старите 7 номера се пренасочват към асистента. Хората звънят там, където са свикнали." },
  { z: "Копие всеки ден", t: "Пазим копие на всичко всеки ден. С един бутон теглиш всичко в Excel, за да си спокоен след случилото се с предишния софтуер." },
  { z: "Всяка седмица", t: "Преглеждаме разговорите и поправяме, каквото трябва." },
];

const POSLE = [
  "Поръчките от онлайн магазина ти (40–70 на ден) влизат в същата кухня и в същите маршрути.",
  "Фирмите за обяд (15–30), с часа, до който храната трябва да е там. Както каза, „не можеш да му закараш 10 минути преди да му изсече обедът“.",
  "Рецептите и складът: менюто само дърпа количествата.",
  "По желание кратко съобщение до близкия в София или Варна, когато храната е оставена.",
];

function Smetka() {
  const [broi, setBroi] = useState(130);
  const [minuti, setMinuti] = useState(2);
  const vsichko = Math.max(0, broi) * Math.max(0, minuti);
  const ostavat = 5 * Math.max(0, minuti);
  const chas = (m: number) => (m >= 60 ? `${Math.floor(m / 60)} ч ${Math.round(m % 60)} мин` : `${Math.round(m)} мин`);
  return (
    <div className={st.smetka}>
      <h3 className={st.h3}>Сметни го с твоите числа</h3>
      <div className={st.smetkaPoleta}>
        <label>
          <span>Обаждания на ден</span>
          <input type="number" inputMode="numeric" min={0} max={400} value={broi} onChange={(ev) => setBroi(Number(ev.target.value))} />
        </label>
        <label>
          <span>Минути на обаждане (примерно, поправи го)</span>
          <input type="number" inputMode="decimal" min={0} max={20} step={0.5} value={minuti} onChange={(ev) => setMinuti(Number(ev.target.value))} />
        </label>
      </div>
      <p className={st.smetkaRez} aria-live="polite">
        Сега: <b>≈ {chas(vsichko)} на ден</b> на телефона. Ако до теб стигат 5 (както в примерния ден): <b>≈ {chas(ostavat)}</b>.
      </p>
      <p className={st.dreben}>Броят обаждания е от срещата ни, минутите са примерни. Поправи ги, ако трябва.</p>
    </div>
  );
}

export function Sekcii({
  kraiRef,
  otnachalo,
  opiti,
  predava,
}: {
  kraiRef: RefObject<HTMLElement | null>;
  otnachalo: () => void;
  opiti: Promyana[];
  predava: Predava;
}) {
  return (
    <>
      <section ref={kraiRef} className={st.sekcia} aria-labelledby="nakratko-z">
        <div className={st.obvivka}>
          <h2 id="nakratko-z" className={st.h2}>
            Накратко: какво получаваш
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
            Какво се променя в деня ти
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
          <Smetka />
        </div>
      </section>

      <section className={st.sekcia} aria-labelledby="nagajda-z">
        <div className={st.obvivka}>
          <h2 id="nagajda-z" className={st.h2}>
            Как се нагажда към теб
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
            Това вече сме го правили
          </h2>
          <div className={st.drugi}>
            <figure className={st.video}>
              <video src="/videa/eli-zvani.mp4" poster="/videa/eli-zvani.jpg" controls preload="none" playsInline width={400} height={500} />
              <figcaption>
                <b>Ново запитване в 21:14. Ели звъни в 21:16.</b>
                <span>🤖 Ели е AI асистентка. Това е нашата асистентка, за която ти разказа Теодор.</span>
              </figcaption>
            </figure>
            <p className={st.drugiTekst}>Фирма за рециклиране: заявки, шофьори, маршрути и документи в една система.</p>
          </div>
        </div>
      </section>

      <section className={st.sekcia} aria-labelledby="posle-z">
        <div className={st.obvivka}>
          <h2 id="posle-z" className={st.h2}>
            После, когато решиш
          </h2>
          <ul className={st.posle}>
            {POSLE.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </div>
      </section>

      <Krai otnachalo={otnachalo} opiti={opiti} predava={predava} />
    </>
  );
}

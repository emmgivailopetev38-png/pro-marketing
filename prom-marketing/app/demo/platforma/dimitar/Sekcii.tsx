import type { RefObject } from "react";
import { evro, type Faza } from "./danni";
import { otchet } from "./danniReklami";
import st from "./dimitar.module.css";

/* Разделите под демото: накратко, промяната, как се учи, после, въпроси, край.
   Без срокове за работата ни и без пари. Доказателства няма (нямаме подходящ разрешен случай). */

const GEORGI_TEL = "+359884062065";
const GEORGI_VIDIM = "+359 88 406 2065";
const VIBER = "viber://chat?number=%2B359884062065";
const PREPRATI_TEKST =
  "Виж как два AI агента пълнят платформата с хотели и пътници, на всеки език. https://promarketing.pw/demo/platforma/dimitar";

const NAKRATKO = [
  { koi: "Ти", kakvo: "натискаш „Одобри“ на седмицата и в понеделник в 8:00 четеш отчета. Въпросите за пари и срещите идват при теб." },
  { koi: "Хотелите", kakvo: "виждат постове и видеа за платформата на своя език, с бутон „Регистрирай обекта си“." },
  { koi: "Пътниците", kakvo: "виждат места по градове, на своя език, с бутон „Резервирай“." },
  { koi: "Рекламите", kakvo: "агентът ги преглежда на всеки 3 дни. Слабите спира, а бюджетът мести в рамките, които си му дал." },
];

const PROMYANA = [
  { dnes: "Всеки пост и всяко видео ги прави човек.", s: "Агентът за съдържанието прави седмицата, ти я одобряваш." },
  { dnes: "За всяка нова държава трябва човек, който знае езика.", s: "Нов език е едно натискане: БГ, RO, EL, IT, ES, DE." },
  { dnes: "Рекламите някой трябва да ги гледа всеки ден.", s: "Агентът за рекламите ги преглежда на всеки 3 дни и сменя слабите." },
  { dnes: "Бюджетът стои там, където е пуснат.", s: "Бюджетът отива към рекламата, която носи най-много регистрирани обекти." },
  { dnes: "Коментарите чакат някой да има време.", s: "Простото агентът го отговаря веднага, на езика на човека. Парите и срещите са при теб." },
  { dnes: "Какво е донесла седмицата, се събира на ръка.", s: "В понеделник в 8:00 отчетът е на телефона ти." },
];

const UCHI = [
  { z: "Твоята презентация и материалите", t: "След като подпишем NDA, агентите учат от презентацията и материалите, които ни дадеш: как говориш с хотелите и какво им казваш." },
  { z: "Обектите в платформата", t: "Когато платформата е готова, агентите взимат обектите от нея, със снимките и градовете им." },
  { z: "Резултатите от рекламите", t: "На всеки 3 дни агентът гледа кои реклами носят регистрирани обекти и мести бюджета към тях." },
  { z: "Твоето „Одобри“", t: "Нищо не излиза без твоето „Одобри“, докато не решиш друго. Всяка поправка агентът я запомня." },
  { z: "Седмичният отчет", t: "В понеделник в 8:00 виждаш какво е станало и какво агентът ще смени." },
];

const POSLE = ["Още езици и държави, когато решиш.", "По-дълги видеа за YouTube.", "Писма до хотелите, когато потрябва."];

const VAPROSI = [
  {
    v: "Ще звучи ли като местен човек на румънски?",
    o: "Агентът пише направо на съответния език и пази тона, който одобриш. Първите седмици на нов език можеш да ги покажеш на човек, който го говори, преди да натиснеш „Одобри“.",
  },
  {
    v: "Какво става, ако агентът сгреши?",
    o: "Нищо не излиза без твоето „Одобри“, докато не решиш друго. Поправиш ли го с едно изречение, той го запомня. Рискови обещания като „най-ниските цени“ спира сам, както видя в рекламите.",
  },
  {
    v: "Кой одобрява?",
    o: "Ти или човек, когото посочиш. Ти решаваш кое минава само, например отговорите на прости въпроси, и кое винаги чака теб.",
  },
  {
    v: "Какво от идеята ни виждате вие?",
    o: "Работим след NDA. Това демо е направено без нищо от твоята платформа: обектите, текстовете и числата са примерни.",
  },
  {
    v: "Може ли и хотелиерите да видят рекламите като туристи?",
    o: "Да. Затова има комбинирани реклами: собственикът на хотел също пътува, и една реклама може да говори и на двете му роли.",
  },
  {
    v: "Ще работи ли, преди платформата да е готова?",
    o: "Да. Подготвяме седмиците и рекламите предварително и те тръгват, когато ти кажеш.",
  },
  {
    v: "Трябва ли да разбирам от AI?",
    o: "Не. Натискаш „Одобри“ или пишеш едно изречение, както в демото. Настройката е наша работа.",
  },
];

export function Sekcii({
  kraiRef,
  otnachalo,
  pusni,
  faza,
}: {
  kraiRef: RefObject<HTMLElement | null>;
  otnachalo: () => void;
  pusni: () => void;
  faza: Faza;
}) {
  const o = otchet(faza);
  const preprati = `viber://forward?text=${encodeURIComponent(PREPRATI_TEKST)}`;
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
            Какво се променя
          </h2>
          <div className={st.den} role="table" aria-label="Днес и с агентите">
            <div className={st.denRed} role="row">
              <span role="columnheader" className={st.denGlava}>
                Днес
              </span>
              <span role="columnheader" className={st.denGlava}>
                С агентите
              </span>
            </div>
            {PROMYANA.map((d) => (
              <div key={d.dnes} className={st.denRed} role="row">
                <span role="cell" className={st.denDnes}>
                  {d.dnes}
                </span>
                <span role="cell" className={st.denS}>
                  {d.s}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className={st.sekcia} aria-labelledby="uchi-z">
        <div className={st.obvivka}>
          <h2 id="uchi-z" className={st.h2}>
            Как се учат агентите
          </h2>
          <dl className={st.uchi}>
            {UCHI.map((u) => (
              <div key={u.z}>
                <dt>{u.z}</dt>
                <dd>{u.t}</dd>
              </div>
            ))}
          </dl>
          <h3 className={st.h3}>После, когато потрябва</h3>
          <ul className={st.posle}>
            {POSLE.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </div>
      </section>

      <section className={`${st.sekcia} ${st.sekciaTon}`} aria-labelledby="vaprosi-z">
        <div className={st.obvivka}>
          <h2 id="vaprosi-z" className={st.h2}>
            Въпроси
          </h2>
          <div className={st.vaprosi}>
            {VAPROSI.map((q) => (
              <details key={q.v} className={st.vapros}>
                <summary>{q.v}</summary>
                <p>{q.o}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className={st.krai} aria-labelledby="krai-z">
        <div className={st.obvivka}>
          <div className={st.kraiKarta}>
            <div className={st.kraiMrezha}>
              <div>
                <p className={st.kraiGotovo}>Готово за седмицата ✓</p>
                <h2 id="krai-z" className={st.h2}>
                  Агентите правят седмицата, а в понеделник виждаш какво е донесла
                </h2>
                <p className={st.sledvashta}>
                  <b>Следващата стъпка:</b> петък, 18.12, в 14:00, разглеждаме го заедно с Георги и Ивайло Петев.
                </p>
              </div>
              <div className={st.miniOtchet} aria-hidden="true">
                <p className={st.miniOtchetZ}>Маркетинг агенти · пн 08:00</p>
                <p>
                  {faza === "b2b" ? "🏨" : "🧳"} {o.glavno}: {o.broi}
                </p>
                <p>📍 {o.gradove.slice(0, 3).map((g) => `${g.grad} ${g.n}`).join(" · ")}</p>
                <p>
                  📣 Най-добра реклама: {evro(o.nai.evro ?? 0)} за {faza === "b2b" ? "обект" : "резервация"}
                </p>
                <p className={st.miniOtchetOk}>Готово за седмицата ✓</p>
              </div>
            </div>
            <div className={st.kraiButoni}>
              <a className={st.btnGlaven} href={`tel:${GEORGI_TEL}`}>
                📞 Обади се на Георги
              </a>
              <a className={st.btnVtori} href={VIBER}>
                💬 Пиши на Георги във Viber
              </a>
              <a className={st.btnVtori} href={preprati}>
                Препрати на съдружника
              </a>
              <button type="button" className={st.btnTih} onClick={pusni}>
                ▶ Пусни седмицата пак
              </button>
              <button type="button" className={st.btnTih} onClick={otnachalo}>
                ⟲ Пусни отначало
              </button>
            </div>
            <p className={st.kontakt}>
              Георги Мандаджиев · <a href={`tel:${GEORGI_TEL}`}>{GEORGI_VIDIM}</a>
            </p>
            <p className={st.dreben}>Ако Viber не се отвори, звънни на номера.</p>
          </div>
          <p className={st.primerno}>Обектите, текстовете и числата са примерни. В системата влизат твоите, след като подпишем NDA.</p>
        </div>
      </section>

      <footer className={st.podpis}>ProMarketing · AI автоматизации за фирми · 🌐 petevai.com · promarketing.pw</footer>
    </>
  );
}

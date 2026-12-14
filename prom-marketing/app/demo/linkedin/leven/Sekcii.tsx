import type { RefObject } from "react";
import st from "./leven.module.css";

/* Разделите под демото: накратко, денят ти, как се учи, после, въпроси, край. */

const TEL = "+359884062065";
const PREPRATI_TEKST =
  "Виж как ще изглеждат публикациите ни в LinkedIn: https://promarketing.pw/demo/linkedin/leven";

const NAKRATKO = [
  { koi: "Ти", kakvo: "казваш 2 изречения след обекта и одобряваш с едно натискане от телефона." },
  { koi: "Профилът ти", kakvo: "получава публикации за кухни и за офиси, с твоя поглед за подредбата, колкото пъти седмично решиш." },
  { koi: "Хората, които те четат,", kakvo: "получават отговор на коментара си, след като го одобриш. Запитванията идват при теб." },
  { koi: "В неделя", kakvo: "виждаш седмицата в числа: показвания, реакции, коментари, нови последователи." },
];

const DEN = [
  {
    dnes: "Работата ти я виждат хората на обекта.",
    s: "Виждат я и хората в LinkedIn, по няколко пъти седмично.",
  },
  {
    dnes: "За една публикация трябва да седнеш и да пишеш.",
    s: "Казваш 2 изречения, докато си в колата след обекта.",
  },
  {
    dnes: "На всеки коментар трябва да отговориш сам.",
    s: "Под всяка публикация отговорът е готов, ти само го одобряваш.",
  },
  {
    dnes: "Не се вижда коя тема интересува хората.",
    s: "В неделя виждаш коя публикация е стигнала най-далеч.",
  },
];

const UCHI = [
  { z: "Учи се от теб", t: "От бележките ти, от поправките ти и от публикациите, които одобриш. Всяка поправка я помни." },
  { z: "Кухни и офиси поотделно", t: "Две теми със свои публикации. Ти казваш коя тема колко често." },
  { z: "Връзката с LinkedIn", t: "През официалния вход на LinkedIn, с твоето разрешение. Паролата ти остава при теб." },
  { z: "Как следим, че работи", t: "Отчетът всяка неделя. Тема, която не стига до хората, я сменяме с друга." },
];

const POSLE = [
  "Същите публикации и във Facebook и Instagram, ако поискаш.",
  "По-дълга статия в LinkedIn веднъж месечно, за кухните или за офисите.",
  "Напомняне към доволни клиенти да напишат коментар.",
];

const VAPROSI = [
  {
    v: "Ще звучи ли като мен?",
    o: "Учи се от бележките ти и от всяка твоя поправка. Първите седмици поправяш повече, после все по-рядко. Нищо не излиза, преди да го одобриш.",
  },
  {
    v: "Колко време ми отнема?",
    o: "Една бележка от 2 изречения след обекта, написана или казана на глас, и по едно натискане за всяка публикация.",
  },
  { v: "Трябват ли снимки?", o: "Не. Публикациите са текст, както каза. Ако някога поискаш снимка от обекта, слагаш я ти." },
  {
    v: "Пречи ли на фирмата, която ми прави таргетирането?",
    o: "Не. Тя продължава своята работа, а публикациите са отделно, в твоя профил. Как да вървят заедно, го решаваме с теб.",
  },
  {
    v: "Сам ли отговаря на коментарите?",
    o: "Готви отговора от твое име и той излиза, когато го одобриш. Ако някой пита за услуга, запитването идва при теб с линк към профила на човека.",
  },
  {
    v: "Ще пише ли имената на обектите и клиентите ми?",
    o: "Само ако клиентът е съгласен. Иначе пише „офис на 3 етажа“ или „кухня със столова за 2 000 души“.",
  },
  {
    v: "Виждам ли кой е гледал публикацията?",
    o: "В отчета виждаш показванията, реакциите, коментарите и новите последователи. Списък с всеки човек, видял публикацията, LinkedIn не дава.",
  },
  { v: "Личният профил или страницата на фирмата?", o: "След твоето „Одобри“ публикацията излиза сама и в личния профил. Коментарите и числата LinkedIn дава сигурно за страницата на фирмата. За личния профил зависи от достъпа, който LinkedIn ни разреши, и може отговорът да остане с едно твое натискане. На разговора ти показваме кое как е." },
];

export function Sekcii({
  kraiRef,
  otnachalo,
  pusni,
}: {
  kraiRef: RefObject<HTMLElement | null>;
  otnachalo: () => void;
  pusni: () => void;
}) {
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

      <section className={`${st.sekcia} ${st.sekciaTon}`} aria-labelledby="den-z">
        <div className={st.obvivka}>
          <h2 id="den-z" className={st.h2}>
            Какво се променя в седмицата ти
          </h2>
          <div className={st.den} role="table" aria-label="Днес и с LinkedIn машината">
            <div className={st.denRed} role="row">
              <span role="columnheader" className={st.denGlava}>
                Днес
              </span>
              <span role="columnheader" className={st.denGlava}>
                С LinkedIn машината
              </span>
            </div>
            {DEN.map((d) => (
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
            Как се учи и с какво се връзва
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
            <p className={st.kraiGotovo}>Готово за седмицата ✓</p>
            <h2 id="krai-z" className={st.h2}>
              Бележката става публикация, а в неделя виждаш числата
            </h2>
            <p className={st.sledvashta}>
              <b>Следващата стъпка:</b> във вторник, 15.12, в 17:00 разглеждаме демото заедно с Георги Мандаджиев.
            </p>
            <div className={st.kraiButoni}>
              <a className={st.btnGlaven} href={`tel:${TEL}`}>
                📞 Обади се на Георги
              </a>
              <a className={st.btnVtori} href="viber://chat?number=%2B359884062065">
                💬 Пиши на Георги във Viber
              </a>
              <a className={st.btnVtori} href={preprati}>
                Препрати на някого
              </a>
              <button type="button" className={st.btnTih} onClick={pusni}>
                ✍ Напиши още една публикация
              </button>
              <button type="button" className={st.btnTih} onClick={otnachalo}>
                ⟲ Пусни отначало
              </button>
            </div>
            <p className={st.kontakt}>Георги Мандаджиев · +359 88 406 2065</p>
            <p className={st.dreben}>Ако Viber не се отвори, звънни на номера.</p>
          </div>
          <p className={st.primerno}>
            Бележките, публикациите, коментарите и числата на тази страница са примерни. В системата влизат твоите.
          </p>
        </div>
      </section>

      <footer className={st.podpis}>ProMarketing · AI автоматизации за фирми · 🌐 petevai.com · promarketing.pw</footer>
    </>
  );
}

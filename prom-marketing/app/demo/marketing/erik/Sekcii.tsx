import type { RefObject } from "react";
import { postove, snimka } from "./danni";
import { Kadar } from "./Snimki";
import st from "./erik.module.css";

/* Разделите под демото: накратко, промяната, как се учи, после, въпроси, край. */

const TEO_TEL = "+359878555890";
const TEO_VIDIM = "0878 555 890";
const VIBER = "viber://chat?number=%2B359878555890";
const PREPRATI_TEKST =
  "Виж как ще изглежда маркетинг асистентът за двата бизнеса: https://promarketing.pw/demo/marketing/erik";

const NAKRATKO = [
  { koi: "Ти", kakvo: "пускаш папката със снимки или казваш едно изречение и натискаш „Одобри“. В понеделник в 8:00 виждаш седмицата." },
  { koi: "Колежката ти и екипът", kakvo: "виждат същата седмица и съобщенията, предадени на вас. Кой какво одобрява, решавате вие." },
  { koi: "Клиентите ти", kakvo: "получават отговор на съобщението по всяко време, а запитването стига до теб с квадратурата и телефона." },
  { koi: "Двата бизнеса", kakvo: "са в една платформа, всеки със свой профил и свои правила." },
];

const PROMYANA = [
  { dnes: "Всеки процес го настройваш сам, понякога с дни.", s: "Настройката е наша работа. Ти казваш веднъж как го искаш." },
  { dnes: "Трябва да му разрешаваш почти всяко нещо.", s: "Ти избираш кое минава само. Рекламите винаги чакат теб." },
  { dnes: "Повтаряш му едни и същи неща.", s: "Каквото кажеш веднъж, стои в „Помни“. Поправката също." },
  { dnes: "Картинките за ремонтите не са като от дизайнер.", s: "Твоите снимки от обекта, в твоя основен дизайн." },
  { dnes: "Отделен проект и отделни чатове за всяка задача.", s: "Постове, съобщения, реклама и оферти на едно място, за двата бизнеса." },
  { dnes: "Платена реклама не си пускал.", s: "Черновата е готова, тръгва с твоето „Одобри“, а в понеделник виждаш какво е донесла." },
];

const UCHI = [
  { z: "Facebook и Instagram", t: "През официалната връзка на Meta за страници и реклами. Ти даваш достъп, паролата остава при теб." },
  { z: "Папката със снимки", t: "Връзваме я с папката ти със снимки от обектите. За агенцията добавяме папка с готовите дизайни." },
  { z: "Таблицата с услуги и цени", t: "Оттам прави офертите за ремонтите. Смениш ли цена, следващата оферта е с новата." },
  { z: "Дизайнът и тонът", t: "Твоите шаблони. При агенцията ползва само готовите ви дизайни и истинските снимки." },
  { z: "Как следим, че работи", t: "Отчетът в понеделник. Каквото не носи запитвания, го сменяме заедно." },
  { z: "Google и сайтът", t: "Реклама в Google и запитванията от новия сайт влизат в същия отчет, щом ни дадеш достъп." },
];

const POSLE = [
  "Видеата: давате суровия материал, асистентът го реже, слага надписи и описание по вашия стил. Всяко носи надпис „🤖 AI монтаж“.",
  "Реклама в Google, до тази във Facebook и Instagram.",
  "Складът за картичките по щендерите, когато решиш да започнем и него.",
];

const VAPROSI = [
  {
    v: "Ще ми блокират ли страницата във Facebook?",
    o: "Какво ще реши Meta, никой не може да обещае. Затова правим така: връзката е официалната на Meta, постовете и рекламите минават през твоето „Одобри“, истинските снимки си остават истински, а ако някъде има AI картинка, тя носи етикет. Твърдения като „най-евтин“ асистентът спира още в черновата.",
  },
  {
    v: "Това ChatGPT ли е?",
    o: "Отвътре е подобен AI модел. Ние го връзваме със страниците, папката и таблицата ти и го поддържаме. Промпти не пишеш.",
  },
  {
    v: "Какво става, като сгреши?",
    o: "Каквото си оставил да чака теб, не излиза без твоето „Одобри“. Натиснеш ли „Поправи“, той запомня поправката. Каквото не разбере, го предава на теб, както съобщението за плочките в демото.",
  },
  {
    v: "Трябва ли да го обучавам с дни?",
    o: "Настройката е при нас. От теб искаме основния дизайн, папката със снимки, таблицата с цените и достъп до страниците. После го учиш с поправките си, в движение.",
  },
  {
    v: "Ще рисува ли картинки за агенцията?",
    o: "При агенцията подрежда и насрочва само готовите ви дизайни и снимките от студиото. При ремонтите слага твоите снимки от обекта в твоя дизайн.",
  },
  {
    v: "Отговаря ли сам на клиентите?",
    o: "На простите въпроси да, ако си го разрешил. В първото изречение казва, че е AI асистент. Цени в чата не обещава, събира квадратурата и телефона и ти дава запитването.",
  },
  {
    v: "Може ли колежката ми да го ползва?",
    o: "Да. Вижда седмицата, съобщенията и отчета и може да одобрява. Кой какво вижда и одобрява, решавате вие.",
  },
  {
    v: "Колко време ми отнема седмично?",
    o: "Пускаш папката или казваш едно изречение, натискаш „Одобри“ на постовете, които си оставил да чакат теб, и в понеделник четеш отчета.",
  },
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
  const sloti = postove("remonti");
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
          <div className={st.den} role="table" aria-label="Днес с ChatGPT и с асистента">
            <div className={st.denRed} role="row">
              <span role="columnheader" className={st.denGlava}>
                Днес с ChatGPT
              </span>
              <span role="columnheader" className={st.denGlava}>
                С асистента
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
              Една папка снимки става подредена седмица, а в понеделник виждаш какво е донесла
            </h2>
            <ul className={st.kraiSloti} aria-hidden="true">
              {sloti.map((p) => (
                <li key={p.id} className={p.tip === "storie" ? st.miniStorie : undefined}>
                  <Kadar scena={snimka(p.snimka).scena} biznes="remonti" format={p.tip === "storie" ? "storie" : "kvadrat"} />
                </li>
              ))}
            </ul>
            <p className={st.sledvashta}>
              <b>Следващата стъпка:</b> петък, 18.12, в 12:00, с Теодор Стоев и колежката ти.
            </p>
            <div className={st.kraiButoni}>
              <a className={st.btnGlaven} href={`tel:${TEO_TEL}`}>
                📞 Обади се на Теодор
              </a>
              <a className={st.btnVtori} href={VIBER}>
                💬 Пиши на Теодор във Viber
              </a>
              <a className={st.btnVtori} href={preprati}>
                Препрати на колежката
              </a>
              <button type="button" className={st.btnTih} onClick={pusni}>
                ▶ Пусни снимките пак
              </button>
              <button type="button" className={st.btnTih} onClick={otnachalo}>
                ⟲ Пусни отначало
              </button>
            </div>
            <p className={st.kontakt}>
              Теодор Стоев, <a href={`tel:${TEO_TEL}`}>{TEO_VIDIM}</a>
            </p>
            <p className={st.dreben}>Ако Viber не се отвори, звънни на номера.</p>
          </div>
          <p className={st.primerno}>
            Снимките, постовете, съобщенията, имената, цените и числата на тази страница са примерни. В системата влизат твоите.
          </p>
        </div>
      </section>

      <footer className={st.podpis}>ProMarketing · AI автоматизации за фирми · 🌐 petevai.com · promarketing.pw</footer>
    </>
  );
}

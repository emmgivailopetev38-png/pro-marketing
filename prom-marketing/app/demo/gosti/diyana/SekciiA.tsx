import st from "./gosti.module.css";

/* Само казаното на срещата от 14.12, с нейните думи. Таймкодовете са в отчета към Ивайло. */
const CHUHME = [
  { z: "Гостите пишат, че не могат да включат котлона, а реакцията се бави.", t: "Веднъж немски гости чакаха 3 дни." },
  {
    z: "Искаш да разчиташ минимално на други хора.",
    t: "Фирмата, която управлява апартаментите, вече само праща на гостите адреса и опътването. Ядосва те, че плащаш за няколко съобщения.",
  },
  { z: "Вкъщи и тримата сте заети по цял ден.", t: "Ако си на работа, няма да отговориш." },
  { z: "Гостите идват от различни държави и всяка година е различно.", t: "Немци, украинци, румънци." },
  { z: "Базовите въпроси да ги поема асистентът.", t: "Ако гостът има нужда от теб, да те търси при първа възможност." },
];

export function Chuhme() {
  return (
    <section className={st.sekcia} aria-labelledby="chuhme-z">
      <div className={st.obvivka}>
        <h2 id="chuhme-z" className={st.h2}>
          Това чухме от теб
        </h2>
        <p className={st.sekciaPod}>Само каквото каза на срещата. Ако нещо липсва, кажи го на Георги Мандаджиев в четвъртък.</p>
        <ul className={st.chuhme}>
          {CHUHME.map((c) => (
            <li key={c.z}>
              <b>{c.z}</b>
              {c.t}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

const NAKRATKO = [
  { koi: "Гостите", t: "Отговор след секунди, денем и нощем, на своя език." },
  { koi: "Ти", t: "Едно известие само за каквото иска теб и отчет в 8:00." },
  { koi: "Семейството", t: "Никой не стои на телефона заради гостите." },
  { koi: "Правилата", t: "Сменяш ги сама и асистентът отговаря по тях." },
];

export function Nakratko() {
  return (
    <section className={`${st.sekcia} ${st.sekciaTyasna}`} aria-labelledby="nakratko-z">
      <div className={st.obvivka}>
        <h2 id="nakratko-z" className={st.h2}>
          Накратко: какво получаваш
        </h2>
        <dl className={st.nakratko}>
          {NAKRATKO.map((r) => (
            <div key={r.koi}>
              <dt>{r.koi}</dt>
              <dd>{r.t}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

const PROMYANA = [
  { kakvo: "Гост пише, че котлонът не работи", dnes: "Чака фирмата, понякога с дни", sNas: "Получава стъпките за точния котлон след секунди" },
  { kakvo: "Нова резервация", dnes: "Фирмата праща адреса и опътването", sNas: "Приветствието тръгва само, на езика на госта" },
  { kakvo: "Гост пише на немски или украински", dnes: "Някой трябва да преведе и да отговори", sNas: "Отговорът е на неговия език, ти четеш на български" },
  { kakvo: "Нещо се е развалило", dnes: "Чакаш фирмата да отиде", sNas: "Едно известие с описанието. Ти решаваш кой отива" },
  { kakvo: "Телефонът", dnes: "Някой от вас трябва да го следи", sNas: "Звъни само за важното" },
];

export function Promyana() {
  return (
    <section className={`${st.sekcia} ${st.sekciaPyasak}`} aria-labelledby="promyana-z">
      <div className={st.obvivka}>
        <h2 id="promyana-z" className={st.h2}>
          Какво се променя в деня ти
        </h2>
        <ul className={st.promyana}>
          {PROMYANA.map((r) => (
            <li key={r.kakvo}>
              <b className={st.promyanaZ}>{r.kakvo}</b>
              <div className={st.promyanaDve}>
                <p>
                  <small>Днес</small>
                  {r.dnes}
                </p>
                <p>
                  <small>С асистента</small>
                  {r.sNas}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function Vrazva() {
  return (
    <section className={st.sekcia} aria-labelledby="vrazva-z">
      <div className={st.obvivka}>
        <h2 id="vrazva-z" className={st.h2}>
          Откъде знае и с какво се свързва
        </h2>
        <dl className={st.vrazva}>
          <div>
            <dt>Какво знае</dt>
            <dd>
              Каквото качиш веднъж: адреса и пина, как се стига, къде е ключът за паркомястото, уредите в двата апартамента и
              правилата. Каквото не знае, пита теб и го запомня.
            </dd>
          </div>
          <div>
            <dt>Airbnb и Booking</dt>
            <dd>
              Двете платформи пускат автоматични отговори от външна система само през официално свързан софтуер за управление
              на имоти. Асистентът ще работи през такъв канал. Кой е най-удобен при теб и дали става с програмата за
              резервациите, която спомена, ще ти покажем на разговора в четвъртък.
            </dd>
          </div>
          <div>
            <dt>Как следим, че работи</dt>
            <dd>Всяка седмица преглеждаме разговорите. Отговор, който може да е по-точен, го поправяме.</dd>
          </div>
        </dl>
      </div>
    </section>
  );
}

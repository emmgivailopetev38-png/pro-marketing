import st from "./fitnes.module.css";

/* Само казаното от него (бележките на Теодор Стоев от 12.12 и 14.12 и оперативката от 14.12). */
const CHUHME = [
  {
    z: "Фитнесът е на самообслужване, без персонал.",
    t: "Влиза се с чип: първо на вратата, после на турникета.",
  },
  {
    z: "Чиповете сега се правят на ръка.",
    t: "Човек идва, плаща и чака да му направят чип.",
  },
  {
    z: "Искаш ти да решаваш кого пускаш.",
    t: "Новият си пуска молба от телефона, със снимка. Ти я виждаш, одобряваш и той влиза направо с телефона.",
  },
  {
    z: "За магазина с добавките искаш да виждаш числа.",
    t: "Откъде идват хората и какво носи рекламата. Също SEO и видеа, които да стават сами.",
  },
];

const NAKRATKO = [
  { koi: "Ти", kakvo: "Молбите със снимка идват на телефона ти. Решаваш с „Одобри“ или „Откажи“. Всяка вечер ти идва отчетът, в час, който избереш (в демото 21:00)." },
  { koi: "Новите хора", kakvo: "Пускат молба с линк и селфи и плащат с карта. Веднага след твоето „Одобри“ QR кодът е в телефона им." },
  { koi: "Членовете", kakvo: "Влизат с телефона. Преди картата да изтече, им идва линк за подновяване." },
  { koi: "Вратата и турникетът", kakvo: "Пускат само активна карта и само в часовете, които си избрал." },
];

const PROMYANA = [
  { dnes: "Нов човек идва, плаща на място и чака да му направят чип.", sega: "Пуска молба от телефона, плаща с карта и влиза с QR код." },
  { dnes: "Виждаш кой е, когато вече е дошъл.", sega: "Виждаш снимката му, преди да е стъпил вътре." },
  { dnes: "За чипа трябва някой да е там.", sega: "Решаваш от телефона, където и да си." },
];

const VRAZVA = [
  {
    z: "Вратата и турникетът",
    t: "Теодор Стоев първо ще види контролера на вратата. Ако може да се свърже с интернет, връзваме системата към него. Ако не може, най-често стига смяна на четеца с такъв, който чете QR код.",
  },
  {
    z: "Плащането",
    t: "През платежен доставчик (например Stripe) или ПОС терминал, вързан към системата. Парите отиват по твоята сметка. В демото плащането е симулация.",
  },
  {
    z: "Твоите правила",
    t: "Кого пускаш, в кои часове и кога да напомня за подновяване. Сменяш ги сам от телефона, както в демото.",
  },
  {
    z: "Как следим, че работи",
    t: "Отчетът ти идва всяка вечер. Ако вратата спре да отговаря на системата, ние разбираме първи и ти казваме.",
  },
];

export function Chuhme() {
  return (
    <section className={st.sekcia} aria-labelledby="chuhme-z">
      <div className={st.obvivka}>
        <h2 id="chuhme-z" className={st.h2}>
          Това чухме от теб
        </h2>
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

export function Nakratko() {
  return (
    <section className={st.sekcia} aria-labelledby="nakratko-z">
      <div className={st.obvivka}>
        <h2 id="nakratko-z" className={st.h2}>
          Накратко: какво получаваш
        </h2>
        <dl className={st.nakratko}>
          {NAKRATKO.map((n) => (
            <div key={n.koi}>
              <dt>{n.koi}</dt>
              <dd>{n.kakvo}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

export function Promyana() {
  return (
    <section className={`${st.sekcia} ${st.sekciaSiva}`} aria-labelledby="promyana-z">
      <div className={st.obvivka}>
        <h2 id="promyana-z" className={st.h2}>
          Какво се променя в деня ти
        </h2>
        <div className={st.promyana}>
          <div className={st.promyanaGlava} aria-hidden>
            <span>Днес</span>
            <span>Със системата</span>
          </div>
          {PROMYANA.map((p) => (
            <div key={p.dnes} className={st.promyanaRed}>
              <p>
                <span className={st.skrito}>Днес: </span>
                {p.dnes}
              </p>
              <p>
                <span className={st.skrito}>Със системата: </span>
                {p.sega}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Vrazva() {
  return (
    <section className={st.sekcia} aria-labelledby="vrazva-z">
      <div className={st.obvivka}>
        <h2 id="vrazva-z" className={st.h2}>
          Как се връзва с твоя фитнес
        </h2>
        <dl className={st.vrazva}>
          {VRAZVA.map((v) => (
            <div key={v.z}>
              <dt>{v.z}</dt>
              <dd>{v.t}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

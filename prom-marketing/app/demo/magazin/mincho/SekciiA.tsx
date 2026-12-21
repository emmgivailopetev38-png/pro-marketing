import st from "./mincho.module.css";

/* Само казаното от него: бележките на Теодор Стоев от 12.12 и 14.12 (разговор очи в очи на 11.12). */
const CHUHME = [
  {
    z: "Плащаш за маркетинг, който е само във Facebook, и не виждаш кое как върви.",
    t: "От човека, който го поддържа, не получаваш обратна връзка и данни.",
  },
  {
    z: "SEO-то ти го прави човек на ръка, всеки месец.",
    t: "Статиите в общите групи също се качват на ръка.",
  },
  {
    z: "fitnesdobavki.bg е на пазара от 2 години и има около 7 000 клиента.",
    t: "Магазинът е на OpenCart, а поръчките минават през Barsy.",
  },
  {
    z: "Искаш автоматично SEO, видеа и да следиш рекламите и трафика на сайта.",
    t: "Рекламите и постовете на автопилот ги остави за по-късно.",
  },
];

const NAKRATKO = [
  { koi: "Ти", kakvo: "Едно табло: откъде дойде всяка поръчка и колко се върна от рекламата. В понеделник в 8:00 отчетът е на телефона ти." },
  { koi: "Страниците на магазина", kakvo: "Всяка седмица нови заглавия и описания и една статия за блога. Текст с рискова дума спира и чака теб." },
  { koi: "Reels и TikTok", kakvo: "Кратки видеа от снимката на продукта, с надпис „🤖 AI видео“. Качват се след твоето „Одобри“." },
];

const PROMYANA = [
  { dnes: "Плащаш реклама и не знаеш кои поръчки дойдоха от нея.", sega: "Всяка поръчка е с източника си. Виждаш колко се върна от всеки 10 €." },
  { dnes: "SEO-то се прави на ръка, всеки месец.", sega: "Всяка седмица асистентът подготвя текстовете на страниците и статия. Ти одобряваш." },
  { dnes: "Видео за продукт значи снимане и монтаж.", sega: "От снимката на продукта става 15-секундно видео за Reels и TikTok." },
  { dnes: "Чакаш някой друг да ти каже как върви.", sega: "В понеделник в 8:00 отчетът идва сам." },
];

const VRAZVA = [
  {
    z: "Магазинът на OpenCart",
    t: "OpenCart дава достъп до продуктите и поръчките. Щом дадеш достъп за четене, таблото ги вижда. Версията ще погледнем заедно.",
  },
  {
    z: "Barsy",
    t: "Ако Barsy подава поръчките навън (през API или експорт), таблото ги чете оттам. Това Теодор Стоев ще провери с теб.",
  },
  {
    z: "Facebook, Google Analytics и Search Console",
    t: "Щом имаме достъп за четене до рекламния акаунт, виждаш колко е похарчено. Analytics и Search Console дават трафика и какво търсят хората в Google.",
  },
  {
    z: "Как следим, че работи",
    t: "Отчетът идва всеки понеделник. Ако някоя връзка спре да подава данни, ние разбираме първи и ти казваме.",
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
          Какво се променя
        </h2>
        <div className={st.promyana}>
          <div className={st.promyanaGlava} aria-hidden>
            <span>Днес</span>
            <span>С таблото</span>
          </div>
          {PROMYANA.map((p) => (
            <div key={p.dnes} className={st.promyanaRed}>
              <p>
                <span className={st.skrito}>Днес: </span>
                {p.dnes}
              </p>
              <p>
                <span className={st.skrito}>С таблото: </span>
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
          Как се връзва с магазина ти
        </h2>
        <p className={st.sekciaPod}>OpenCart и Barsy остават. Таблото само чете от тях, щом дадеш достъп.</p>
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

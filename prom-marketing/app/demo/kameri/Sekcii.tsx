import { Shema } from "./Shema";
import st from "./kameri.module.css";

const DNES = [
  { dnes: "Звъниш на обекта и питаш как върви.", s: "Отваряш телефона и виждаш броя хора и оборота към този час." },
  { dnes: "Връщаш часове запис, за да намериш един момент.", s: "Натискаш събитието и кадърът се отваря на точната минута." },
  { dnes: "Разликата в касата излиза вечерта и никой не помни откъде е.", s: "До разликата стои записът, от който да започнеш." },
  { dnes: "Слагаш втори човек по усещане.", s: "Знаеш в кои 2 часа спират най-много хора." },
];

const PRAVI = [
  "Брои хора по линия и следи дали има човек в зоната на касата.",
  "Сверява касовия софтуер с кадъра и с парите, които човек е преброил.",
  "Маркира за проверка. Какво е станало, решаваш ти.",
  "Казва ти за дълга опашка, празен рафт и обект без връзка.",
];

const NE_PRAVI = [
  "Кой е човекът на кадъра, системата не разпознава.",
  "Банкноти през камерата не смята.",
  "Звук не записва.",
  "Връзката с касовия софтуер зависи от модела, затова първо я проверяваме при теб.",
  "Преди пускане трябват табели, вътрешни правила и писмено уведомени служители.",
];

export function Sekcii() {
  return (
    <>
      <section className={`${st.sekcia} ${st.sekciaTon}`} aria-labelledby="shema-z">
        <div className={st.obvivka}>
          <h2 id="shema-z" className={st.h2}>
            Как е свързано
          </h2>
          <Shema />
        </div>
      </section>

      <section className={st.sekcia} aria-labelledby="dnes-z">
        <div className={st.obvivka}>
          <h2 id="dnes-z" className={st.h2}>
            Един работен ден, преди и след
          </h2>
          <div className={st.den}>
            <div className={st.denRed} aria-hidden="true">
              <b>Днес</b>
              <b>Със системата</b>
            </div>
            {DNES.map((r) => (
              <div key={r.dnes} className={st.denRed}>
                <p className={st.denDnes}>{r.dnes}</p>
                <p className={st.denS}>{r.s}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className={`${st.sekcia} ${st.sekciaTon}`} aria-labelledby="pravi-z">
        <div className={st.obvivka}>
          <h2 id="pravi-z" className={st.h2}>
            Какво прави и какво не прави
          </h2>
          <div className={st.praviMrezha}>
            <div>
              <h3 className={st.h3}>Прави</h3>
              <ul className={st.pravi}>
                {PRAVI.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className={st.h3}>Добре е да знаеш</h3>
              <ul className={st.nePravi}>
                {NE_PRAVI.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

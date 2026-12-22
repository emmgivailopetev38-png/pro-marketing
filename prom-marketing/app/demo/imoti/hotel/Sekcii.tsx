import st from "./hotel.module.css";
import { KONTAKT, POEMA, PROMYANA, UCHI, VAPROSI, type Pravila, type PraviloId } from "./danni";
import { Sekcia } from "./obshti";
import { Pravilata } from "./Otchet";

export function Poema() {
  return (
    <Sekcia id="poema" nad="Какво поема асистентът" zaglavie="Поема въпросите, които всеки ден стигат до рецепцията">
      <ul className={st.poema}>
        {POEMA.map((x) => (
          <li key={x.zaglavie}>
            <span className={st.poemaIkona} aria-hidden="true">
              {x.ikona}
            </span>
            <span>
              <b>{x.zaglavie}</b>
              <span className={st.poemaTekst}>{x.tekst}</span>
            </span>
          </li>
        ))}
      </ul>
    </Sekcia>
  );
}

export function Promyana() {
  return (
    <Sekcia id="promyana" nad="Денят на хотела" zaglavie="Какво се променя" svetla>
      <div className={st.promyana}>
        <div className={st.promyanaGlava} aria-hidden="true">
          <span />
          <span>Днес</span>
          <span>С AI рецепция</span>
        </div>
        {PROMYANA.map((x) => (
          <div key={x.koga} className={st.promyanaRed}>
            <p className={st.promyanaKoga}>{x.koga}</p>
            <p className={st.promyanaDnes}>
              <span className={st.etiket}>Днес</span>
              {x.dnes}
            </p>
            <p className={st.promyanaAi}>
              <span className={st.etiket}>С AI рецепция</span>
              {x.sAi}
            </p>
          </div>
        ))}
      </div>
    </Sekcia>
  );
}

export function Uchi({ p, smeni }: { p: Pravila; smeni: (id: PraviloId) => void }) {
  return (
    <Sekcia id="uchi" nad="Как се учи" zaglavie="Знае хотела от твоите документи и слуша твоите правила">
      <div className={st.uchiMrezha}>
        <ol className={st.uchi}>
          {UCHI.map((x, i) => (
            <li key={x.zaglavie}>
              <span className={st.uchiNomer} aria-hidden="true">
                {i + 1}
              </span>
              <span>
                <b>{x.zaglavie}</b>
                <span className={st.poemaTekst}>{x.tekst}</span>
              </span>
            </li>
          ))}
        </ol>
        <Pravilata p={p} smeni={smeni} />
      </div>
    </Sekcia>
  );
}

export function Vaprosi() {
  return (
    <Sekcia id="vaprosi" nad="Въпроси" zaglavie="Каквото обикновено питат управителите">
      <div className={st.vaprosi}>
        {VAPROSI.map((x) => (
          <details key={x.v} className={st.vapros}>
            <summary>{x.v}</summary>
            <p>{x.o}</p>
          </details>
        ))}
      </div>
    </Sekcia>
  );
}

export function Krai({ probvai }: { probvai: () => void }) {
  return (
    <section className={st.krai} aria-labelledby="krai-z">
      <div className={st.obvivka}>
        <h2 id="krai-z" className={st.h2Svetal}>
          Същият асистент може да вдига телефона на твоя хотел
        </h2>
        <p className={st.kraiTekst}>Следващата стъпка: разговор с Ивайло как да го вържем с твоя телефон.</p>
        <div className={st.kraiButoni}>
          <button type="button" className={`${st.btn} ${st.btnMesing} ${st.btnGolyam}`} onClick={probvai}>
            ▶ Виж примера пак
          </button>
          <a className={`${st.btn} ${st.btnSvetal}`} href={KONTAKT.tel}>
            <span>
              📞 Обади се на Ивайло <span className="hidden sm:inline">· </span>
              <span className="whitespace-nowrap">{KONTAKT.telefon}</span>
            </span>
          </a>
          <a className={`${st.btn} ${st.btnSvetal}`} href={KONTAKT.viber}>
            💬 Пиши на Ивайло във Viber
          </a>
        </div>
        <p className={st.kraiPodpis}>{KONTAKT.ime}, ProMarketing</p>
      </div>
    </section>
  );
}

export function Podpis() {
  return (
    <footer className={st.podpis}>
      <div className={st.obvivka}>
        <p>ProMarketing · AI автоматизации за фирми · 🌐 petevai.com · promarketing.pw</p>
        <p className={st.podpisMalak}>Демо. Хотелът, разговорът и числата са примерни.</p>
      </div>
    </footer>
  );
}

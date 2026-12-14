import st from "./gosti.module.css";
import { NACHALO, otchet } from "./danni";

const TEL = "+359884062065";
const TEL_VIDIM = "088 406 2065";
const VIBER = "viber://chat?number=%2B359884062065";
const PREPRATI_TEKST =
  "Виж как AI асистент може да отговаря на гостите на апартаментите за секунди, на техния език: https://promarketing.pw/demo/gosti/diyana";

const POSLE = [
  {
    z: "Повече гости през зимата",
    t: "Каза, че ти трябва и реклама. Георги Мандаджиев проверява дали реклама има смисъл при твоите гости и ще ти каже в четвъртък.",
  },
  { z: "Молба за отзив", t: "След напускане асистентът благодари на госта и моли доволните за отзив." },
  { z: "Още уреди и правила", t: "Добавяш ги, когато потрябват. Асистентът ги ползва от следващия въпрос." },
];

const VAPROSI = [
  {
    v: "Ще работи ли с Airbnb и Booking?",
    o: "Свързва се през официално свързан софтуер за управление на имоти. Така двете платформи позволяват автоматичните отговори. Кой канал е най-удобен при теб, ще видим заедно в четвъртък.",
  },
  {
    v: "Трябва ли първо да прекратя с фирмата, която ги управлява?",
    o: "Това решаваш ти. На разговора ще видим как стоят профилите ти сега и кой е най-лесният път.",
  },
  {
    v: "Какво става, когато не знае отговора?",
    o: "Казва на госта, че ще попита домакинята, и пише на теб. Отговориш ли веднъж, следващия път отговаря сам.",
  },
  {
    v: "Ще разбере ли гостът, че пише с AI?",
    o: "Да. В първото съобщение асистентът казва, че е AI асистентът на апартаментите. Така е честно към гостите.",
  },
  {
    v: "А ако нещо се развали посред нощ?",
    o: "Спешното идва при теб веднага, а кое е спешно, решаваш ти. Останалото чака отчета в 8:00. Ремонтите и почистването са си ваши, както досега.",
  },
  {
    v: "На какви езици отговаря?",
    o: "На езика, на който пише гостът. Ти виждаш всяко съобщение и с превод на български.",
  },
  {
    v: "Мога ли да отговоря на някой гост сама?",
    o: "Да. Пишеш в разговора и асистентът спира да отговаря на този гост, докато не му кажеш.",
  },
  {
    v: "Трябва ли да стоя на компютър?",
    o: "Не. Известията и отчетът идват на телефона ти.",
  },
];

export function Posle() {
  return (
    <section className={`${st.sekcia} ${st.sekciaPyasak}`} aria-labelledby="posle-z">
      <div className={st.obvivka}>
        <h2 id="posle-z" className={st.h2}>
          После, когато потрябва
        </h2>
        <p className={st.sekciaPod}>Първо асистентът за гостите. Това се добавя към него.</p>
        <dl className={st.vrazva}>
          {POSLE.map((p) => (
            <div key={p.z}>
              <dt>{p.z}</dt>
              <dd>{p.t}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

export function Vaprosi() {
  return (
    <section className={st.sekcia} aria-labelledby="vaprosi-z">
      <div className={st.obvivka}>
        <h2 id="vaprosi-z" className={st.h2}>
          Въпроси
        </h2>
        <div className={st.vaprosi}>
          {VAPROSI.map((q) => (
            <details key={q.v}>
              <summary>{q.v}</summary>
              <p>{q.o}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Krai({ otnachalo }: { otnachalo: () => void }) {
  const o = otchet(NACHALO);
  const preprati = `viber://forward?text=${encodeURIComponent(PREPRATI_TEKST)}`;
  return (
    <section className={`${st.sekcia} ${st.krai}`} aria-labelledby="krai-z">
      <div className={st.obvivka}>
        <div className={st.kraiRezultat} aria-hidden>
          <span className={st.kraiIkona}>☀️</span>
          <div>
            <b>08:00 · Готово за нощта ✓</b>
            <small>
              {o.vaprosi} въпроса от гости, {o.sami} без теб, {o.rezervacii} приветствие пратено (примерна нощ)
            </small>
          </div>
        </div>
        <h2 id="krai-z" className={st.h2}>
          Следващата стъпка
        </h2>
        <p className={st.kraiTekst}>
          В четвъртък, 17.12, в 19:00 разглеждаме демото заедно с Георги Мандаджиев. Ако решавате заедно, вземи и някого от
          семейството.
        </p>
        <div className={st.kraiButoni}>
          <a className={`${st.btn} ${st.btnGlaven}`} href={`tel:${TEL}`}>
            📞 Обади се на Георги
          </a>
          <a className={`${st.btn} ${st.btnVtori}`} href={VIBER}>
            💬 Пиши на Георги във Viber
          </a>
          <a className={`${st.btn} ${st.btnTih}`} href={preprati}>
            📤 Препрати на семейството
          </a>
          <button type="button" className={`${st.btn} ${st.btnTih}`} onClick={otnachalo}>
            ⟲ Пусни демото отначало
          </button>
        </div>
        <p className={st.dreben}>
          Георги Мандаджиев, <a href={`tel:${TEL}`}>{TEL_VIDIM}</a>
        </p>
      </div>
    </section>
  );
}

export function Podpis() {
  return <footer className={st.podpis}>ProMarketing · AI автоматизации за фирми · 🌐 petevai.com · promarketing.pw</footer>;
}

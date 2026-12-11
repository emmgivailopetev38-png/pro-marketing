import { POLUCHAVASH, VAPROSI } from "./programa";
import st from "./obuchenie.module.css";

const GRIT_OS = "/demo/barber/grit";
const SRESHTA = "https://promarketing.pw/sreshta";

export function Poluchavash() {
  return (
    <section className={`${st.obvivka} ${st.blok}`} aria-labelledby="pol-h">
      <h2 id="pol-h" className={`${st.disp} ${st.blokH}`}>Какво получаваш</h2>
      <ul className={st.pol}>
        {POLUCHAVASH.map((p) => (
          <li key={p.z}>
            <b className={st.disp}>{p.z}</b>
            <span>{p.t}</span>
          </li>
        ))}
      </ul>
      <p className={st.cenaBel}>
        1 000 € без ДДС е за обучението. Готовата GRIT OS за двата салона я правим ние, отделно.
      </p>
    </section>
  );
}

export function Vaprosi() {
  return (
    <section className={`${st.obvivka} ${st.blok}`} aria-labelledby="vap-h">
      <h2 id="vap-h" className={`${st.disp} ${st.blokH}`}>Въпроси</h2>
      <div className={st.vap}>
        {VAPROSI.map((q) => (
          <details key={q.v}>
            <summary>{q.v}</summary>
            <p>{q.o}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

export function Krai() {
  return (
    <section className={`${st.obvivka} ${st.kraiOb}`} aria-labelledby="krai-h">
      <div className={st.krai}>
        <h2 id="krai-h" className={st.disp}>След 2 месеца AI работи за GRIT, а ти знаеш как.</h2>
        <p>Следваща стъпка: 45 минути с Ивайло. Минаваме програмата и ти питаш каквото искаш.</p>
        <div className={st.btnove}>
          <a className={`${st.btn} ${st.btnW}`} href={SRESHTA}>📅 Запиши 45 минути с Ивайло</a>
          <a className={st.btn} href="tel:+359877399963">📞 Обади се на Ивайло</a>
          <a className={st.btn} href="viber://chat?number=%2B359877399963">💬 Пиши на Ивайло във Viber</a>
        </div>
        <p className={st.kontakt}>Ивайло Петев · +359 877 399 963</p>
        <a className={st.nazad} href={GRIT_OS}>← Виж системата GRIT OS</a>
      </div>
    </section>
  );
}

import st from "./klient.module.css";

const VIBER = "viber://chat?number=%2B359877399963";

const FAQ: { v: string; o: string }[] = [
  { v: "Ако клиентът не знае какво иска?", o: "На всеки въпрос има „Още не знам“. Тези въпроси влизат в брифа като въпроси за срещата и ги решавате заедно, с 3-те варианта в 3D пред вас." },
  { v: "Ако спре по средата?", o: "Отговорите остават и той продължава оттам. Ти виждаш докъде е стигнал и с един бутон му пращаш напомняне." },
  { v: "Ами възрастни клиенти без смартфон?", o: "Попълвате заедно на твоя телефон или по телефона, а ти въвеждаш отговорите. Входът и брифът са същите." },
  { v: "Къде са данните?", o: "Отговорите на клиента са само за теб. Как точно се пазят, уточняваме с теб. В това демо не се пази нищо, отговорите живеят само в прозореца." },
  { v: "Може ли с моите въпроси?", o: "Да. Дай ми въпросите така, както ги задаваш, и ги слагаме с твоите думи, а отговорите са бутони." },
  { v: "Клиентът трябва ли да инсталира нещо?", o: "Не. Отваря линк от съобщение и влиза с код на телефона си." },
];

export function Pod() {
  return (
    <div className={st.obvivka}>
      <section className={st.sekcia} aria-labelledby="den-h">
        <h2 id="den-h" className={st.h2}>Какво се променя в деня ти</h2>
        <div className={st.dveKolo}>
          <div className={st.kolo}>
            <h3 className={st.h3}>Днес</h3>
            <ul className={st.redove}>
              <li>Въпросите за довършването се минават на среща, един по един.</li>
            </ul>
          </div>
          <div className={`${st.kolo} ${st.koloPotv}`}>
            <h3 className={st.h3}>С входа</h3>
            <ul className={st.redove}>
              <li>Клиентът отговаря сам, вечерта от дивана.</li>
              <li>Получаваш готов бриф, подреден по стаи.</li>
              <li>На срещата минавате само отворените въпроси.</li>
              <li>🤖 Агентът прави 3-те варианта в 3D и сметката.</li>
            </ul>
          </div>
        </div>
      </section>

      <section className={st.sekcia} aria-labelledby="nag-h">
        <h2 id="nag-h" className={st.h2}>Как става твое</h2>
        <ul className={st.redove}>
          <li><b>Твоите въпроси.</b> С твоите думи, ти ги сменяш когато искаш.</li>
          <li><b>Твоите стилове.</b> „Топъл дъб“, „Графит и орех“ и „Неокласика“ са примерни имена, а мострите стават снимки от твои проекти.</li>
          <li><b>Връзка с 3D агента.</b> Отговорите стават размерите и изборите, от които агентът строи вариантите.</li>
          <li><b>Твоята марка.</b> Входът е с твоето име и цветове.</li>
        </ul>
      </section>

      <section className={st.sekcia} aria-labelledby="faq-h">
        <h2 id="faq-h" className={st.h2}>Честни въпроси</h2>
        <div className={st.faq}>
          {FAQ.map((f) => (
            <details key={f.v}>
              <summary>{f.v}</summary>
              <p>{f.o}</p>
            </details>
          ))}
        </div>
      </section>

      <section className={`${st.sekcia} ${st.krai}`} aria-labelledby="krai-h">
        <h2 id="krai-h" className={st.h2}>Искаш ли да го видим с твоите въпроси?</h2>
        <p className={st.telP}>Ивайло Петев · +359 877 399 963</p>
        <div className={st.kraiBtn}>
          <a className={`${st.btn} ${st.btnVtori}`} href="/demo/imoti">← Всички демота</a>
          <a className={`${st.btn} ${st.btnVtori}`} href="/demo/imoti/apartament">← Към 3D демото</a>
          <a className={`${st.btn} ${st.btnGlaven}`} href="tel:+359877399963">📞 Обади се на Ивайло</a>
          <a className={`${st.btn} ${st.btnVtori}`} href={VIBER}>💬 Пиши на Ивайло във Viber</a>
        </div>
      </section>
    </div>
  );
}

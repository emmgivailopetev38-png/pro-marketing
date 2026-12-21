import pk from "../park.module.css";
import st from "./ramka.module.css";
import { OFERTA_BELEZHKA, OFERTA_PLASHTANE, OFERTA_URL } from "../danni";
import { evro } from "./smetki";

/* Предложението: точно цените, които Ивайло каза на срещата. Плащането 50/50 е от Ивайло (16.12); срокове и месечни такси няма. */

const AI_RECEPCIA = 150000;
const SAIT = 60000;
const OBSHTO = AI_RECEPCIA + SAIT;
const S_DDS = Math.round(OBSHTO * 1.2);

const KARTI = [
  {
    ime: "AI на компютрите, call агент и обучение",
    centa: AI_RECEPCIA,
    redove: [
      "AI инсталация на компютрите на рецепцията и офиса, вързана с имейла, календара и документите.",
      "Call агентът на телефона и на сайта, денем и нощем, на български, английски, немски и руски. Записва запитванията за стаи, зали, маса и масаж и ги дава на рецепцията готови.",
      "Обучение 2 месеца, по 2 срещи седмично с IT екипа и с Ивайло (16 срещи): всички технически задачи на компютъра, които екипът прави всеки ден.",
    ],
  },
  {
    ime: "Новият сайт",
    centa: SAIT,
    redove: [
      "На основата на сегашния: снимките и текстовете остават и изглеждат по новому.",
      "3D залите със запитване и менюто на „Лаута“ с поръчка.",
      "Масажите със запазване на час и бутонът за AI рецепцията.",
    ],
  },
];

export function Predlozhenie() {
  const imaPdf = !OFERTA_URL.endsWith("TODO");
  return (
    <section id="predlozhenie" className={st.predlozhenie} aria-labelledby="predlozhenie-z">
      <div className={st.obvivka}>
        <h2 id="predlozhenie-z" className={st.h2}>
          Предложението на Ивайло
        </h2>
        <div className={st.oferta}>
          {KARTI.map((k) => (
            <article key={k.ime} className={st.ofertaKarta}>
              <h3 className={st.ofertaIme}>{k.ime}</h3>
              <p className={st.ofertaCena}>
                {evro(k.centa).replace(",00", "")} <span>без ДДС</span>
              </p>
              <ul className={st.ofertaRedove}>
                {k.redove.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>
        <div className={st.obshto}>
          <p className={st.obshtoRed}>
            <span>Общо</span>
            <b>{evro(OBSHTO).replace(",00", "")} без ДДС</b>
          </p>
          <p className={st.obshtoDds}>{evro(S_DDS).replace(",00", "")} с ДДС 20 %</p>
          <p className={st.obshtoPlashtane}>{OFERTA_PLASHTANE}</p>
          <p className={st.obshtoBelezhka}>{OFERTA_BELEZHKA}</p>
          {imaPdf && (
            <a className={`${pk.btn} ${pk.btnSvetal}`} href={OFERTA_URL} target="_blank" rel="noopener">
              📄 Офертата в PDF
            </a>
          )}
        </div>
      </div>
    </section>
  );
}

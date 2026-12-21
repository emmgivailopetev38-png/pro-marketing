import { PlanSvg } from "./PlanSvg";
import type { Proekt } from "./tipove";
import st from "./interior.module.css";

/* Секциите под рамката: накратко, какво се променя, как се учи,
   после, въпросите и краят. Без цени на услугата, без срокове. */

const TEL = "+359877399963";
const PREPRATI_TEKST =
  "Виж как AI агентът прави 3 интериора в 3D със сметка и лист за купувача: https://promarketing.pw/demo/imoti/apartament";

const NAKRATKO: { koi: string; kakvo: string }[] = [
  {
    koi: "Ти",
    kakvo: "3 варианта и сметка от размерите. Одобряваш крайния вариант.",
  },
  {
    koi: "Клиентът ти",
    kakvo:
      "Отговаря на въпросите от телефона си и вижда бъдещия си апартамент в 3D, преди да е почнало довършването.",
  },
];

const PROMENI: { tema: string; dnes: string; sAgenta: string }[] = [
  {
    tema: "Срещата",
    dnes: "Въпросите за довършването се минават на среща, един по един.",
    sAgenta:
      "Клиентът отговаря сам от телефона. На срещата минавате само отворените въпроси.",
  },
  {
    tema: "Ти",
    dnes: "Срещите за въпросите изяждат време.",
    sAgenta: "Денят остава за проектите и обектите. Теб те чакат само решенията.",
  },
];

const UCHI: { z: string; t: string }[] = [
  {
    z: "Твоите въпроси",
    t: "Влизат във входа за клиента така, както ги задаваш. Кои отговори сменят варианта в 3D и кои стигат до теб като бележка, нагласяме заедно.",
  },
  {
    z: "Твоите марки и цени",
    t: "Агентът избира само от каталозите на твоите марки, с твоите цени. Новите колекции качваш като PDF. Отстоянията и фирата по материал се пишат в настройките веднъж.",
  },
  {
    z: "Твоите стилове",
    t: "Например рамки от лайсни, паркет рибена кост, скрито LED по тавана. Вариантите започват от стила на твоите сгради.",
  },
  {
    z: "Поправките ти",
    t: "Остават в агента и следващият проект започва от тях.",
  },
  {
    z: "Как следим, че работи",
    t: "Седмичен отчет: колко проекта, колко поправки, кои продукти липсват в каталога.",
  },
];

const POSLE: string[] = [
  "Линк към всеки продукт на сайта на марката, направо от сметката.",
  "Входът за купувача с твоето лого и на твой адрес.",
];

const VAPROSI: { v: string; o: string }[] = [
  {
    v: "Ще спазва ли точно размерите?",
    o: "Да. Агентът чертае от твоите размери, до сантиметър. Тоалетната, мивката, душът и леглото са с истинските си размери. Преди да покаже банята, проверява отстоянията и сам поправя каквото не се събира. Виж го в екран „Мащаб“.",
  },
  {
    v: "Може ли да ползва само нашите марки?",
    o: "Да. В екран „Марки“ отмяташ кои марки ползва и агентът избира само от тях. Нова колекция, която още я няма на сайта, качваш като PDF каталог.",
  },
  {
    v: "Колко точна е сметката?",
    o: "Количествата са сметнати от размерите. Фирата по материал и цените ги задаваш ти. Сумата е от–до, защото цените се движат. Окончателната сметка я подписваш ти.",
  },
  {
    v: "Какво става, когато сгреши?",
    o: "Ти го поправяш. Агентът запомня поправката и следващият проект започва от нея. Когато нещо не се събира, агентът го казва сам, както с банята в екран „Мащаб“.",
  },
  {
    v: "Ще работи ли с моите въпроси?",
    o: "Да. Започваме от твоите въпроси. Част от тях сменят варианта в 3D, както трите в екран „Въпросник“. Останалите стигат до теб като бележки към брифа. Кои какво сменят, нагласяме заедно по първите клиенти. Входът за клиента е на отделна страница, виж го.",
  },
  {
    v: "Ами ако клиентът не знае какво иска?",
    o: "На всеки въпрос има „Още не знам“. Стилът си избира от трите варианта. На срещата минавате само отворените въпроси.",
  },
  {
    v: "Ами ако се откаже по средата?",
    o: "Отговорите му остават и продължава оттам, където е спрял. Ти виждаш докъде е стигнал. В демото не се пази нищо.",
  },
  {
    v: "От какво идват размерите?",
    o: "От плана на апартамента: стаи, врати и прозорци в метри. Даваш ги ти от огледа или идват от клиента. Без размери агентът не чертае, затова те са първата стъпка.",
  },
  {
    v: "Мога ли да го показвам на срещата?",
    o: "Да. Отваряш линка от телефона или лаптопа и минавате заедно през 3D. Клиентът сменя варианта на място, а листа му пращаш от същия екран.",
  },
];

export function Sekcii({
  proekt,
  otnachalo,
}: {
  proekt: Proekt;
  otnachalo: () => void;
}) {
  const preprati = `viber://forward?text=${encodeURIComponent(PREPRATI_TEKST)}`;

  return (
    <div className={st.nePechat}>
      <section id="nakratko" className={st.sekcia} aria-labelledby="nakratko-z">
        <div className={st.obvivka}>
          <h2 id="nakratko-z" className={st.h2}>
            Накратко: какво получаваш
          </h2>
          <dl className={st.nakratko}>
            {NAKRATKO.map((x) => (
              <div key={x.koi}>
                <dt>{x.koi}</dt>
                <dd>{x.kakvo}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className={`${st.sekcia} ${st.sekciaSiva}`} aria-labelledby="promeni-z">
        <div className={st.obvivka}>
          <h2 id="promeni-z" className={st.h2}>
            Какво се променя в деня ти
          </h2>
          <ul className={st.dnes}>
            {PROMENI.map((x) => (
              <li key={x.tema}>
                <p className={st.dnesTema}>{x.tema}</p>
                <div className={st.dnesDvoika}>
                  <p>
                    <span>Днес</span>
                    {x.dnes}
                  </p>
                  <p>
                    <span>С входа</span>
                    {x.sAgenta}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className={st.sekcia} aria-labelledby="uchi-z">
        <div className={st.obvivka}>
          <h2 id="uchi-z" className={st.h2}>
            Как се учи и нагажда
          </h2>
          <ul className={st.karti}>
            {UCHI.map((x) => (
              <li key={x.z}>
                <h3>{x.z}</h3>
                <p>{x.t}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className={st.sekcia} aria-labelledby="posle-z">
        <div className={st.obvivka}>
          <h2 id="posle-z" className={st.h2}>
            После
          </h2>
          <ul className={st.posle}>
            {POSLE.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </div>
      </section>

      <section className={`${st.sekcia} ${st.sekciaSiva}`} aria-labelledby="vaprosi-z">
        <div className={st.obvivka}>
          <h2 id="vaprosi-z" className={st.h2}>
            Въпроси
          </h2>
          <div className={st.vaprosi}>
            {VAPROSI.map((x) => (
              <details key={x.v}>
                <summary>{x.v}</summary>
                <p>{x.o}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section id="krai" className={st.krai} aria-labelledby="krai-z">
        <div className={`${st.obvivka} ${st.kraiMrezha}`}>
          <PlanSvg
            proekt={proekt}
            zaglavie="Планът на примерния апартамент"
            dekorativno
            className={st.kraiPlan}
          />
          <div>
            <h2 id="krai-z" className={st.h2}>
              3 варианта · 3D разходка · сметка · лист за клиента ✓
            </h2>
            <p className={st.sledvashta}>
              <b>Следващата стъпка:</b> разговор с Ивайло, да го нагласим по твоите апартаменти.
            </p>
            <div className={st.kraiButoni}>
              <a className={`${st.btn} ${st.btnGlaven}`} href={`tel:${TEL}`}>
                📞 Обади се на Ивайло
              </a>
              <a
                className={`${st.btn} ${st.btnVtori}`}
                href="viber://chat?number=%2B359877399963"
              >
                💬 Пиши на Ивайло във Viber
              </a>
              <a className={`${st.btn} ${st.btnVtori}`} href={preprati}>
                Препрати на колега
              </a>
              <button
                type="button"
                className={`${st.btn} ${st.btnTih}`}
                onClick={otnachalo}
              >
                ⟲ Пусни отначало
              </button>
            </div>
            <p className={st.kontakt}>Ивайло Петев · +359 877 399 963</p>
            <p className={st.dreben}>
              Ако Viber не се отвори, звънни на номера.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

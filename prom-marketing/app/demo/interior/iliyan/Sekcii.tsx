import { PlanSvg } from "./PlanSvg";
import type { Proekt } from "./tipove";
import st from "./interior.module.css";

/* Секциите под рамката: накратко, какво се променя, как се учи,
   доказателството, после, въпросите и краят. Без цени на услугата, без срокове. */

const TEL = "+359884062065";
const PREPRATI_TEKST =
  "Виж как AI агентът прави 3 интериора в 3D със сметка по чертежа на къщата: https://promarketing.pw/demo/interior/iliyan";

const NAKRATKO: { koi: string; kakvo: string }[] = [
  { koi: "Ти", kakvo: "3 варианта и сметка от чертежа. Одобряваш крайния вариант." },
  {
    koi: "Дизайнерите",
    kakvo: "Започват от готов план в мащаб с 3 варианта. За тях остават решенията.",
  },
  {
    koi: "Клиентът",
    kakvo: "Попълва въпросника от телефона си и се разхожда из бъдещия си дом в 3D.",
  },
  {
    koi: "Брокерът",
    kakvo: "Лист за клиента си: как ще изглежда домът и бюджетът от–до.",
  },
];

const PROMENI: { tema: string; dnes: string; sAgenta: string }[] = [
  {
    tema: "Първата идея",
    dnes: "Дизайнерът чертае първата идея до седмица.",
    sAgenta: "Агентът дава 3 варианта. Дизайнерът почва от готово.",
  },
  {
    tema: "Клиентът",
    dnes: "Клиентът чака и размисля.",
    sAgenta: "Клиентът се разхожда в 3 варианта, без да чака седмица.",
  },
  {
    tema: "Количествата",
    dnes: "Смятат се на ръка, по опит.",
    sAgenta: "Сметка в бройки, кв. м и литри, от площите на чертежа.",
  },
  {
    tema: "Мащабът",
    dnes: "AI картинката е „оптимист“ и банята изглежда по-голяма.",
    sAgenta: "Всеки предмет е с истинския си размер. Отстоянията са проверени.",
  },
  {
    tema: "Ти",
    dnes: "Много неща чакат теб.",
    sAgenta: "Теб те чакат само решенията.",
  },
];

const UCHI: { z: string; t: string }[] = [
  {
    z: "Откъде знае марките",
    t: "От каталозите на твоите марки. Новите колекции, които още ги няма в каталога, качваш ти като PDF.",
  },
  {
    z: "Твоите правила",
    t: "Височина на плота, отстояния, фира по материал, твоите цени. Пишат се в настройките веднъж.",
  },
  {
    z: "Поправките на дизайнерите",
    t: "Остават в агента и следващият проект започва от тях. Както каза: „да се обучава постоянно и да става все по-добър“.",
  },
  {
    z: "С какво се връзва",
    t: "Започваме с размерите от чертежа, както в демото. Четенето на DWG и отварянето в програмата на дизайнерите уточняваме заедно.",
  },
  {
    z: "Как следим, че работи",
    t: "Седмичен отчет: колко проекта, колко поправки, кои продукти липсват в каталога.",
  },
];

const POSLE: string[] = [
  "Разходка с VR очила.",
  "Агентът в Viber групата на обектите. Ако не знае нещо, пише „това не е в моя капацитет“ и отбелязва теб. Учи се от отговора ти.",
  "Линк към всеки продукт на сайта на марката, направо от сметката.",
  "Детайлни чертежи за изпълнителите: лампа на 60 см, контакт на 20 см.",
  "Може и страница за агенциите и строителните фирми: те дават размерите, клиентът им получава 3 варианта и бюджета.",
  "Може и за фасадите на къщите: сайдинг 30 см на стена 3 м = 10 панела, сметнато от размерите.",
];

const VAPROSI: { v: string; o: string }[] = [
  {
    v: "Ще спазва ли точно размерите?",
    o: "Да. В демото помещенията са по твоя чертеж и площите съвпадат с него до 1 %. Тоалетната, мивката, душът и леглото са с истинските си размери. Преди да покаже банята, проверява отстоянията и сам поправя каквото не се събира. Виж го в екран „Мащаб“.",
  },
  {
    v: "Ще изглежда ли като евтина AI картинка?",
    o: "Картинките от ChatGPT лъщят и светлината им е прекалено перфектна. Клиентите го усещат като евтино. Тук всичко идва от един 3D модел в мащаб. В демото виждаш разходката в браузъра. Целта е снимките за клиента да са като от програма за рендери, с матови материали. Кои снимки отиват при клиента, решава дизайнерът.",
  },
  {
    v: "Може ли да ползва само нашите марки?",
    o: "Да. В демото вече са марките, които прати. В екран „Марки“ отмяташ кои марки ползва и агентът избира само от тях. Нова колекция, която още я няма на сайта, качваш като PDF каталог.",
  },
  {
    v: "Колко точна е сметката?",
    o: "Количествата са сметнати от площите на чертежа. Фирата по материал и цените ги задаваш ти. Сумата е от–до, защото цените се движат. Окончателната сметка я подписваш ти.",
  },
  {
    v: "Какво става, когато сгреши?",
    o: "Дизайнерът го поправя. Агентът запомня поправката и следващият проект започва от нея. Когато нещо не се събира, агентът го казва сам, както с банята в екран „Мащаб“.",
  },
  {
    v: "Кой прави въпросника?",
    o: "Правим го заедно, еднакъв за всеки клиент. Клиентът го попълва от телефона си преди срещата.",
  },
  {
    v: "Ще работи ли и за къща от 200 кв. м?",
    o: "Да. Демото вече е по къщата ти: 75 кв. м застроена площ. При 200 кв. м стаите са повече, пътят е същият: от чертежа до сметката. Етажите и стълбите ги уточняваме заедно.",
  },
  {
    v: "Какво остава за дизайнерите?",
    o: "Решенията и вкусът. Агентът им дава готово начало с 3 варианта и сметка. Те го доработват и одобряват.",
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
            Какво се променя в работата ти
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
                    <span>С агента</span>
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
            Как се учи и настройва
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

      <section className={`${st.sekcia} ${st.sekciaSiva}`} aria-labelledby="otziv-z">
        <div className={st.obvivka}>
          <h2 id="otziv-z" className={st.h2}>
            Строител, с когото работим
          </h2>
          <figure className={st.otziv}>
            <video
              controls
              preload="none"
              playsInline
              poster="/otzivi/video/stroitel.jpg"
              src="/otzivi/video/stroitel.mp4"
            />
            <figcaption>
              <b>Клиент · строи еднофамилни къщи</b>
              <span>От 3–4 на 50–60 запитвания на месец</span>
              <small>Лицето е замъглено по негово желание.</small>
            </figcaption>
          </figure>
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
            zaglavie="Планът по твоя чертеж"
            dekorativno
            className={st.kraiPlan}
          />
          <div>
            <h2 id="krai-z" className={st.h2}>
              3 варианта · 3D разходка · сметка · лист за брокера ✓
            </h2>
            <p className={st.sledvashta}>
              <b>Следващата стъпка:</b> петък, 18.12, 13:00, разглеждаме го
              заедно.
            </p>
            <div className={st.kraiButoni}>
              <a className={`${st.btn} ${st.btnGlaven}`} href={`tel:${TEL}`}>
                📞 Обади се на Георги
              </a>
              <a
                className={`${st.btn} ${st.btnVtori}`}
                href="viber://chat?number=%2B359884062065"
              >
                💬 Пиши на Георги във Viber
              </a>
              <a className={`${st.btn} ${st.btnVtori}`} href={preprati}>
                Препрати на дизайнерите
              </a>
              <button
                type="button"
                className={`${st.btn} ${st.btnTih}`}
                onClick={otnachalo}
              >
                ⟲ Пусни отначало
              </button>
            </div>
            <p className={st.kontakt}>Георги Мандаджиев · +359 88 406 2065</p>
            <p className={st.dreben}>
              Ако Viber не се отвори, звънни на номера.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

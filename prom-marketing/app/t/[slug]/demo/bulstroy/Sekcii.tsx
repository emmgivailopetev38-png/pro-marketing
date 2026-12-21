"use client";

import type { RefObject } from "react";
import type { DemoKontakt } from "@/app/demo/demo-kontakt";
import { OtchetMini } from "./obshti";
import type { Bs } from "./useBulstroy";
import st from "./bs.module.css";

/* Разделите под демото: накратко, какво се променя, как се нагажда, после, въпросите и краят. */

const NAKRATKO = [
  { koi: "Вие", kakvo: "одобрявате готовите оферти от телефона с едно натискане. В понеделник в 8:00 получавате отчета за седмицата." },
  { koi: "Офисът", kakvo: "вижда всички поръчки на едно място, от запитването до готовия покрив. Клиентът получава SMS при всеки етап сам." },
  { koi: "Клиентите за ремонт", kakvo: "виждат цени, гаранция и примерна сума за своя покрив и пращат запитване със снимка по всяко време." },
  { koi: "Купувачите на жилища", kakvo: "виждат кой апартамент е свободен, площта и цената и записват оглед сами." },
];

const PROMYANA = [
  { dnes: "Сайт, от който нищо не идва.", s: "Сайт с цени и гаранция, от който идват запитвания със снимка и телефон." },
  { dnes: "Офертата се пише на ръка, вечер.", s: "Офертата е готова за минути по Вашите цени. Вие я преглеждате и одобрявате." },
  { dnes: "Кой клиент докъде е, се помни или се търси в телефона.", s: "Всяка поръчка е в списъка с етапа си, а клиентът знае сам какво следва." },
  { dnes: "Купувач на апартамент звъни, за да пита кое е свободно.", s: "Вижда го в сайта и записва оглед, а Вие получавате известие." },
];

const UCHI = [
  { z: "Вашият ценоразпис", t: "Цените на кв.м, материалите и извозването ги въвеждаме веднъж. Сменяте ги сами и новите оферти ги ползват веднага." },
  { z: "Вашите оферти", t: "Текстът е по Вашия образец. AI го пише, Вие го одобрявате. Нищо не тръгва към клиента без Вашето „да“." },
  { z: "Снимката от клиента", t: "Системата гледа снимката и Ви казва, ако нещо липсва в запитването. Окончателната цена остава след огледа." },
  { z: "Новата сграда", t: "Апартаментите, етажите и цените са в една таблица. Продаден или резервиран се сменя с едно натискане и сайтът се обновява сам." },
  { z: "Всяка седмица", t: "В понеделник в 8:00 получавате отчета: запитвания, оферти, приети, купувачи и огледи." },
];

const POSLE = [
  "Галерия „преди и след“ от Вашите обекти, качена от телефона на майстора.",
  "Напомняне на клиента, когато наближи краят на гаранцията или е време за преглед на покрива.",
  "Отделна страница за всеки етап от строежа на сградата, със снимки за купувачите.",
  "Рекламата във Facebook да води направо към страницата за покриви или за сградата.",
];

const VAPROSI = [
  { v: "Трябва ли да пиша всяка оферта?", o: "Не. Офертата се прави сама по Вашите цени и текст. Вие я преглеждате, поправяте, ако трябва, и я одобрявате." },
  { v: "Ами ако клиентът напише грешна площ?", o: "Сумата в сайта е ориентировъчна, а в офертата пише, че точната цена е след оглед. Когато нещо не се връзва, системата Ви го показва." },
  { v: "Тръгва ли нещо към клиента без мен?", o: "Офертата тръгва само след Вашето одобрение. Сами тръгват само кратките SMS-и за етапа, и техните текстове са Ваши." },
  { v: "Мога ли да сменя цените?", o: "Да, по всяко време, от телефона. Новите оферти ги ползват веднага, а старите остават, каквито са пратени." },
  { v: "Как купувачите разбират кое е свободно?", o: "От страницата на сградата: зелено е свободно, жълто е резервирано, сиво е продадено. Вие сменяте статуса с едно натискане." },
  { v: "Какво става с купувач, който пише в 22:00?", o: "Получава потвърждение веднага и може да запише оглед. Вие виждате името и телефона му сутринта." },
  { v: "Пише ли AI текстовете?", o: "Текста на офертата го пише AI по Вашия образец и е означен. Цената идва от Вашия ценоразпис и не се измисля." },
];

export function Sekcii({
  kraiRef,
  otnachalo,
  d,
  kontakt,
  preprati,
}: {
  kraiRef: RefObject<HTMLElement | null>;
  otnachalo: () => void;
  d: Bs;
  kontakt: DemoKontakt;
  preprati: string;
}) {
  const s = d.izprateno ? d.sastoyanie : undefined;
  return (
    <>
      <section ref={kraiRef} className={st.sekcia} aria-labelledby="nakratko-z">
        <div className={st.obvivka}>
          <h2 id="nakratko-z" className={st.h2}>
            Накратко: какво получавате
          </h2>
          <ul className={st.nakratko}>
            {NAKRATKO.map((n) => (
              <li key={n.koi}>
                <b>{n.koi}</b> {n.kakvo}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className={`${st.sekcia} ${st.sekciaTon}`} aria-labelledby="promyana-z">
        <div className={st.obvivka}>
          <h2 id="promyana-z" className={st.h2}>
            Какво се променя
          </h2>
          <div className={st.den} role="table" aria-label="Днес и със системата">
            <div className={st.denRed} role="row">
              <span role="columnheader" className={st.denGlava}>
                Днес
              </span>
              <span role="columnheader" className={st.denGlava}>
                Със системата
              </span>
            </div>
            {PROMYANA.map((x) => (
              <div key={x.dnes} className={st.denRed} role="row">
                <span role="cell" className={st.denDnes}>
                  {x.dnes}
                </span>
                <span role="cell" className={st.denS}>
                  {x.s}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className={st.sekcia} aria-labelledby="uchi-z">
        <div className={st.obvivka}>
          <h2 id="uchi-z" className={st.h2}>
            Как се нагажда към Вас
          </h2>
          <dl className={st.uchi}>
            {UCHI.map((u) => (
              <div key={u.z}>
                <dt>{u.z}</dt>
                <dd>{u.t}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className={`${st.sekcia} ${st.sekciaTon}`} aria-labelledby="posle-z">
        <div className={st.obvivka}>
          <h2 id="posle-z" className={st.h2}>
            После, когато решите
          </h2>
          <ul className={st.posle}>
            {POSLE.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </div>
      </section>

      <section className={st.sekcia} aria-labelledby="vaprosi-z">
        <div className={st.obvivka}>
          <h2 id="vaprosi-z" className={st.h2}>
            Въпроси
          </h2>
          <div className={st.vaprosi}>
            {VAPROSI.map((q) => (
              <details key={q.v} className={st.vapros}>
                <summary>{q.v}</summary>
                <p>{q.o}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className={st.krai} aria-labelledby="krai-z">
        <div className={`${st.obvivka} ${st.kraiMrezha}`}>
          <div>
            <h2 id="krai-z" className={st.h2}>
              Седмицата на фирмата е готова
            </h2>
            <p className={st.sledvashta}>
              <b>Следващата стъпка:</b> кратък разговор с {kontakt.ime}, за да изберете с какво да започнем: сайтът с офертите или и страницата на новата сграда.
            </p>
            <div className={st.kraiButoni}>
              <a className={st.btnGlaven} href={`tel:${kontakt.tel}`}>
                📞 Обадете се на {kontakt.ime}
              </a>
              {kontakt.viber ? (
                <a className={st.btnVtori} href={kontakt.viber}>
                  💬 Пишете на {kontakt.ime} във Viber
                </a>
              ) : null}
              <button type="button" className={st.btnVtori} onClick={otnachalo}>
                ⟲ Пуснете отначало
              </button>
              <a className={st.btnTih} href={preprati}>
                Препратете на съдружник
              </a>
            </div>
            <p className={st.kontakt}>
              {kontakt.ime}, <a href={`tel:${kontakt.tel}`}>{kontakt.telefon}</a>
            </p>
            {kontakt.viber ? <p className={st.dreben}>Ако Viber не се отвори, звъннете на номера.</p> : null}
          </div>
          <OtchetMini s={s} />
        </div>
        <p className={`${st.obvivka} ${st.primerno}`}>Клиентите, цените, офертите, сградата и числата са примерни. В системата влизат Вашите цени, Вашите текстове и Вашата сграда.</p>
      </section>

      <footer className={st.podpis}>ProMarketing · AI автоматизации за фирми · 🌐 petevai.com · promarketing.pw</footer>
    </>
  );
}

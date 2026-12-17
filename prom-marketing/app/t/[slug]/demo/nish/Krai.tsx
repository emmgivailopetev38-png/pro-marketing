"use client";

import type { DemoKontakt } from "@/app/demo/demo-kontakt";
import type { Zapis } from "./danni";
import { GrafikMini } from "./obshti";
import st from "./nish.module.css";

/* Въпросите, краят с бутоните към Камелия и долната лента. */

const VAPROSI = [
  {
    v: "Ще свикне ли екипът?",
    o: "Всеки отваря една страница на телефона и вижда своя ден. Иконата се слага на екрана като приложение. Първите дни сме до Вас и поправяме каквото трябва.",
  },
  {
    v: "Ами родителите, които не ползват интернет?",
    o: "Звънят на рецепцията, както досега. Рецепцията ги записва в същия график, с етикет „по телефона“.",
  },
  {
    v: "Може ли не всичко да е онлайн?",
    o: "Да. В „Настройки“ изключвате услугата и на линка остава телефонът на рецепцията.",
  },
  {
    v: "Какво става, ако родител не дойде?",
    o: "Предния ден получава напомняне с „Потвърждавам“ и „Сменям“. Смени ли часа, той отива при чакащите. В отчета виждате кой не е потвърдил.",
  },
  {
    v: "Може ли двама да запишат един час?",
    o: "Не. Часът получава първият. Вторият вижда, че часът току-що се е заел, и избира от следващите свободни.",
  },
  {
    v: "Кой пише постовете и кой ги одобрява?",
    o: "Подготвяме ги ние, с помощта на AI. Вие ги одобрявате или пишете какво да се смени. Излиза само одобреното от Вас.",
  },
  {
    v: "Какви данни за децата се пазят?",
    o: "Име, възраст и телефон на родителя, плюс бележката, ако родителят напише такава. Без диагнози и без медицински досиета.",
  },
  {
    v: "Трябва ли ни нов сайт?",
    o: "Не. Линкът се слага на сегашния сайт, във Facebook и в Google профила.",
  },
];

export function Krai({
  otnachalo,
  opiti,
  kontakt,
  celoIme,
  preprati,
}: {
  otnachalo: () => void;
  opiti: Zapis[];
  kontakt: DemoKontakt;
  celoIme: string;
  preprati: string;
}) {
  return (
    <>
      <section className={`${st.sekcia} ${st.sekciaTon}`} aria-labelledby="vaprosi-z">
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
              Утрешният график вече е готов
            </h2>
            <p className={st.sledvashta}>
              <b>Следващата стъпка:</b> кратък разговор с {kontakt.ime}, за да изберете кое да е първо: записването или Facebook страницата.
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
                Препратете на колегите
              </a>
            </div>
            <p className={st.kontakt}>
              {celoIme}, <a href={`tel:${kontakt.tel}`}>{kontakt.telefon}</a>
            </p>
            {kontakt.viber ? <p className={st.dreben}>Ако Viber не се отвори, звъннете на номера.</p> : null}
          </div>
          <GrafikMini opiti={opiti} />
        </div>
        <p className={`${st.obvivka} ${st.primerno}`}>Децата, часовете и числата са примерни. В системата влизат Вашите специалисти и услуги.</p>
      </section>

      <footer className={st.podpis}>ProMarketing · AI автоматизации за фирми · 🌐 petevai.com · promarketing.pw</footer>
    </>
  );
}

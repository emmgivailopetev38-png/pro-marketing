"use client";

import type { DemoKontakt } from "@/app/demo/demo-kontakt";
import { OtchetMini } from "./obshti";
import type { Im } from "./useImoti";
import st from "./im.module.css";

/* Въпросите, краят с бутоните към Камелия и долната лента. */

const VAPROSI = [
  { v: "Трябва ли да пиша обявите наново?", o: "Не. Пращате линка от imot.bg или снимките с няколко думи. Текстът и страницата идват готови, Вие само ги одобрявате." },
  { v: "Остава ли профилът в imot.bg?", o: "Да. Сайтът е Ваше място до imot.bg, не вместо него. Обявата е и на двете места." },
  { v: "Как купувачът намира точния имот?", o: "С филтрите: продажба или наем, тип и квартал. Всяка обява има своя страница, която пращате и на клиент във Viber." },
  { v: "Ще каже ли асистентът грешна цена?", o: "Не. Казва само цената, която пише в обявата. Пазарлъкът и последната цена винаги отиват при брокера." },
  { v: "Какво става, ако не знае отговора?", o: "Казва на човека, че пита брокера, и Ви праща въпроса. Отговорите веднъж и следващия път отговаря сам." },
  { v: "Кой качва в групите във Facebook?", o: "Системата, от Вашия профил, през браузъра на компютъра. Facebook не дава друг начин за групите, затова върви бавно, по група на няколко минути." },
  { v: "Ще звучи ли като робот?", o: "Пише кратко и на човешки език. В първото изречение казва, че е AI асистентът на агенцията. Така е честно и така иска законът." },
];

export function Krai({ otnachalo, d, kontakt, preprati }: { otnachalo: () => void; d: Im; kontakt: DemoKontakt; preprati: string }) {
  const s = d.odobreni.length ? { odobreni: d.odobreni, ogledi: d.ogledi, nauchi: d.nauchi } : undefined;
  return (
    <>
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
              Седмицата на агенцията е готова
            </h2>
            <p className={st.sledvashta}>
              <b>Следващата стъпка:</b> кратък разговор с {kontakt.ime}, за да изберете с какво да започнем: сайтът с обявите или и асистентът за купувачите.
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
                Препратете на колега
              </a>
            </div>
            <p className={st.kontakt}>
              {kontakt.ime}, <a href={`tel:${kontakt.tel}`}>{kontakt.telefon}</a>
            </p>
            {kontakt.viber ? <p className={st.dreben}>Ако Viber не се отвори, звъннете на номера.</p> : null}
          </div>
          <OtchetMini s={s} />
        </div>
        <p className={`${st.obvivka} ${st.primerno}`}>Обявите, снимките, цените, разговорите и числата са примерни. В системата влизат Вашите обяви и Вашите отговори.</p>
      </section>

      <footer className={st.podpis}>ProMarketing · AI автоматизации за фирми · 🌐 petevai.com · promarketing.pw</footer>
    </>
  );
}

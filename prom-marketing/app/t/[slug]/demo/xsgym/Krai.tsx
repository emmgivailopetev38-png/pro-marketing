"use client";

import type { DemoKontakt } from "@/app/demo/demo-kontakt";
import { OtchetMini } from "./obshti";
import type { Xs } from "./useXs";
import st from "./xs.module.css";

/* Въпросите, краят с бутоните към Камелия и долната лента. */

const VAPROSI = [
  { v: "Трябва ли да пиша аз?", o: "Не. Пращате клипа и текстът идва готов. Пишете само ако искате да смените нещо или когато асистентът Ви предаде въпрос." },
  { v: "Ще отговори ли грешно на клиент?", o: "Отговаря само с това, което сте му дали: работно време, карти, цени, правила. Не знае ли нещо, казва на човека, че пита Вас, и Ви праща въпроса." },
  { v: "Мога ли да спра пост?", o: "Да. Всеки пост чака одобрението Ви, а одобрен пост спирате с едно натискане до часа му." },
  { v: "Ще звучи ли като робот?", o: "Пише кратко и на човешки език, в тона, който изберете. В началото казва, че е AI асистентът на XS GYM. Така е честно и така иска законът." },
  { v: "Кой снима клиповете?", o: "Вие или треньорите, с телефона, както снимате и сега. 20 до 30 секунди стигат. Надписите, корицата и текста ги правим ние, с помощта на AI." },
  { v: "Трябват ли ми чипове или сайт?", o: "Не. Всичко работи през Facebook, Instagram и Google профила на залата." },
  { v: "Какво става, ако някой се оплаче?", o: "Асистентът не спори. Казва, че предава на собственика, и Ви праща съобщението веднага. Отговаряте Вие." },
];

export function Krai({ otnachalo, d, kontakt, preprati }: { otnachalo: () => void; d: Xs; kontakt: DemoKontakt; preprati: string }) {
  const s = d.odobreno ? { prateni: d.prateni, odobreno: true, koga: d.koga } : undefined;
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
              Седмицата на XS GYM онлайн е готова
            </h2>
            <p className={st.sledvashta}>
              <b>Следващата стъпка:</b> кратък разговор с {kontakt.ime}, за да изберете кое да тръгне първо: постовете от клиповете или асистентът за съобщенията.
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
                Препратете на съдружника
              </a>
            </div>
            <p className={st.kontakt}>
              {kontakt.ime}, <a href={`tel:${kontakt.tel}`}>{kontakt.telefon}</a>
            </p>
            {kontakt.viber ? <p className={st.dreben}>Ако Viber не се отвори, звъннете на номера.</p> : null}
          </div>
          <OtchetMini s={s} />
        </div>
        <p className={`${st.obvivka} ${st.primerno}`}>Клиповете, въпросите, цените и числата са примерни. В системата влизат Вашите клипове, цени и отговори.</p>
      </section>

      <footer className={st.podpis}>ProMarketing · AI автоматизации за фирми · 🌐 petevai.com · promarketing.pw</footer>
    </>
  );
}

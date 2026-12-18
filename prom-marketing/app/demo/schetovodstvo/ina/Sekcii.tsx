import { otchet } from "./otchet";
import st from "./ina.module.css";

/* Тихите раздели на страницата: всичко освен демото. */

export const IVAYLO = {
  ime: "Ивайло Петев",
  vidim: "0877 399 963",
  tel: "tel:+359877399963",
  viber: "viber://chat?number=%2B359877399963",
};

/** Малката картинка на готовия резултат: началото на отчета в 8:00. */
export function MiniOtchet() {
  const redove = otchet({ samSi: true, reshenie: null, snimani: [], pismaOdobreni: false, fakturiOdobreni: false });
  return (
    <div className={st.mini} aria-hidden="true">
      <p className={st.miniGlava}>
        <span>Кантората · AI</span>
        <span>08:00</span>
      </p>
      {[redove[0], redove[1], redove[3], redove[redove.length - 1]].map((r) => (
        <p key={r} className={st.miniSao}>
          {r}
        </p>
      ))}
    </div>
  );
}

const CHUHME = [
  "Самото осчетоводяване ти е досадно: да свалиш нещо и да го вкараш някъде. Искаш някой друг да го свърши, а ти само да го контролираш.",
  "Често пишеш на всеки клиент персонално: какво и до кога да плати, или ново изискване като опълномощаването за единната точка.",
  "След ДДС-то влизаш в НАП с твоя КЕП и гледаш задълженията на фирмите, защото понякога ги покриват по различен начин.",
  "Искаш имейлите подредени по фирми. А фактурите на кантората към фирмите ти да стават сами всеки месец.",
  "Вече ползваш Claude и ChatGPT всеки ден за консултациите, писмата и бюлетина с промените. Важно ти е данните на клиентите да са защитени.",
];

export function Chuhme() {
  return (
    <section className={st.sekcia} aria-labelledby="chuhme">
      <div className={st.obvivka}>
        <h2 id="chuhme" className={st.h2}>
          Това чухме от теб
        </h2>
        <ul className={st.tochki}>
          {CHUHME.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
        <figure className={st.citat}>
          <blockquote>
            <p>„Някой друг да го свърши, аз само да го поконтролирам.“</p>
          </blockquote>
          <figcaption>Ина, 18.12</figcaption>
        </figure>
      </div>
    </section>
  );
}

const NAKRATKO: [string, string][] = [
  ["Документите", "Снимаш или препращаш. AI ги чете и ги въвежда в твоята програма. Ти проверяваш."],
  ["Пощата", "Подредена по фирми, с готов отговор в твоя стил за всяко писмо."],
  ["НАП", "Влизаш веднъж с КЕП. AI минава всички фирми и пише на всяка какво и до кога да плати."],
  ["Сутрин", "В 8:00 отчетът е на телефона ти. Фактурите на кантората са готови на 1-во число."],
];

export function Nakratko() {
  return (
    <section className={st.sekcia} aria-labelledby="nakratko">
      <div className={st.obvivka}>
        <h2 id="nakratko" className={st.h2}>
          Накратко: какво получаваш
        </h2>
        <dl className={st.nakratko}>
          {NAKRATKO.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

const SRAVNENIE: [string, string][] = [
  ["Сваляш документите и ги въвеждаш ред по ред", "Снимаш или препращаш. AI ги въвежда, ти проверяваш"],
  ["Търсиш писмата на всяка фирма в пощата", "Пощата е подредена по фирми, отговорите чакат в черновите"],
  ["Пишеш на всеки клиент поотделно", "Писмата са готови по фирми и чакат твоето ✓"],
  ["Влизаш в НАП и гледаш фирма по фирма", "Влизаш веднъж с КЕП, AI минава всички"],
  ["Издаваш фактурите на кантората на ръка", "Готови са на 1-во число, ти ги одобряваш"],
  ["Бюлетинът с промените идва отделно", "Бюлетинът е в сутрешния отчет"],
];

export function Sravnenie() {
  return (
    <section className={st.sekcia} aria-labelledby="den">
      <div className={st.obvivka}>
        <h2 id="den" className={st.h2}>
          Какво се променя в деня ти
        </h2>
        <ul className={st.sravnenie}>
          <li className={st.sravnenieGlava} aria-hidden="true">
            <span>Днес</span>
            <span>С AI на компютъра</span>
          </li>
          {SRAVNENIE.map(([d, s]) => (
            <li key={d}>
              <span className={st.dnes}>
                <span className={st.skrito}>Днес: </span>
                {d}
              </span>
              <span className={st.sAi}>
                <span className={st.skrito}>С AI: </span>
                {s}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

const UCHI: [string, string, string][] = [
  ["💻", "На твоя компютър", "Инсталира се при теб и работи с твоите акаунти. Задачите по график тръгват сами."],
  ["🧠", "Мозък, който помни", "Помни фирмите, задачите и стила ти. Учи се всеки ден. После едно изречение стига."],
  ["▦", "Твоята счетоводна програма", "Управлява я като теб, с мишката. Където програмата дава файл или връзка, ползва тях."],
  ["💬", "Viber и имейл", "Взима документите оттам, където клиентите ти ги пращат."],
  ["✦", "Claude и ChatGPT", "Ползва плановете, които вече плащаш, може и двата наведнъж. Започва с най-евтиния модел и включва по-силен само когато трябва."],
  ["🎙", "От телефона, с глас", "Казваш „провери задълженията и пиши на клиента“ и то го прави, докато си навън."],
];

export function KakSeUchi() {
  return (
    <section className={st.sekcia} aria-labelledby="uchi">
      <div className={st.obvivka}>
        <h2 id="uchi" className={st.h2}>
          Как се учи и с какво се връзва
        </h2>
        <ul className={st.uchi}>
          {UCHI.map(([i, k, v]) => (
            <li key={k}>
              <span className={st.uchiIkona} aria-hidden="true">
                {i}
              </span>
              <b>{k}</b>
              <span>{v}</span>
            </li>
          ))}
        </ul>
        <p className={st.belezhka}>Ти казваш какво да следи и го разширяваме.</p>
      </div>
    </section>
  );
}

export function Dokazatelstva() {
  return (
    <section className={st.sekcia} aria-labelledby="drugi">
      <div className={st.obvivka}>
        <h2 id="drugi" className={st.h2}>
          Това вече работи при други
        </h2>
        <figure className={st.video}>
          <video controls preload="none" playsInline poster="/otzivi/video/ivo.jpg" src="/otzivi/video/ivo.mp4">
            Видео отзив
          </video>
          <figcaption>
            <b>Иво · кредитен консултант, Плевен</b>
            <span>AI система за заявките му</span>
            <span>Договор с клиент за под 2 минути</span>
          </figcaption>
        </figure>
        <a className={st.vrazka} href="/uspehi">
          Още видеа от системите ни →
        </a>
      </div>
    </section>
  );
}

export function Posle() {
  return (
    <section className={st.sekcia} aria-labelledby="posle">
      <div className={st.obvivka}>
        <h2 id="posle" className={st.h2}>
          После
        </h2>
        <ul className={st.tochki}>
          <li>Каза, че искаш да се посветиш на нещата в професията, които са ти по-интересни. Рутината остава на AI.</li>
          <li>Когато кантората расте с нови фирми, системата расте с нея. Документите стават повече, а твоята част остава проверката.</li>
          <li>Когато потрябва, кантората може да има и своя система: картон на всяка фирма с документите и сроковете на едно място.</li>
        </ul>
      </div>
    </section>
  );
}

const VAPROSI: [string, string][] = [
  ["Къде отиват данните на клиентите ми?", "AI работи на твоя компютър, с твоите акаунти. В настройките изключваме ползването на данните ти за обучение на моделите. В НАП и в банката влизаш ти."],
  ["Ще работи ли с моята програма? Не е Микроинвест.", "Да. Управлява я като теб, през екрана. Където програмата дава файл или връзка, ползваме тях."],
  ["Влиза ли сам в НАП?", "Не. Ти влизаш с твоя КЕП. После му казваш какво да провери."],
  ["Какво става, когато сгреши?", "Когато не е сигурен, не въвежда и те пита, както с фактурата без ЕИК в демото. В началото всичко чака твоето ✓. Когато му се довериш, превключваш на „Въвежда сам“."],
  ["Трябва ли да спра Claude и ChatGPT, които плащам?", "Не. Системата ги ползва."],
  ["Трябва ли компютърът да е включен?", "За задачите по график, да. От телефона му даваш задачи и когато си навън."],
  ["Правили ли сте го в счетоводна кантора?", "Да. В счетоводна кантора сложихме AI, вързан със счетоводната им програма, и му дадохме техните задачи: сверка на дневниците по ДДС и напомняния към клиентите за документите. Името не го казваме без тяхно разрешение."],
  ["Мога ли да го пипна, преди да реша?", "Това демо е за пипане. На следващия разговор ти показвам и истинската система на моя компютър."],
];

export function Vaprosi() {
  return (
    <section className={st.sekcia} aria-labelledby="vaprosi">
      <div className={st.obvivka}>
        <h2 id="vaprosi" className={st.h2}>
          Въпроси
        </h2>
        <div className={st.vaprosi}>
          {VAPROSI.map(([v, o]) => (
            <details key={v}>
              <summary>{v}</summary>
              <p>{o}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

export function DolnaLenta() {
  return (
    <footer className={st.dolna}>
      <div className={st.obvivka}>
        <p>Фирмите, документите и сумите в демото са примерни. В твоята система са твоите.</p>
        <p>
          <b>ProMarketing</b> · AI автоматизации за фирми · 🌐 petevai.com · promarketing.pw
        </p>
      </div>
    </footer>
  );
}

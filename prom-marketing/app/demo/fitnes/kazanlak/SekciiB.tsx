import st from "./fitnes.module.css";
import { NOV } from "./danni";

const TEO_TEL = "+359878555890";
const TEO_VIDIM = "0878 555 890";
const VIBER = "viber://chat?number=%2B359878555890";
const PREPRATI_TEKST =
  "Виж как фитнесът може да пуска нови хора само след одобрение от телефона: https://promarketing.pw/demo/fitnes/kazanlak";

const POSLE = [
  { z: "Влизане с лице", t: "Камера на входа вместо QR код. Възможност за по-нататък, ще я огледаме на място." },
  { z: "Приложение за членовете", t: "Картата, плащанията и посещенията на едно място в телефона им." },
  { z: "SEO за магазина", t: "Статиите се пишат и качват сами, по думите, по които хората търсят добавки." },
  { z: "Видеа за продуктите", t: "Кратки клипове за всеки продукт, готови за Facebook и Instagram." },
  { z: "Числата от рекламата", t: "Коя реклама носи поръчки и колко струва една поръчка. Отчет всяка седмица." },
];

const VAPROSI = [
  {
    v: "Ще работи ли с моите врати на входа?",
    o: "Зависи от контролера на вратата. Теодор Стоев ще види модела на място. Ако може да се свърже с интернет, връзваме системата към него. Ако не може, най-често стига смяна на четеца.",
  },
  {
    v: "Чиповете, които хората вече имат, спират ли?",
    o: "Ако контролерът ти го позволява, остават и работят наред с QR кода. Това се вижда на място.",
  },
  {
    v: "А ако някой даде кода си на приятел?",
    o: "Кодът се сменя сам през кратко време (в демото на 30 секунди, примерно), затова снимка на екрана бързо остарява. Дали входът пуска по един човек, зависи от вратите и се вижда на място.",
  },
  {
    v: "Ако откажа някого, разбира ли защо?",
    o: "Получава кратко учтиво съобщение, без причина. Текста го пишеш ти, веднъж.",
  },
  {
    v: "Трябва ли хората да свалят приложение?",
    o: "Така сме го замислили: линкът се отваря в браузъра на телефона им и картата стои там, без сваляне.",
  },
  {
    v: "Мога ли да пусна приятел без карта?",
    o: "Може да се добави: карта за ден или за седмица, която правиш от телефона. Кажи на Теодор Стоев дали я искаш.",
  },
  {
    v: "Трябва ли да седя на компютър?",
    o: "Всичко е на телефона ти: молбите, правилата и отчетът. Ползваш 2 бутона, „Одобри“ и „Откажи“.",
  },
];

export function Posle() {
  return (
    <section className={`${st.sekcia} ${st.sekciaSiva}`} aria-labelledby="posle-z">
      <div className={st.obvivka}>
        <h2 id="posle-z" className={st.h2}>
          После, когато потрябва
        </h2>
        <p className={st.sekciaPod}>Първо вратата. Това се добавя към същата система.</p>
        <dl className={st.vrazva}>
          {POSLE.map((p) => (
            <div key={p.z}>
              <dt>{p.z}</dt>
              <dd>{p.t}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

export function Vaprosi() {
  return (
    <section className={st.sekcia} aria-labelledby="vaprosi-z">
      <div className={st.obvivka}>
        <h2 id="vaprosi-z" className={st.h2}>
          Въпроси
        </h2>
        <div className={st.vaprosi}>
          {VAPROSI.map((q) => (
            <details key={q.v}>
              <summary>{q.v}</summary>
              <p>{q.o}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Krai({ vlezli, otnachalo }: { vlezli: number; otnachalo: () => void }) {
  const preprati = `viber://forward?text=${encodeURIComponent(PREPRATI_TEKST)}`;
  return (
    <section className={`${st.sekcia} ${st.krai}`} aria-labelledby="krai-z">
      <div className={st.obvivka}>
        <div className={st.kraiRezultat} aria-hidden>
          <span className={st.kraiSvetlina} />
          <div>
            <b>
              {NOV.ime} · одобрен от теб · влезе в {NOV.vlyazalV}
            </b>
            <small>Готово за деня ✓ · влезли днес: {vlezli} (примерно)</small>
          </div>
        </div>
        <h2 id="krai-z" className={st.h2}>
          Следващата стъпка
        </h2>
        <p className={st.kraiTekst}>
          Теодор Стоев ще ти се обади, за да видите заедно вратите на входа и да решите откъде да започнем.
        </p>
        <div className={st.kraiButoni}>
          <a className={`${st.btn} ${st.btnGlaven}`} href={`tel:${TEO_TEL}`}>
            📞 Обади се на Теодор
          </a>
          <a className={`${st.btn} ${st.btnVtori}`} href={VIBER}>
            💬 Пиши на Теодор във Viber
          </a>
          <a className={`${st.btn} ${st.btnTih}`} href={preprati}>
            📤 Препрати на някого
          </a>
          <button type="button" className={`${st.btn} ${st.btnTih}`} onClick={otnachalo}>
            ⟲ Пусни демото отначало
          </button>
        </div>
        <p className={st.dreben}>
          Теодор Стоев, <a href={`tel:${TEO_TEL}`}>{TEO_VIDIM}</a>
        </p>
      </div>
    </section>
  );
}

export function Podpis() {
  return (
    <footer className={st.podpis}>
      ProMarketing · AI автоматизации за фирми · 🌐 petevai.com · promarketing.pw
    </footer>
  );
}

import st from "./mincho.module.css";
import { evro, poIztochnik } from "./danni";

const TEO_TEL = "+359878555890";
const TEO_VIDIM = "0878 555 890";
const VIBER = "viber://chat?number=%2B359878555890";
const PREPRATI_TEKST =
  "Виж как едно табло показва откъде идва всяка поръчка в магазина: https://promarketing.pw/demo/magazin/mincho";

const POSLE = [
  { z: "Рекламите на автопилот", t: "Каза, че са за по-късно. Таблото вече ще знае кой продукт и коя реклама носят поръчки и рекламите ще стъпват на това." },
  { z: "Постовете в мрежите", t: "Видеата и статиите от таблото стават постове, които се качват сами по график." },
  { z: "Залата", t: "За фитнеса ти има отделно демо." },
];

const VAPROSI = [
  {
    v: "Трябва ли да сменям OpenCart или Barsy?",
    o: "Остават си. Таблото чете от тях с достъп само за четене. Дали Barsy подава поръчките навън, Теодор Стоев ще провери с теб.",
  },
  {
    v: "Какво става с човека, който ми прави SEO сега?",
    o: "Решаваш ти. Може да работи с таблото: вижда кои страници чакат и какво е оправено, и времето му отива за по-трудните неща.",
  },
  {
    v: "Ще видя ли истинските си числа?",
    o: "Да, щом дадеш достъп за четене до рекламния акаунт във Facebook, Google Analytics, Search Console и поръчките. В демото числата са примерни.",
  },
  {
    v: "Ще знам ли колко ми струва една поръчка от Facebook?",
    o: "Да, щом Facebook и магазинът подават поръчките: похарченото делено на поръчките. Поръчка без ясен източник отива в „неизвестно“ и я виждаш.",
  },
  {
    v: "Видеата с AI ли са?",
    o: "Да. Правят се от снимката на продукта и носят „🤖 AI видео“ в кадъра и в текста под него. Качва се само видео, което си одобрил.",
  },
  {
    v: "Какво става, ако асистентът сгреши?",
    o: "Текст с рискова дума спира и чака теб, както при Articular Drink в демото. Ако качен текст не ти хареса, старият е запазен и го връщаш.",
  },
  {
    v: "Обещавате ли първа страница в Google?",
    o: "Позиции в Google никой честен не обещава. Всяка седмица виждаш какво е оправено и колко хора идват от търсене.",
  },
  {
    v: "Трябва ли да седя на компютър?",
    o: "Таблото и отчетът са на телефона ти. Одобряваш с един бутон.",
  },
];

export function Posle() {
  return (
    <section className={`${st.sekcia} ${st.sekciaSiva}`} aria-labelledby="posle-z">
      <div className={st.obvivka}>
        <h2 id="posle-z" className={st.h2}>
          После, когато потрябва
        </h2>
        <p className={st.sekciaPod}>Първо таблото. Това се добавя към същата система.</p>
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

export function Krai({ otnachalo }: { otnachalo: () => void }) {
  const preprati = `viber://forward?text=${encodeURIComponent(PREPRATI_TEKST)}`;
  const iz = poIztochnik();
  const max = Math.max(...iz.map((x) => x.oborot));
  return (
    <section className={`${st.sekcia} ${st.krai}`} aria-labelledby="krai-z">
      <div className={st.obvivka}>
        <div className={st.kraiRezultat} aria-hidden>
          <b>Откъде дойдоха поръчките · седмицата</b>
          {iz.map((x) => (
            <span key={x.id} className={st.miniRed} data-iz={x.id}>
              <span>{x.kratko}</span>
              <span className={st.miniPat}>
                <span style={{ width: `${(x.oborot / max) * 100}%` }} />
              </span>
              <span>{evro(x.oborot)}</span>
            </span>
          ))}
          <small>Готово за седмицата ✓ · примерни числа</small>
        </div>
        <h2 id="krai-z" className={st.h2}>
          Следващата стъпка
        </h2>
        <p className={st.kraiTekst}>
          Втори разговор с Теодор Стоев. Решавате откъде таблото да чете данните, за да видиш истинските си числа.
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
            ⟲ Пусни отначало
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

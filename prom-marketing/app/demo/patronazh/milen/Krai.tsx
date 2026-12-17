import type { Promyana } from "./danni";
import { SutrinMini } from "./obshti";
import type { Predava } from "./smetki";
import st from "./milen.module.css";

/* Въпросите, краят с бутоните към Теодор и долната лента. */

const TEO_TEL = "+359878555890";
const TEO_VIDIM = "0878 555 890";
const VIBER = "viber://chat?number=%2B359878555890";
const PREPRATI_TEKST =
  "Виж как минава един ден в патронажа, когато асистент вдига обажданията и сам сменя маршрутите: https://promarketing.pw/demo/patronazh/milen";

const VAPROSI = [
  {
    v: "Ще работи ли при мен с 300 клиента и 3 шофьора?",
    o: "Да. Демото е с твоите числа: 300 клиента, 3 маршрута по около 100 адреса и 4 диети. Магазинът и фирмите за обяд влизат после в същата система.",
  },
  {
    v: "Шофьорите трябва ли да инсталират нещо?",
    o: "Не. Отварят страница на телефона и си слагат иконата на екрана. Виждат само своя маршрут за деня.",
  },
  {
    v: "Какво става, ако асистентът не разбере или сгреши?",
    o: "Пита пак. Ако пак не е сигурен, предава обаждането на теб, както с адреса на „Ботев“ в демото. Всяка седмица преглеждаме разговорите и поправяме, каквото трябва.",
  },
  {
    v: "Ако някой иска да говори с мен?",
    o: "Асистентът го предава на теб. Тази отметка в настройките е винаги включена.",
  },
  {
    v: "Трябва ли да сменям номерата си?",
    o: "Не. Пренасочваме старите 7 номера към асистента. Хората звънят там, където са свикнали.",
  },
  {
    v: "Ако системата падне, губя ли всичко?",
    o: "Не. Пазим копие на всичко всеки ден, а ти по всяко време теглиш всичко в Excel с един бутон.",
  },
  {
    v: "Откъде асистентът знае диетите и протокола?",
    o: "От теб. Записваме менюто, диетите и въпросите, които задаваш на нов клиент. Менюто за седмицата го сменяш ти и той го знае веднага.",
  },
  {
    v: "Ще се справя ли сам с нея?",
    o: "Да. Сутрин четеш съобщението в 5:00 и отговаряш само на обажданията, които си избрал да стигат до теб. Настройката е при нас, а в понеделник я разглеждаш с Теодор.",
  },
];

export function Krai({ otnachalo, opiti, predava }: { otnachalo: () => void; opiti: Promyana[]; predava: Predava }) {
  const preprati = `viber://forward?text=${encodeURIComponent(PREPRATI_TEKST)}`;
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
              В 5:00 денят ти е готов
            </h2>
            <p className={st.sledvashta}>
              <b>Следващата стъпка:</b> в понеделник, 21.12, в 10:00, с Теодор.
            </p>
            <div className={st.kraiButoni}>
              <a className={st.btnGlaven} href={`tel:${TEO_TEL}`}>
                📞 Обади се на Теодор
              </a>
              <a className={st.btnVtori} href={VIBER}>
                💬 Пиши на Теодор във Viber
              </a>
              <button type="button" className={st.btnVtori} onClick={otnachalo}>
                ⟲ Пусни отначало
              </button>
              <a className={st.btnTih} href={preprati}>
                Препрати на съдружника
              </a>
            </div>
            <p className={st.kontakt}>
              Теодор Стоев, <a href={`tel:${TEO_TEL}`}>{TEO_VIDIM}</a>
            </p>
            <p className={st.dreben}>Ако Viber не се отвори, звънни на номера.</p>
          </div>
          <SutrinMini opiti={opiti} predava={predava} />
        </div>
        <p className={`${st.obvivka} ${st.primerno}`}>Клиентите, имената и числата на тази страница са примерни. В системата влизат твоите.</p>
      </section>

      <footer className={st.podpis}>ProMarketing · AI автоматизации за фирми · 🌐 petevai.com · promarketing.pw</footer>
    </>
  );
}

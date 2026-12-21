import { GrafikMini } from "./obshti";
import st from "./nish.module.css";

/* Началото: крайният резултат (утрешният график, готов), бутонът към уау-то и „Това чухме и видяхме“. */

const CHUHME = [
  {
    glavno: "Всеки специалист записва часовете си отделно.",
    oshte: "Психологът, лекарката, консултантът по кърмене и останалите, всеки поотделно.",
  },
  {
    glavno: "Работа имате достатъчно.",
    oshte: "Затова тази страница е за реда в деня и за спокойствието на екипа.",
  },
  {
    glavno: "На сайта родителите намират 7 телефона.",
    oshte: "За различните специалисти. Голямата възможност е всичко да тръгва от един линк.",
  },
  {
    glavno: "4 100 души Ви следят във Facebook и 100 % Ви препоръчват (15 отзива).",
    oshte: "Хората Ви харесват. Голямата възможност е да Ви виждат всяка седмица и да си записват час направо от поста.",
  },
];

export function Nachalo({ pusni, celoIme, ime }: { pusni: () => void; celoIme: string; ime: string }) {
  return (
    <>
      <header className={st.nachalo}>
        <div className={`${st.obvivka} ${st.nachaloMrezha}`}>
          <div>
            <p className={st.zaKogo}>За Център за детско здраве „Ниш“ · Русе</p>
            <h1 className={st.h1}>Родителите си записват час сами. Целият екип е в един график.</h1>
            <p className={st.podzaglavie}>
              {celoIme} ни разказа за разговора Ви. Ето как ще изглежда при Вас: родителите записват час от телефона по всяко време, а екипът вижда всичко на едно място.
            </p>
            <button type="button" className={st.btnGlaven} onClick={pusni}>
              ▶ Вижте един ден в центъра
            </button>
            <p className={st.sledvashta}>
              <b>Следващата стъпка:</b> кратък разговор с {ime}, за да изберете кое да е първо.
            </p>
          </div>
          <GrafikMini />
        </div>
      </header>

      <section className={st.chuhme} aria-labelledby="chuhme-z">
        <div className={st.obvivka}>
          <h2 id="chuhme-z" className={st.h2}>
            Това чухме и видяхме
          </h2>
          <ul className={st.chuhmeSpisak}>
            {CHUHME.map((c) => (
              <li key={c.glavno}>
                <b>{c.glavno}</b> {c.oshte}
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}

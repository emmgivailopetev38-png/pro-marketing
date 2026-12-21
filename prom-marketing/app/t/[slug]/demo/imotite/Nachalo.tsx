import { FIRMA, obyava } from "./danni";
import { ObyavaKarta, Snimka } from "./obshti";
import st from "./im.module.css";

/* Началото: крайният резултат (собственият сайт с обявите, подредени), бутонът към уау-то и „Това чухме от Вас“. */

const CHUHME = [
  { glavno: "Обявите не стигат до достатъчно хора.", oshte: "Сега ги има само в профила Ви в imot.bg." },
  { glavno: "Обявите не са добре подредени.", oshte: "Купувачът трябва бързо да намери своя имот: продажба или наем, квартал, тип." },
  { glavno: "Искате сайт или една силна страница.", oshte: "Място, което е Ваше и показва всички обяви на агенцията." },
];

export function Nachalo({ zapochni, ime }: { zapochni: () => void; ime: string }) {
  const o = obyava("o1");
  return (
    <>
      <header className={st.nachalo}>
        <div className={`${st.obvivka} ${st.nachaloMrezha}`}>
          <div>
            <p className={st.zaKogo}>За Георги · „{FIRMA.ime}“ · имоти · Русе</p>
            <h1 className={st.h1}>Всяка Ваша обява е в собствения Ви сайт и пред хората в Русе още същия ден.</h1>
            <p className={st.podzaglavie}>
              {ime} говори с Вас на 18.12. Ето как ще изглежда при Вас: пращате обявата, а тя излиза подредена в сайта на агенцията и като пост във Facebook. На въпросите на купувачите отговаря AI асистентът.
            </p>
            <button type="button" className={st.btnGlaven} onClick={zapochni}>
              ▶ Пратете първата обява
            </button>
            <p className={st.sledvashta}>
              <b>Следващата стъпка:</b> кратък разговор с {ime}, за да изберете с какво да започнем: сайтът с обявите или и асистентът за купувачите.
            </p>
          </div>
          <figure className={st.geroi} aria-label="Пример: обявата в сайта на агенцията и като пост">
            <div className={st.geroiBrauzar}>
              <p className={st.geroiAdres}>🔒 {FIRMA.sait}</p>
              <Snimka o={o} korica />
              <div className={st.geroiKarta}>
                <ObyavaKarta o={obyava("o2")} nova />
              </div>
            </div>
            <figcaption className={st.geroiChip}>В сайта · Facebook · Instagram ✓</figcaption>
          </figure>
        </div>
      </header>

      <section className={st.chuhme} aria-labelledby="chuhme-z">
        <div className={st.obvivka}>
          <h2 id="chuhme-z" className={st.h2}>
            Това чухме от Вас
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

import st from "./leven.module.css";
import { DemoDiorama } from "@/components/scena3d/demo/DemoDiorama";
import dk from "@/components/scena3d/demo/zakachane.module.css";

/* Началото: крайният резултат, бутонът към уау-то и „Това чухме от теб“. */

const CHUHME = [
  {
    glavno: "„Не искам клиенти, искам позициониране.“",
    oshte: "Искаш живо присъствие в LinkedIn: статии и твоето мнение.",
  },
  {
    glavno: "Държиш на детайла.",
    oshte: "Изправени столове, измито чаша по чаша, кафе машините. В събота обикаляш всички обекти.",
  },
  {
    glavno: "Кухните и офисите поотделно.",
    oshte: "Всяко със своя концепция, да не се смесват.",
  },
  {
    glavno: "Текст, без снимки и видеа.",
    oshte: "Мнение за почистването и поддръжката, и отговори на коментарите под публикациите.",
  },
  {
    glavno: "Фирмата за таргетирането остава.",
    oshte: "Доволен си от нея. Новото трябва да върви заедно с нея.",
  },
];

/** Редица столове: един е накриво и се изправя веднъж при зареждане. */
function Stolove() {
  return (
    <svg className={st.stolove} viewBox="0 0 320 40" aria-hidden="true" focusable="false">
      {Array.from({ length: 8 }, (_, i) => (
        <g key={i} className={i === 5 ? st.krivStol : undefined} style={{ transformOrigin: `${i * 40 + 20}px 36px` }}>
          <rect x={i * 40 + 9} y={4} width={22} height={16} rx={3} />
          <rect x={i * 40 + 7} y={22} width={26} height={6} rx={2} />
          <rect x={i * 40 + 10} y={28} width={3} height={10} />
          <rect x={i * 40 + 27} y={28} width={3} height={10} />
        </g>
      ))}
    </svg>
  );
}

export function Nachalo({ pusni }: { pusni: () => void }) {
  return (
    <>
      <header className={st.nachalo}>
        <div className={`${st.obvivka} ${st.nachaloMrezha}`}>
          <div>
            <p className={st.zaKogo}>За Левен · почистване и подредба на офиси и кухни</p>
            <Stolove />
            <h1 className={st.h1}>2 изречения след обекта и публикацията ти в LinkedIn е готова</h1>
            <DemoDiorama tema="ofis" ton="svetlo" kade="telefon" className={dk.podH1} />
            <p className={st.podzaglavie}>
              С Георги Мандаджиев се чухте в петък. Ето как ще изглежда при теб: казваш какво си направил на обекта, системата го пише като публикация с твоя поглед за детайла, а ти я одобряваш от телефона.
            </p>
            <button type="button" className={st.btnGlaven} onClick={pusni}>
              ▶ Напиши първата публикация
            </button>
            <p className={st.sledvashta}>
              <b>Следващата стъпка:</b> във вторник, 15.12, в 17:00 разглеждаме демото заедно с Георги Мандаджиев.
            </p>
          </div>
          <div className={dk.kolona}>
            <DemoDiorama tema="ofis" ton="svetlo" kade="desktop" />
            <figure className={st.mini} aria-label="Пример за готова публикация">
            <div className={st.miniGlava}>
              <span className={st.miniAvatar} aria-hidden="true">
                Л
              </span>
              <span>
                <b>Левен Димитров</b>
                <small>Почистване и подредба · 🌐</small>
              </span>
            </div>
            <p className={st.miniKuka}>Всяка събота обикалям обектите си лично.</p>
            <p className={st.miniTekst}>
              Просто искам в понеделник сутрин човек да влезе в офиса и всичко да е на мястото си: столовете изправени, бюрата подредени…
            </p>
            <figcaption className={st.miniPodpis}>примерна публикация · 🤖 AI текст, одобрен от теб</figcaption>
          </figure>
          </div>
        </div>
      </header>

      <section className={st.chuhme} aria-labelledby="chuhme-z">
        <div className={st.obvivka}>
          <h2 id="chuhme-z" className={st.h2}>
            Това чухме от теб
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

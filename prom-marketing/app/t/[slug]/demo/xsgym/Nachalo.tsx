import { klip } from "./danni";
import { KlipKadar } from "./obshti";
import st from "./xs.module.css";

/* Началото: крайният резултат (готовият рийл, седмицата одобрена), бутонът към уау-то и „Това чухме от Вас“. */

const CHUHME = [
  { glavno: "Нямате време да пишете и да отговаряте на всичко.", oshte: "Залата е нова и всеки ден носи нови въпроси." },
  { glavno: "Искате залата да е активна онлайн.", oshte: "И скоро ще пращате клипове за страницата." },
  { glavno: "Хората в Русе още не знаят за Вас.", oshte: "Залата отвори в началото на декември. Голямата възможност е целият център да научи за XS GYM." },
  { glavno: "Чухме Ви: без чипове и без сайт.", oshte: "Работили сте с проследяване и знаете какво Ви трябва. Всичко тук работи през Facebook, Instagram и Google профила." },
];

export function Nachalo({ zapochni, ime }: { zapochni: () => void; ime: string }) {
  const k = klip("trenirovka");
  return (
    <>
      <header className={st.nachalo}>
        <div className={`${st.obvivka} ${st.nachaloMrezha}`}>
          <div>
            <p className={st.zaKogo}>За XS GYM · фитнес · Русе</p>
            <h1 className={st.h1}>Залата Ви е активна онлайн всеки ден. Вие само снимате и одобрявате.</h1>
            <p className={st.podzaglavie}>
              {ime} Ви звъня на 17.12. Ето как ще изглежда при Вас: пращате клип от залата във Viber и той излиза като готов пост. На съобщенията отговаря AI асистентът на XS GYM.
            </p>
            <button type="button" className={st.btnGlaven} onClick={zapochni}>
              ▶ Пратете първия клип
            </button>
            <p className={st.sledvashta}>
              <b>Следващата стъпка:</b> кратък разговор с {ime}, за да изберете кое да тръгне първо: постовете от клиповете или асистентът за съобщенията.
            </p>
          </div>
          <figure className={st.geroi} aria-label="Пример: готовият рийл от клипа, одобрен за седмицата">
            <div className={st.geroiTel}>
              <KlipKadar k={k} gotovi={4} />
              <p className={st.geroiTekst}>
                {k.tekst.split(". ")[0]}. <span className={st.aiMal}>🤖 текст с AI</span>
              </p>
            </div>
            <figcaption className={st.geroiChip}>Чт 18:30 · Facebook + Instagram · одобрено ✓</figcaption>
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

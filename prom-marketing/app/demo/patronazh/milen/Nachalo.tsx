import { SutrinMini } from "./obshti";
import st from "./milen.module.css";
import { DemoDiorama } from "@/components/scena3d/demo/DemoDiorama";
import dk from "@/components/scena3d/demo/zakachane.module.css";

/* Началото: крайният резултат (съобщението в 5:00), бутонът към уау-то и „Това чухме от теб“. */

const CHUHME = [
  {
    glavno: "Денят ти е 18–20 часа.",
    oshte: "В 5:00 правиш графика на шофьорите в Excel, с поне 10 корекции на шофьор. После смяташ бройките за кухнята втори път.",
  },
  {
    glavno: "130–150 обаждания на ден, на 7 номера.",
    oshte: "Записваш на листчета и се случва някой да не влезе в графика и да остане без храна.",
  },
  {
    glavno: "Шофьорите са с графика на хартия.",
    oshte: "Корекциите не стигат до тях и храната отива при човек, който вече се е отказал.",
  },
  {
    glavno: "Искаш време за кухнята.",
    oshte: "Да следиш качеството на храната, а сега не ти остава.",
  },
  {
    glavno: "Да ти е удобно и да е модерно.",
    oshte: "Каза, че това са двете ти условия. И нищо да не се губи, след като предишният софтуер се срина и всичко изчезна.",
  },
];

export function Nachalo({ pusni }: { pusni: () => void }) {
  return (
    <>
      <header className={st.nachalo}>
        <div className={`${st.obvivka} ${st.nachaloMrezha}`}>
          <div>
            <p className={st.zaKogo}>За Милен · домашен патронаж · Стара Загора</p>
            <h1 className={st.h1}>В 5:00 графикът и кухнята вече са готови. Ти отиваш да следиш храната.</h1>
            <DemoDiorama tema="patronazh" ton="svetlo" kade="telefon" className={dk.podH1} />
            <p className={st.podzaglavie}>
              С Теодор Стоев се чухте в четвъртък. Ето как ще изглежда един твой ден: асистентът вдига обажданията и всяка промяна сама стига до шофьорите и кухнята.
            </p>
            <button type="button" className={st.btnGlaven} onClick={pusni}>
              ▶ Пусни един ден
            </button>
            <p className={st.sledvashta}>
              <b>Следващата стъпка:</b> в понеделник, 21.12, в 10:00, го разглеждаме заедно с Теодор.
            </p>
          </div>
          <div className={dk.kolona}>
            <DemoDiorama tema="patronazh" ton="svetlo" kade="desktop" />
            <SutrinMini />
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

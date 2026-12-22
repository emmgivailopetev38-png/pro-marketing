import { NESHTA } from "./danni";
import { Kadar } from "./Kadri";
import st from "./dimitar.module.css";
import { DemoDiorama } from "@/components/scena3d/demo/DemoDiorama";
import dk from "@/components/scena3d/demo/zakachane.module.css";

/* Началото: резултатът, бутонът към уау-то, малкият колаж на готовата седмица и „Това чухме от теб“.
   Пише се така, че да е безопасно и при препращане (NDA): нищо от концепцията на платформата. */

const CHUHME = [
  { glavno: "Първо хотелите, после пътниците.", oshte: "Платформата първо се пълни с места за настаняване, после идват пътниците, а след това двете вървят заедно." },
  {
    glavno: "После и други държави.",
    oshte: "„Нито говоря румънски, нито гръцки“, каза ти. Затова езиците трябва да са работа на агента.",
  },
  { glavno: "Да е автоматизирано.", oshte: "Постовете и преводите да не чакат човек за всеки език." },
  { glavno: "Клипове и криейтиви.", oshte: "Всичко, което трябва за социалните мрежи, YouTube и Google." },
  { glavno: "Реклами само към хотелите и комбинирани.", oshte: "Собствениците на хотели са и туристи, каза ти." },
];

export function Nachalo({ pusni }: { pusni: () => void }) {
  return (
    <>
      <header className={st.nachalo}>
        <div className={`${st.obvivka} ${st.nachaloMrezha}`}>
          <div>
            <p className={st.zaKogo}>За Димитър · платформа за настаняване</p>
            <h1 className={st.h1}>Всеки ден хотелите научават за платформата ти, на своя език</h1>
            <DemoDiorama tema="platforma" ton="svetlo" kade="telefon" className={dk.podH1} />
            <p className={st.podzaglavie}>
              С Георги Мандаджиев се чухте във вторник. Ето как ще изглежда при теб, с примерни данни и без нищо от твоята
              платформа. Два AI агента: единият прави постовете и видеата, другият води рекламите.
            </p>
            <button type="button" className={st.btnGlaven} onClick={pusni}>
              ▶ Пусни седмицата на агента
            </button>
            <p className={st.sledvashta}>
              <b>Следващата стъпка:</b> петък, 18.12, в 14:00, разглеждаме го заедно с Георги и Ивайло Петев.
            </p>
          </div>
          <div className={dk.kolona}>
            <DemoDiorama tema="platforma" ton="svetlo" kade="desktop" />
            <figure className={st.kolazh} aria-label="Пример за готова седмица">
            <p className={st.kolazhZ}>
              <b>Седмицата · 3 поста и 2 видеа</b>
              <span className={st.kolazhGotovo}>готово ✓</span>
            </p>
            <ul className={st.kolazhDni}>
              {NESHTA.map((n) => (
                <li key={n.den} className={n.tip === "video" ? st.kolazhVideo : undefined}>
                  <Kadar scena={n.scena} format={n.tip === "video" ? "vertikal" : "kvadrat"} />
                  <small>
                    {n.den} · {n.tip === "video" ? "▶" : "пост"}
                  </small>
                </li>
              ))}
            </ul>
            <p className={st.kolazhEzici} aria-label="Езици: български, румънски, гръцки, италиански, испански, немски">
              <span>БГ</span>
              <span>RO</span>
              <span>EL</span>
              <span>IT</span>
              <span>ES</span>
              <span>DE</span>
            </p>
            <figcaption className={st.kolazhPodpis}>Примерни места и кадри · 🤖 AI видео и текст, одобрени от теб</figcaption>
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

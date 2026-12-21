import { APARTAMENTI, FIRMA, KLIENT, PLOSHT_NACHALO, evro, obshto, redoveOferta } from "./danni";
import { Kashta, Sgrada } from "./obshti";
import st from "./bs.module.css";
import e from "./ekrani.module.css";

/* Началото: крайният резултат (запитване от сайта → готова оферта), бутонът към уау-то и „Това чухме от Вас“. */

const CHUHME = [
  { glavno: "Имали сте сайт, но от него нищо не се случва.", oshte: "Сега фирмата няма свой сайт." },
  { glavno: "Клиенти имате, но искате още.", oshte: "Новият сайт трябва да носи нови запитвания." },
  { glavno: "Искате сайт с цени, оферти и поръчки.", oshte: "И да видите как би изглеждал, преди да решите." },
  { glavno: "Ремонтирате покриви с гаранция.", oshte: "Гаранцията стои отпред, в сайта и във всяка оферта." },
  { glavno: "Ще строите жилищен комплекс.", oshte: "Затова и силна страница за него, за купувачите." },
];

export function Nachalo({ zapochni, ime }: { zapochni: () => void; ime: string }) {
  const r = redoveOferta("keremidi", PLOSHT_NACHALO);
  return (
    <>
      <header className={st.nachalo}>
        <div className={`${st.obvivka} ${st.nachaloMrezha}`}>
          <div>
            <p className={st.zaKogo}>За „{FIRMA.ime}“ · строителство и покриви · Русе</p>
            <h1 className={st.h1}>Клиентът пита от сайта Ви, а офертата по Вашите цени е готова за минути.</h1>
            <p className={st.podzaglavie}>
              Говорихте с {ime} на 18.12. Ето как ще изглежда при Вас: сайт с цени и гаранция, оферта, която се прави сама и чака само Вашето „да“, всички поръчки на едно място и силна страница за новата сграда.
            </p>
            <button type="button" className={st.btnGlaven} onClick={zapochni}>
              ▶ Пратете запитване като клиент
            </button>
            <p className={st.sledvashta}>
              <b>Следващата стъпка:</b> кратък разговор с {ime}, за да изберете с какво да започнем: сайтът с офертите или и страницата на новата сграда.
            </p>
          </div>
          <figure className={st.geroi} aria-label="Пример: готовата оферта за покрив и страницата на новата сграда">
            <div className={st.geroiBrauzar}>
              <p className={st.geroiAdres}>📄 Оферта · Подмяна на керемиди</p>
              <Kashta komini />
              <p className={e.geroiRed}>
                за {KLIENT.ime}, {KLIENT.kvartal} · {PLOSHT_NACHALO} кв.м
              </p>
              <p className={e.geroiSuma}>
                {evro(obshto(r))} <small>примерно</small>
              </p>
              <div className={e.geroiSgrada}>
                <Sgrada mal />
                <span>Новата сграда · {APARTAMENTI.filter((a) => a.status === "svoboden").length} свободни апартамента</span>
              </div>
            </div>
            <figcaption className={st.geroiChip}>Готова за одобрение ✓</figcaption>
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

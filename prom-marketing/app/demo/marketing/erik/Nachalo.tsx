import { postove, snimka } from "./danni";
import { Kadar } from "./Snimki";
import st from "./erik.module.css";
import { DemoDiorama } from "@/components/scena3d/demo/DemoDiorama";
import dk from "@/components/scena3d/demo/zakachane.module.css";

/* Началото: крайният резултат, бутонът към уау-то и „Това чухме от теб“. */

const CHUHME = [
  {
    glavno: "ChatGPT вече ти прави оферти и постове.",
    oshte: "Но „трябва да му разрешаваш почти всяко нещо“, нещата ги повтаряш, защото „не винаги ги помни“, а картинките за ремонтите не са като от дизайнер.",
  },
  {
    glavno: "Клиентите идват от познати и препоръки.",
    oshte: "Платена реклама досега не си пускал. Искаш някой да ти движи постовете, съобщенията и рекламите.",
  },
  {
    glavno: "Два бизнеса, една платформа.",
    oshte: "Рекламната агенция и ремонтите, всеки със свой профил.",
  },
  {
    glavno: "При агенцията снимките са истински.",
    oshte: "Снимате ги в студиото, на живо. AI картинка „си личи“. За ремонтите искаш кратък и ясен пост, който води към една услуга.",
  },
  {
    glavno: "Искаш да видиш как изглежда.",
    oshte: "„Не знам какво представлява платформата“, каза ти. Ето я, с примерна седмица.",
  },
];

export function Nachalo({ pusni }: { pusni: () => void }) {
  const sloti = postove("remonti");
  return (
    <>
      <header className={st.nachalo}>
        <div className={`${st.obvivka} ${st.nachaloMrezha}`}>
          <div>
            <p className={st.zaKogo}>За Ерик · рекламна агенция и ремонти</p>
            <h1 className={st.h1}>Пускаш снимките от обекта и седмицата ти във Facebook е подредена</h1>
            <DemoDiorama tema="remont" ton="svetlo" kade="telefon" className={dk.podH1} />
            <p className={st.podzaglavie}>
              С Теодор Стоев се чухте в понеделник. Ето как ще изглежда при теб: един маркетинг асистент за агенцията и за ремонтите. Подрежда постовете с твоите снимки, отговаря на съобщенията, готви рекламата и в понеделник ти казва какво е станало.
            </p>
            <button type="button" className={st.btnGlaven} onClick={pusni}>
              ▶ Пусни снимките от обекта
            </button>
            <p className={st.sledvashta}>
              <b>Следващата стъпка:</b> петък, 18.12, в 12:00, с Теодор Стоев и колежката ти.
            </p>
          </div>
          <div className={dk.kolona}>
            <DemoDiorama tema="remont" ton="svetlo" kade="desktop" />
            <figure className={st.mini} aria-label="Пример за подредена седмица">
            <div className={st.registar} aria-hidden="true" />
            <p className={st.miniZ}>
              <b>Ремонти · седмицата 16–20.12</b>
              <span className={st.miniGotovo}>готово ✓</span>
            </p>
            <ul className={st.miniSloti}>
              {sloti.map((p) => (
                <li key={p.id} className={p.tip === "storie" ? st.miniStorie : undefined}>
                  <Kadar scena={snimka(p.snimka).scena} biznes="remonti" format={p.tip === "storie" ? "storie" : "kvadrat"} />
                  <small>{p.den.split(" ")[0]}</small>
                </li>
              ))}
            </ul>
            <figcaption className={st.miniPodpis}>3 поста и 2 сторита от една папка · примерни снимки · 🤖 AI текст, одобрен от теб</figcaption>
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

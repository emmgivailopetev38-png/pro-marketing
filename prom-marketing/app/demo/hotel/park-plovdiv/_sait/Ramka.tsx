import Image from "next/image";
import pk from "../park.module.css";
import st from "./ramka.module.css";
import { KONTAKT } from "../danni";
import { SNIMKA } from "./sait-danni";

/* Гласът на ProMarketing около демото: горната лента, началото, „Това чухме“, краят и подписът. */

export function GornaLenta() {
  return (
    <nav className={st.lenta} aria-label="Части на страницата">
      <p className={st.lentaZa}>За Ваня · Парк Хотел Пловдив</p>
      <ul className={st.lentaKotvi}>
        <li>
          <a href="#sait">Сайтът</a>
        </li>
        <li>
          <a href="#ai">AI на компютъра</a>
        </li>
        <li>
          <a href="#predlozhenie">Предложението</a>
        </li>
      </ul>
    </nav>
  );
}

export function KartaZayavka({ malka = false }: { malka?: boolean }) {
  return (
    <figure className={malka ? st.rezultatMalak : st.rezultat}>
      <Image
        src={SNIMKA("puldin-kino-2")}
        alt="Зала Пълдин, подредена като киносалон"
        fill
        sizes={malka ? "(max-width: 700px) 92vw, 420px" : "(max-width: 900px) 92vw, 520px"}
        className={st.rezultatSnimka}
        priority={!malka}
      />
      <figcaption className={st.rezultatKarta}>
        <span className={st.rezultatZagl}>Заявка: зала Пълдин ✓</span>
        <span className={st.rezultatRed}>Киносалон · 45 гости · проектор и кафе-пауза</span>
        <span className={pk.primerno}>примерно</span>
      </figcaption>
    </figure>
  );
}

export function Nachalo({ vlez, kamAi }: { vlez: () => void; kamAi: () => void }) {
  return (
    <header id="nachalo" className={st.nachalo}>
      <div className={st.obvivka}>
        <div className={st.nachaloMrezha}>
          <div className={st.nachaloTekst}>
            <h1 className={st.h1}>Гостите запазват зала и поръчват обяд от новия сайт. Екипът Ви праща офертите и отговорите с AI.</h1>
            <p className={st.podzaglavie}>
              Днес говорихте с Ивайло Петев от ProMarketing. Тук е демото на новия сайт, какво ще
              върши AI на компютрите на екипа и предложението с цените.
            </p>
            <div className={st.nachaloButoni}>
              <button type="button" className={`${pk.btn} ${pk.btnMesing}`} onClick={vlez}>
                ▶ Влезте в зала Пълдин
              </button>
              <button type="button" className={`${pk.btn} ${pk.btnSvetal}`} onClick={kamAi}>
                ▶ Вижте какво ще върши AI
              </button>
            </div>
          </div>
          <KartaZayavka />
        </div>
        <p className={st.sledvashta}>
          <b>Следващата стъпка:</b> кажете „да“ на Ивайло и започваме.
        </p>
      </div>
    </header>
  );
}

const CHUHME = [
  "Нов сайт с 3D залите: гостът влиза вътре и сам изпраща заявката за залата.",
  "Менюто на ресторанта с цените и поръчка направо от сайта.",
  "Да видите какво реално ще върши AI на компютрите на рецепцията и офиса.",
  "AI рецепция, която отговаря на телефона и на сайта.",
];

export function Chuhme() {
  return (
    <section className={st.chuhme} aria-labelledby="chuhme-z">
      <div className={st.obvivka}>
        <h2 id="chuhme-z" className={st.h2}>
          Това чухме от Вас
        </h2>
        <ul className={st.chuhmeSpisak}>
          {CHUHME.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function Krai({ vlez }: { vlez: () => void }) {
  return (
    <section className={st.krai} aria-labelledby="krai-z">
      <div className={`${st.obvivka} ${st.kraiMrezha}`}>
        <KartaZayavka malka />
        <div>
          <h2 id="krai-z" className={st.kraiZagl}>
            Следващата стъпка: кажете „да“ на Ивайло и започваме.
          </h2>
          <div className={st.kraiButoni}>
            <a className={`${pk.btn} ${pk.btnMesing}`} href={KONTAKT.viber}>
              💬 Пишете на Ивайло във Viber
            </a>
            <a className={`${pk.btn} ${pk.btnSvetal}`} href={KONTAKT.tel}>
              📞 Обадете се: {KONTAKT.telefon}
            </a>
            <button type="button" className={`${pk.btn} ${pk.btnSvetal}`} onClick={vlez}>
              ⟲ Влезте пак в залата
            </button>
          </div>
          <p className={st.kraiPodpis}>
            {KONTAKT.ime}, {KONTAKT.telefon}
          </p>
        </div>
      </div>
    </section>
  );
}

export function DolnaLenta() {
  return (
    <footer className={st.dolna}>
      <div className={st.obvivka}>
        <p>ProMarketing · AI автоматизации за фирми · 🌐 petevai.com · promarketing.pw</p>
        <p className={st.dolnaMalko}>
          Демо. Разговорът с AI рецепцията е истински AI агент. Заявките, поръчките и номерата в сайта са симулация.
        </p>
      </div>
    </footer>
  );
}

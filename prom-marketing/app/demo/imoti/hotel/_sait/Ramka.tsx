import Image from "next/image";
import pk from "../hotel.module.css";
import st from "./ramka.module.css";
import { KONTAKT } from "../danni";
import { SNIMKA } from "./sait-danni";

/* Гласът на ProMarketing около демото: горната лента, началото, „Какво получава хотелът“, краят и подписът. */

export function GornaLenta() {
  return (
    <nav className={st.lenta} aria-label="Части на страницата">
      <p className={st.lentaZa}>
        <a href="/demo/imoti" className={st.nazad}>← Всички демота</a> · Хотел (примерен)
      </p>
      <ul className={st.lentaKotvi}>
        <li>
          <a href="#sait">Сайтът</a>
        </li>
        <li>
          <a href="#ai">AI на компютъра</a>
        </li>
        <li>
          <a href="#recepcia">AI рецепция</a>
        </li>
      </ul>
    </nav>
  );
}

export function KartaZayavka({ malka = false }: { malka?: boolean }) {
  return (
    <figure className={malka ? st.rezultatMalak : st.rezultat}>
      <Image
        src={SNIMKA("evropa-kino-2")}
        alt="Зала Европа, подредена като киносалон"
        fill
        sizes={malka ? "(max-width: 700px) 92vw, 420px" : "(max-width: 900px) 92vw, 520px"}
        className={st.rezultatSnimka}
        priority={!malka}
      />
      <figcaption className={st.rezultatKarta}>
        <span className={st.rezultatZagl}>Заявка: зала Европа ✓</span>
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
            <h1 className={st.h1}>Гостите запазват зала и поръчват обяд от сайта. Екипът праща офертите и отговорите с AI.</h1>
            <p className={st.podzaglavie}>
              Ето как изглежда при хотел като Вашия: новият сайт с 3D залите, какво върши AI на
              компютрите на екипа и AI рецепцията. Хотелът и цените са примерни.
            </p>
            <div className={st.nachaloButoni}>
              <button type="button" className={`${pk.btn} ${pk.btnMesing}`} onClick={vlez}>
                ▶ Влезте в зала Европа
              </button>
              <button type="button" className={`${pk.btn} ${pk.btnSvetal}`} onClick={kamAi}>
                ▶ Вижте какво ще върши AI
              </button>
            </div>
          </div>
          <KartaZayavka />
        </div>
        <p className={st.sledvashta}>
          <b>Следващата стъпка:</b> разговор с Ивайло, да го видим с Вашия хотел.
        </p>
      </div>
    </header>
  );
}

const CHUHME = [
  "Нов сайт с 3D залите: гостът влиза вътре и сам изпраща заявката за залата.",
  "Менюто на ресторанта с цените и поръчка направо от сайта.",
  "AI на компютрите на рецепцията и офиса: имейли, оферти, отзиви, отчети.",
  "AI рецепция, която отговаря на телефона и на сайта.",
];

export function Chuhme() {
  return (
    <section className={st.chuhme} aria-labelledby="chuhme-z">
      <div className={st.obvivka}>
        <h2 id="chuhme-z" className={st.h2}>
          Какво получава хотелът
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
            Искате го за Вашия хотел?
          </h2>
          <div className={st.kraiButoni}>
            <a className={`${pk.btn} ${pk.btnMesing}`} href={KONTAKT.viber}>
              💬 Пишете на Ивайло във Viber
            </a>
            <a className={`${pk.btn} ${pk.btnSvetal}`} href={KONTAKT.tel}>
              📞 Обадете се: {KONTAKT.telefon}
            </a>
            <a className={`${pk.btn} ${pk.btnSvetal}`} href="https://promarketing.pw/sreshta">
              📅 Запишете час за разговор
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
          Демо. Хотелът, снимките, хората и цените са примерни. Заявките, поръчките и разговорът са симулация.
        </p>
      </div>
    </footer>
  );
}

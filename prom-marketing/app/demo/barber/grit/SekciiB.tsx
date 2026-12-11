"use client";

import Link from "next/link";
import { OtchetTyalo, STAPKI_OTCHET } from "./EkranOtchet";
import type { Grit } from "./useGrit";
import ss from "./sekcii.module.css";

/* „По принцип я правим за 3 дни“, голямата карта към обучението,
   въпросите, краят с повторен отчет и бутоните към Ивайло. */

const DNI3 = [
  { n: 1, z: "Връзваме", t: "Instagram, Viber, сайта и записването. Дали Fresha остава както е, проверяваме още в първия ден." },
  { n: 2, z: "AI учи GRIT", t: "Услугите, цените, майсторите и правилата на GRIT. Кога предава на човек също се записва." },
  { n: 3, z: "Тест и пускане", t: "Тест с теб и мениджърите, после пускане." },
];

export function TriDni() {
  return (
    <section className={`${ss.sekcia} ${ss.chervena}`} aria-labelledby="dni-z">
      <h2 id="dni-z" className={ss.h2}>
        По принцип я правим <b>за 3 дни</b>
      </h2>
      <ol className={ss.dni}>
        {DNI3.map((d) => (
          <li key={d.n}>
            <span className={ss.dniNomer} aria-hidden="true">
              {d.n}
            </span>
            <div>
              <p className={ss.dniDen}>Ден {d.n}</p>
              <h3>{d.z}</h3>
              <p>{d.t}</p>
            </div>
          </li>
        ))}
      </ol>
      <p className={ss.belezhkaSvetla}>Това е обичайният срок за система като тази. За GRIT го потвърждаваме след разговора.</p>
    </section>
  );
}

export function KartaObuchenie() {
  return (
    <section className={ss.sekcia} aria-label="Обучението по AI">
      <Link href="/demo/barber/grit/obuchenie" className={ss.golyamaKarta}>
        <span className={ss.golyamaKartaZ}>🎓 Обучението по AI · 2 месеца · 1 000 € без ДДС →</span>
        <span className={ss.golyamaKartaT}>Какво ще научиш, седмица по седмица, и какво ще излиза готово в GRIT.</span>
      </Link>
      <p className={ss.cenaBelezhka}>Цената е за обучението. Системата от демото е отделно и я правим, ако решиш.</p>
    </section>
  );
}

const VAPROSI = [
  ["Махаме ли Fresha?", "Не е задължително. Как точно се връзва записването, проверяваме в първия ден."],
  ["Ще звучи ли като робот?", "AI казва още в първото изречение, че е AI. Говори кратко, с думите на GRIT, и предава на човек, когато не е сигурен."],
  ["А ако клиентът се ядоса?", "AI не спори с него. Предава разговора на салона и мениджърът го вижда на първо място."],
  ["Кой вижда данните?", "Хората, на които ти дадеш достъп. Какво се пази и за колко време, решаваме заедно преди пускането."],
  ["Трябва ли майсторите да учат нещо?", "Майсторът гледа графика си и картона на клиента. Друго не му трябва."],
  ["Ще работи ли при 2 салона и 7 майстори?", "Демото е точно с тях и с услугите от сайта на GRIT. Какво е различно при вас, слагаме в Ден 2."],
  ["Мога ли сам да го променям?", "Да, след обучението."],
  ["Колко струва системата?", "Цената е за обучението. Системата е отделно и за нея говорим, когато се чуем."],
];

export function Vaprosi() {
  return (
    <section className={`${ss.sekcia} ${ss.hartiena}`} aria-labelledby="vap-z">
      <h2 id="vap-z" className={ss.h2}>
        Въпроси, които <b>идват първи</b>
      </h2>
      <div className={ss.vaprosi}>
        {VAPROSI.map(([q, a]) => (
          <details key={q} className={ss.vapros}>
            <summary>{q}</summary>
            <p>{a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

export function Kraj({ g, otnachalo }: { g: Grit; otnachalo: () => void }) {
  return (
    <section className={`${ss.sekcia} ${ss.kraj}`} aria-labelledby="kraj-z">
      <h2 id="kraj-z" className={ss.h2}>
        Така започва <b>денът ти</b>
      </h2>
      <p className={ss.uvodSekcia}>В 8:00 отчетът е готов. Числата са примерни и се събират от същата система, която току-що мина.</p>
      <OtchetTyalo g={g} n={STAPKI_OTCHET} />
      <div className={ss.butoni}>
        <a className={ss.btnGolyam} href="https://promarketing.pw/sreshta">
          📅 Запиши 45 минути с Ивайло
        </a>
        <a className={ss.btnVtori} href="tel:+359877399963">
          📞 Обади се на Ивайло
        </a>
        <a className={ss.btnVtori} href="viber://chat?number=%2B359877399963">
          💬 Пиши на Ивайло във Viber
        </a>
        <button type="button" className={ss.btnTih} onClick={otnachalo}>
          ⟲ Пусни отначало
        </button>
      </div>
      <p className={ss.podpis}>Ивайло Петев · +359 877 399 963</p>
    </section>
  );
}

export function Dolna() {
  return (
    <footer className={ss.dolna}>
      <p>ProMarketing · AI автоматизации за фирми · 🌐 petevai.com · promarketing.pw</p>
    </footer>
  );
}

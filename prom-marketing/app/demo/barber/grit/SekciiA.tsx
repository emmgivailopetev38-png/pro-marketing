import ss from "./sekcii.module.css";

/* Секциите над и под демото: „Това чухме от теб“, „Накратко“,
   „Какво правят най-добрите в света“, „Днес и с GRIT OS“. */

export function Chuhme() {
  return (
    <section className={`${ss.sekcia} ${ss.hartiena}`} aria-labelledby="chuhme-z">
      <h2 id="chuhme-z" className={ss.h2}>
        Това чухме <b>от теб</b>
      </h2>
      <ul className={ss.chuhmeSpisak}>
        <li>Искаш обучение по AI.</li>
        <li>Искаш да можеш сам. Около теб има приятел, който вече работи с Claude Code.</li>
        <li>Искаш да видиш какво още може AI в барбършопа.</li>
        <li>Обучението е 2 месеца.</li>
        <li>1 000 € без ДДС е цената само за обучението.</li>
      </ul>
      <p className={ss.belezhka}>Клиентите, числата и съобщенията в системата по-долу са примерни. В нея влизат твоите.</p>
    </section>
  );
}

const ROLI = [
  { kdo: "Ти", ikona: "👑", tekst: "Сутрешния отчет в 8:00 и Академията на едно място." },
  { kdo: "Мениджърите", ikona: "🗂", tekst: "Графика на двата салона, листа за изчакване и отзивите с готови чернови." },
  { kdo: "Майсторите", ikona: "💈", tekst: "Своя график и картон на клиента с бележки, история и продукт." },
  { kdo: "Клиентите", ikona: "🤝", tekst: "Отговор на всяко съобщение и напомняне преди часа." },
];

export function Nakratko() {
  return (
    <section id="nakratko" className={`${ss.sekcia} ${ss.hartiena}`} aria-labelledby="nakratko-z">
      <h2 id="nakratko-z" className={ss.h2}>
        Накратко: какво <b>получаваш</b>
      </h2>
      <div className={ss.roli}>
        {ROLI.map((r) => (
          <article key={r.kdo} className={ss.rolya}>
            <p className={ss.rolyaIkona} aria-hidden="true">{r.ikona}</p>
            <h3>{r.kdo}</h3>
            <p>{r.tekst}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

const NAJDOBRITE = [
  {
    ime: "Squire",
    koi: "САЩ, софтуер за барбършопове",
    fakt: "В отчета си за 2026 пишат, че около 48 % от клиентите идват само веднъж. Решението им е напомняне по цикъла на подстригване на всеки клиент.",
    izvor: "Squire, отчет 2026 · по техни данни",
    grit: "Връщане на клиенти: напомняне по цикъла на всеки клиент, с майстора и свободен час.",
  },
  {
    ime: "Zenoti",
    koi: "софтуер за салони и спа",
    fakt: "Членствата в барбършопите са растели с 20 % през 2025.",
    izvor: "Zenoti, отчет 2026 · по техни данни",
    grit: "GRIT Клуб: месечен абонамент за редовните. Цената я решаваш ти.",
  },
  {
    ime: "Booksy",
    koi: "приложение за записване в салони",
    fakt: "Около половината редовни клиенти са спокойни да говорят с AI рецепционист.",
    izvor: "Booksy, тяхно проучване · по техни данни",
    grit: "AI рецепционист 24/7. В първото си изречение казва, че е AI, и предава на човек, когато не е сигурен.",
  },
  {
    ime: "Schorem Haarsnijder",
    koi: "Ротердам",
    fakt: "Световно известен барбършоп с култура и марка. Сред първите със собствена линия продукти.",
    izvor: "публичното представяне на Schorem",
    grit: "Картонът помни продукта на всеки клиент, а Съдържанието превръща работата на майсторите в календар за Instagram.",
  },
  {
    ime: "Pall Mall Barbers",
    koi: "Лондон",
    fakt: "Награда LUXlife „Best Barbershop 2026 – London“.",
    izvor: "LUXlife, обявената награда",
    grit: "Отзиви: молба след всяко посещение и AI чернова на отговор, без да се филтрират само доволните.",
  },
];

const PRAKTIKI = [
  "Записване при конкретен майстор с портфолио",
  "Депозит срещу неявяване",
  "Членство или абонамент",
  "Лист за изчакване",
  "AI отговори 24/7",
  "Молба за отзив след всяко посещение",
  "Връщане на клиенти, които не са идвали отдавна",
];

export function Najdobrite() {
  return (
    <section className={`${ss.sekcia} ${ss.tumna}`} aria-labelledby="naj-z">
      <h2 id="naj-z" className={ss.h2}>
        Какво правят най-добрите <b>в света</b>
      </h2>
      <p className={ss.uvodSekcia}>Числата са на самите компании, затова пише „по техни данни“. Под всяка карта е това, което е в GRIT OS.</p>
      <div className={ss.najKarti}>
        {NAJDOBRITE.map((n) => (
          <article key={n.ime} className={ss.najKarta}>
            <h3>
              {n.ime} <small>{n.koi}</small>
            </h3>
            <p>{n.fakt}</p>
            <p className={ss.izvor}>Източник: {n.izvor}</p>
            <p className={ss.vGrit}>
              <b>В GRIT OS това е:</b> {n.grit}
            </p>
          </article>
        ))}
      </div>
      <h3 className={ss.podZ}>Какво се повтаря при добрите барбършопове</h3>
      <ul className={ss.praktiki}>
        {PRAKTIKI.map((p) => (
          <li key={p}>✓ {p}</li>
        ))}
      </ul>
    </section>
  );
}

const REDOVE = [
  ["Съобщение в Instagram вечерта чака до сутринта.", "AI отговаря за секунди и записва часа 🤖."],
  ["Отказан час остава празен стол.", "AI пише на първия в листа за изчакване и часът се пълни 🤖."],
  ["Клиент, който не е идвал отдавна, просто изчезва.", "Получава лично напомняне по цикъла си, с майстора и свободен час."],
  ["Неявилият се оставя празен час.", "Напомняне 24 ч и 2 ч преди, потвърждение с едно натискане."],
  ["Отзиви идват от случайни клиенти.", "Молба след всяко посещение и AI чернова на отговор 🤖."],
  ["Сутринта броиш по бележки и екрани.", "В 8:00 отчетът за вчера е готов, по салони."],
];

export function DnesSGrit() {
  return (
    <section className={`${ss.sekcia} ${ss.hartiena}`} aria-labelledby="dnes-z">
      <h2 id="dnes-z" className={ss.h2}>
        Днес и <b>с GRIT OS</b>
      </h2>
      <div className={ss.dnesTablica}>
        <p className={ss.dnesZ}>Често днес</p>
        <p className={`${ss.dnesZ} ${ss.dnesZGrit}`}>С GRIT OS</p>
        {REDOVE.map(([a, b]) => (
          <div key={a} className={ss.dnesRed}>
            <p>{a}</p>
            <p className={ss.dnesGrit}>{b}</p>
          </div>
        ))}
      </div>
      <p className={ss.belezhka}>Лявата колона описва често срещаната картина в барбършоповете. При теб може да е различно и ще го видим в първия ден.</p>
    </section>
  );
}

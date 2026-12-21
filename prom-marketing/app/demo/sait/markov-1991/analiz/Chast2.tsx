/* eslint-disable @next/next/no-img-element -- снимките са оптимизирани предварително */
import Link from "next/link";
import st from "./analiz.module.css";
import { CENI, KONKURENTI, MARKOV, SVETOVNI, type Da, type Konkurent } from "./konkurenti";

const IMG = "/demo/markov-1991";
const KONCEPCIA = "/demo/sait/markov-1991";

function Znak({ v }: { v: Da }) {
  if (v === "da") return <span className={st.da}>✓<span className={st.sr}> да</span></span>;
  if (v === "nn") return <span className={st.nn}>?<span className={st.sr}> не намерихме на сайта</span></span>;
  if (v === "chast") return <span className={st.chast}>~<span className={st.sr}> частично</span></span>;
  return <span className={st.ne}>–<span className={st.sr}> не</span></span>;
}

const KOLONI: { k: keyof Konkurent; ime: string }[] = [
  { k: "online", ime: "Онлайн поръчка" },
  { k: "dostavkaBg", ime: "Доставка до цяла България" },
  { k: "otzivi", ime: "Отзиви на сайта" },
  { k: "paketi", ime: "Пакети и кутии" },
  { k: "promo", ime: "Промоции" },
  { k: "abonament", ime: "Абонамент" },
];

const SILNI = ["bozmov", "nekov", "kolbasa100", "dospat"];

const NOMER1 = [
  "Единствените, които събират цех, месарница, пекарна и каравани по пътя Видин – София. Никой от 10-те не показва каравани или хляб от пещ на дърва.",
  "Истинският Google рейтинг на сайта. От 10-те прегледани никой не го показва.",
  "Кутии и подаръци в Северозапада. От 10-те прегледани само 100 Колбаса има постоянни пакети (Стара Загора); ViVenda има сезонни кутии за Коледа.",
  "Онлайн магазин от Северозапада с доставка до цяла България. Неков е без цени и количка, а Бозмов доставя онлайн само в Русе.",
  "Видео и история от мястото: пещта, цехът, караваната. От 10-те никой не показва видео на началната.",
];

export function Konkurencia() {
  const vsichki = [MARKOV, ...KONKURENTI];
  return (
    <section className={`${st.sek} ${st.tamna}`} aria-labelledby="kon-h">
      <div className={st.vatre}>
        <h2 id="kon-h" className={st.h2}>Кой какво има</h2>
        <p className={st.vavod}>10 месарници и производители в България, прегледани на 16.12.2026. Рейтингите им в Google не намерихме, затова тук ги няма.</p>
        <div className={st.tablicaRamka} tabIndex={0} role="region" aria-label="Таблица: кой какво има, плъзни настрани">
          <table className={st.tablica}>
            <caption className={st.sr}>Сравнение на сайтовете: ✓ да, ~ частично, – не, ? не намерихме на сайта</caption>
            <thead>
              <tr>
                <th scope="col">Сайт</th>
                {KOLONI.map((k) => (
                  <th key={k.k} scope="col">{k.ime}</th>
                ))}
                <th scope="col">Зарежда за</th>
              </tr>
            </thead>
            <tbody>
              {vsichki.map((c) => (
                <tr key={c.slug} className={c.slug === "markov" ? st.redMarkov : undefined}>
                  <th scope="row">
                    <a href={c.url} target="_blank" rel="noopener noreferrer">{c.ime}</a>
                    <small>{c.kade}</small>
                  </th>
                  {KOLONI.map((k) => (
                    <td key={k.k}><Znak v={c[k.k] as Da} /></td>
                  ))}
                  <td className={st.sek2}>{c.sek.toLocaleString("bg-BG")} с</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className={st.malkoSvetlo}>Времената в таблицата са от едно и също мерене на всички сайтове, 16.12.2026. ✓ да · ~ частично · – не · ? не намерихме на сайта.</p>

        <h3 className={st.h3}>Най-силните около вас</h3>
        <ul className={st.silni}>
          {KONKURENTI.filter((k) => SILNI.includes(k.slug)).map((k) => (
            <li key={k.slug}>
              <img src={`${IMG}/k-${k.slug}.webp`} alt={`Началната страница на ${k.ime} на телефон`} width={300} height={500} loading="lazy" />
              <div>
                <h4>{k.ime}</h4>
                <p>{k.silno}</p>
                <a href={k.url} target="_blank" rel="noopener noreferrer" className={st.link}>{k.url.replace(/^https?:\/\//, "").replace(/\/$/, "")}</a>
              </div>
            </li>
          ))}
        </ul>

        <h3 className={st.h3}>Цени за ориентир</h3>
        <div className={st.ceni}>
          {CENI.map((c) => (
            <div key={c.produkt} className={st.cenaKarta}>
              <p className={st.cenaProdukt}>{c.produkt}</p>
              {c.redove.map((r) => (
                <p key={r.ime} className={st.cenaRed}>
                  <span>
                    {r.ime}
                    {r.belezhka && <small>{r.belezhka}</small>}
                  </span>
                  <b>{r.cena}</b>
                </p>
              ))}
            </div>
          ))}
        </div>
        <p className={st.malkoSvetlo}>Само продукти с ясна единица. Рецептите се различават, затова сравнението е за ориентир. Курс 1,95583 лв. за 1 €.</p>

        <h3 className={st.h3}>Къде Марков 1991 може да е първи</h3>
        <ul className={st.nomer1}>
          {NOMER1.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function Svetovni() {
  return (
    <section className={st.sek} aria-labelledby="sv-h">
      <div className={st.vatre}>
        <h2 id="sv-h" className={st.h2}>Какво взимаме от най-добрите в света</h2>
        <p className={st.vavod}>8 месарници от САЩ, Великобритания и Испания, които продават месо онлайн с години. Взехме по едно нещо от всяка.</p>
        <ul className={st.svetovni}>
          {SVETOVNI.map((s) => (
            <li key={s.ime}>
              <p className={st.svIme}>
                <a href={s.url} target="_blank" rel="noopener noreferrer">{s.ime}</a> <small>{s.darzhava}</small>
              </p>
              <p>{s.vzimame}</p>
              <Link href={`${KONCEPCIA}${s.kade}`} className={st.link}>Виж го в концепцията</Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

const AI = [
  { z: "💬 Чат асистент", t: "Отговаря денонощно за продукти, цени, доставка и караваните. Добавя кутия в количката и прехвърля сложното на Мирослав.", kade: "#vitrina" },
  { z: "📞 AI телефон", t: "Вдига и в 22:00, приема поръчката, предлага кутия и праща потвърждение във Viber.", kade: "#telefon" },
  { z: "🏷 Промо на седмицата", t: "Сам избира продукт за промоция и го слага в сайта, Viber и Facebook.", kade: "#kutii" },
  { z: "🛒 Препоръки в количката", t: "Предлага какво да добави човек, за да стигне безплатната доставка.", kade: "#vitrina" },
  { z: "⭐ Отговори на отзивите", t: "Всяка сутрин готви чернова на отговор за всеки нов отзив в Google.", kade: "#otzivi" },
  { z: "📲 Известия във Viber", t: "Поръчката е приета, претеглена и тръгва. Клиентът знае всичко, без да звъни.", kade: "#vitrina" },
];

export function KadeAi() {
  return (
    <section className={`${st.sek} ${st.tamna}`} aria-labelledby="ai-h">
      <div className={st.vatre}>
        <h2 id="ai-h" className={st.h2}>Къде е AI в новия сайт</h2>
        <p className={st.vavod}>В концепцията натисни „👁 Покажи AI функциите“ най-горе и ще светнат точно тези 6 места. Всеки AI отговор казва, че е AI.</p>
        <ul className={st.aiSpisak}>
          {AI.map((a) => (
            <li key={a.z}>
              <h3>{a.z}</h3>
              <p>{a.t}</p>
              <Link href={`${KONCEPCIA}${a.kade}`} className={st.link}>Виж го</Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

const NOVO = [
  { z: "Влизаш в месарницата", t: "Вратата се отваря и си вътре, пред тезгяха.", kade: "" },
  { z: "Витрина с цените", t: "6 рафта, всяка цена в евро, количка с лента до безплатната доставка.", kade: "#vitrina" },
  { z: "Кутиите на Марков", t: "Коледна, за скара, Северозапад, за фризера и за проба. Капакът се отваря в 3D.", kade: "#kutii" },
  { z: "Отзивите от Google", t: "234 отзива с филтри по теми и снимки от Google.", kade: "#otzivi" },
  { z: "Карта на пътя", t: "Видин – София в 3D, 4 обекта и „Отворено сега“.", kade: "#obekti" },
  { z: "Караваните и ишлемето", t: "Покана за празник с една форма и сметка за ишлеме по вашите цени.", kade: "#karavani" },
];

export function NoviyatSait() {
  return (
    <section className={st.sek} aria-labelledby="novo-h">
      <div className={st.vatre}>
        <h2 id="novo-h" className={st.h2}>Какво носи новият сайт</h2>
        <ul className={st.novo}>
          {NOVO.map((n) => (
            <li key={n.z}>
              <Link href={`${KONCEPCIA}${n.kade}`}>
                <h3>{n.z}</h3>
                <p>{n.t}</p>
              </Link>
            </li>
          ))}
        </ul>
        <Link className={st.btn} href={KONCEPCIA}>
          Отвори концепцията
        </Link>
      </div>
    </section>
  );
}

export function PoKasno() {
  return (
    <section className={`${st.sek} ${st.tamna}`} aria-labelledby="pk-h">
      <div className={st.vatre}>
        <h2 id="pk-h" className={st.h2}>След това</h2>
        <ul className={st.poKasno}>
          <li>Промо цените всяка седмица излизат сами на сайта, във Viber и във Facebook.</li>
          <li>Всяка сутрин получаваш черновите на отговорите за новите отзиви в Google. Одобряваш ги с едно натискане.</li>
          <li>Ако имаш системи в офиса, складова програма или фактури, ги управляваш с едно гласово съобщение.</li>
        </ul>
      </div>
    </section>
  );
}

export function Dolu() {
  return (
    <footer className={st.dolu}>
      <img src={`${IMG}/logo-svetlo.webp`} alt="Логото на Марков 1991, светлият вариант" width={240} height={240} loading="lazy" className={st.logoSvetlo} />
      <p>
        <b>ProMarketing</b> · AI автоматизации за фирми · 🌐 petevai.com · promarketing.pw
      </p>
      <p className={st.malko}>Източници: markov1991.com, Google Карти и Facebook страницата на Марков 1991, сайтовете на конкурентите. Всичко е проверено на 16.12.2026.</p>
    </footer>
  );
}

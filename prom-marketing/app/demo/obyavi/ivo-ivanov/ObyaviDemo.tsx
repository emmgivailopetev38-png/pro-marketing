"use client";

import {
  Fragment,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from "react";
import st from "./obyavi.module.css";

/* Целият текст е от tekst-lending.md, дума по дума. Нищо не се добавя тук:
   нито числа, нито обещания. „[твоят телефон]“ е нарочно място за телефона. */

const TEL = "[твоят телефон]";
const MEET = "https://meet.google.com/vjg-knvv-oeq";
const TEO_TEL = "+359878555890";
// U+FE0E: ▶ да остане знак, а не емоджи (iPhone го рисува като синьо квадратче).
const PLAY = "▶︎";

type Rezhim = "imot" | "kola";
type Variant = { ime: string; pod?: string; redove: string[] };
type Danni = {
  pole: string;
  etiket: string;
  fakti: string[];
  snimki: number;
  cena: string;
  varianti: Variant[];
  grupi: string[];
};

const DANNI: Record<Rezhim, Danni> = {
  imot: {
    pole: "imot.bg · линкът към обявата ти",
    etiket: "Имот (пример)",
    fakti: ["Тристаен апартамент", "92 м²", "3-ти от 6 етажа", "тухла", "98 000 €", "8 снимки"],
    snimki: 8,
    cena: "98 000 €",
    varianti: [
      {
        ime: "Вариант 1",
        redove: [
          "🏠 Тристаен с два балкона, 92 м², 3-ти етаж в тухлена сграда",
          "Светъл, с южно изложение, готов за нанасяне. Цена 98 000 €.",
          "Документите ги подготвя фирмата, ние водим сделката до нотариуса.",
          `📞 Обади се за оглед: ${TEL}`,
        ],
      },
      {
        ime: "Вариант 2",
        pod: "кратък",
        redove: [
          "98 000 € · тристаен, 92 м², два балкона, тухла. Готов за нанасяне.",
          `Оглед всеки ден, само се обади: ${TEL}`,
        ],
      },
      {
        ime: "Вариант 3",
        pod: "въпрос",
        redove: [
          "Търсиш тристаен до 100 000 €? Този е 92 м², с два балкона и южно изложение.",
          `📞 ${TEL}`,
        ],
      },
    ],
    grupi: [
      "Имоти · продажба и наем",
      "Апартаменти директно от собственик",
      "Купувам / продавам имот",
      "Къщи и парцели",
      "Имоти под наем",
      "Жилища в центъра",
      "Нови сгради и ново строителство",
      "Имоти за инвестиция",
      "Гаражи и паркоместа",
      "Обяви за имоти без посредник",
    ],
  },
  kola: {
    pole: "mobile.bg · линкът към обявата ти",
    etiket: "Кола (пример)",
    fakti: ["VW Passat 2.0 TDI", "2017", "168 000 км", "автомат", "14 900 €", "10 снимки"],
    snimki: 10,
    cena: "14 900 €",
    varianti: [
      {
        ime: "Вариант 1",
        redove: [
          "🚗 VW Passat 2.0 TDI, 2017, 168 000 км, автомат",
          "Обслужен, с история. Цена 14 900 €.",
          `📞 Обади се за оглед и тест: ${TEL}`,
        ],
      },
    ],
    grupi: [
      "Коли втора ръка",
      "Автомобили купува/продава",
      "Пазар за коли",
      "Дизелови коли",
      "Семейни коли",
      "Коли до 15 000 €",
      "Авто обяви",
      "Коли с история",
      "Бартер на коли",
      "Коли от собственик",
    ],
  },
};

type Saobshtenie = { vid: "vhod"; ot: string; tekst: string } | { vid: "otgovor"; tekst: string; goreshto?: boolean };

function chatZa(cena: string): Saobshtenie[] {
  return [
    { vid: "vhod", ot: "Коментар, Мария", tekst: "Цена?" },
    { vid: "otgovor", tekst: `Здравейте, ${cena}. За оглед се обадете на ${TEL}, ще ви кажем кога е удобно.` },
    { vid: "vhod", ot: "Съобщение, Петър", tekst: "Може ли оглед в събота сутрин?" },
    { vid: "otgovor", tekst: `Може, обадете се на ${TEL}, за да ви запишем час.`, goreshto: true },
    { vid: "vhod", ot: "Коментар, Георги", tekst: "Бартер с кола става ли?" },
    { vid: "otgovor", tekst: `Обсъждаме всичко по телефона: ${TEL}.` },
  ];
}

const N_GRUPI = 10;
const N_CHAT = 6;

// 09:04 и после през 4 до 7 минути, както е редът под списъка.
const VREMENA = (() => {
  const razliki = [0, 5, 4, 6, 7, 5, 4, 6, 5, 7];
  let m = 9 * 60 + 4;
  return razliki.map((r) => {
    m += r;
    return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
  });
})();

const TABLO: { ime: string; n: number; sled?: string }[] = [
  { ime: "Обяви качени днес", n: 30 },
  { ime: "Групи", n: 14 },
  { ime: "Отговорени коментари и съобщения", n: 9, sled: " от 9" },
  { ime: "Сериозни запитвания към теб", n: 2 },
  { ime: "Ръчна работа", n: 0, sled: " мин" },
];

const STAPKI = [
  "Даваш линк",
  "AI пише обявата",
  "Claude я качва по групите",
  "Отговаря на първите въпроси",
  "Виждаш всичко на едно място",
];

/* ───────── дребни помощници ───────── */

const MQ = "(prefers-reduced-motion: reduce)";

function useNamalenoDvizhenie(): boolean {
  return useSyncExternalStore(
    (izvestie) => {
      const m = window.matchMedia(MQ);
      m.addEventListener("change", izvestie);
      return () => m.removeEventListener("change", izvestie);
    },
    () => window.matchMedia(MQ).matches,
    () => false,
  );
}

function Tel() {
  return <span className={st.tel}>{TEL}</span>;
}

/** Слага „[твоят телефон]“ като чип навсякъде, където го има в реда. */
function sTelefon(tekst: string): ReactNode {
  const chasti = tekst.split(TEL);
  return chasti.map((ch, i) => (
    <Fragment key={i}>
      {ch}
      {i < chasti.length - 1 ? <Tel /> : null}
    </Fragment>
  ));
}

function skroliDo(id: string, plavno: boolean) {
  window.requestAnimationFrame(() => {
    document.getElementById(id)?.scrollIntoView({ behavior: plavno ? "smooth" : "auto", block: "start" });
  });
}

function Otmetka({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">
      <path d="M4.5 10.5l3.5 3.5 7.5-8" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Prevkluchvatel({ rezhim, smeni, malak }: { rezhim: Rezhim; smeni: (r: Rezhim) => void; malak?: boolean }) {
  return (
    <div className={`${st.prevk} ${malak ? st.prevkMalak : ""}`} role="group" aria-label="Пример">
      {(["imot", "kola"] as const).map((r) => (
        <button key={r} type="button" aria-pressed={rezhim === r} onClick={() => smeni(r)}>
          {r === "imot" ? "🏠 Имот" : "🚗 Кола"}
        </button>
      ))}
    </div>
  );
}

/* ───────── страницата ───────── */

export function ObyaviDemo() {
  const namaleno = useNamalenoDvizhenie();

  const kam = (id: string) => (e: MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    skroliDo(id, !namaleno);
  };

  return (
    <div className={st.koren}>
      {/* Под страницата (при „ластика“ на iPhone) да е светло, а не тъмният фон на /demo. */}
      <style>{"html,body{background:#f6f7f4;color-scheme:light}"}</style>

      <div className={st.gornaLenta}>
        <div className={st.obvivka}>
          <b>ProMarketing</b> · Демо и оферта, приготвени за Иво Иванов · 10.12.2026
        </div>
      </div>

      <main>
        {/* 1. Начало */}
        <header className={st.hero}>
          <div className={`${st.obvivka} ${st.heroMrezha}`}>
            <div>
              <p className={st.nadzaglavie}>За Иво · имоти и автомобили</p>
              <h1 className={st.h1}>30 обяви на ден във Facebook групите, без човек да седи по час над тях</h1>
              <p className={st.podzaglavie}>
                С Тео се чухте в четвъртък. Ето как ще изглежда при теб: Claude взима обявите ти от imot.bg и mobile.bg, качва ги в
                10–15-те групи, подновява ги през ден и отговаря на първите въпроси. Сериозните купувачи звънят директно на теб.
              </p>
              <div className={st.heroButoni}>
                <a href="#demo" onClick={kam("demo")} className={`${st.btn} ${st.btnGlaven}`}>
                  {PLAY} Пусни демото
                </a>
                <a href="#oferta" onClick={kam("oferta")} className={`${st.btn} ${st.btnVtori}`}>
                  Виж офертата
                </a>
              </div>
            </div>
            <aside className={st.sreshta} aria-label="Следващият ни разговор">
              <span className={st.sreshtaIkona} aria-hidden="true">
                <svg viewBox="0 0 24 24" width="26" height="26">
                  <rect x="3.5" y="5" width="17" height="15" rx="3" fill="none" stroke="currentColor" strokeWidth="1.8" />
                  <path d="M3.5 10h17M8 3v4M16 3v4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                </svg>
              </span>
              <div>
                <p className={st.sreshtaEtiket}>Следващият ни разговор:</p>
                <p className={st.sreshtaData}>понеделник, 14.12, 12:00</p>
                <p className={st.sreshtaLink}>същият линк в Google Meet</p>
              </div>
            </aside>
          </div>
        </header>

        {/* 2. Това чухме от теб */}
        <section className={st.sekcia} aria-labelledby="chuhme">
          <div className={st.obvivka}>
            <h2 id="chuhme" className={st.h2}>
              Това чухме от теб
            </h2>
            <dl className={st.chisla}>
              {[
                { ch: "~30", ed: "", t: "обяви за имотите" },
                { ch: "10–15", ed: "", t: "Facebook групи" },
                { ch: "~1", ed: " час", t: "на ден за качване" },
                { ch: "≈30", ed: " часа", t: "на месец само за това" },
              ].map((c) => (
                <div key={c.t} className={st.chislo}>
                  <dt className={st.chisloTekst}>{c.t}</dt>
                  <dd className={st.chisloGolyamo}>
                    {c.ch}
                    {c.ed ? <span className={st.chisloEdinica}>{c.ed}</span> : null}
                  </dd>
                </div>
              ))}
            </dl>
            <ul className={st.tochki}>
              <li>
                Имате фирма за недвижими имоти и автомобили. Имотите са в imot.bg (оттам отиват и в Bazar.bg), колите са в mobile.bg и
                cars.bg.
              </li>
              <li>Един човек качва обявите в групите всеки ден или през ден, защото там потъват бързо.</li>
              <li>Пак той отговаря на коментарите и съобщенията. Пресява ги и ти праща само сериозните.</li>
              <li>Сериозният купувач и без това звъни. Затова искаш телефонът ти да е направо в обявата.</li>
              <li>Искаш да е готово за новата година. През празниците институциите не работят и ще имаш време да го научиш.</li>
              <li>Искаш готова система и да разбираш как работи, за да я командваш сам.</li>
            </ul>
          </div>
        </section>

        {/* 3. Демото */}
        <Demo namaleno={namaleno} />

        {/* 4. Офертата */}
        <section id="oferta" className={st.sekcia} aria-labelledby="oferta-z">
          <div className={st.obvivka}>
            <h2 id="oferta-z" className={st.h2}>
              Офертата: цялостна инсталация и обучение
            </h2>
            <p className={st.sekciaPod}>Правим го ние, при теб, и те учим да го командваш.</p>

            <ol className={st.triKoloni}>
              <li className={st.kolona}>
                <h3 className={st.kolonaZ}>Проблемът</h3>
                <p>
                  Час на ден, 30 часа на месец, отиват в качване на едни и същи обяви. Човекът ти пресява коментари, вместо да звъни и да
                  води огледи.
                </p>
              </li>
              <li className={st.kolona}>
                <h3 className={st.kolonaZ}>Как го решаваме</h3>
                <p>Claude прави качването, подновяването и първите отговори всеки ден, по задачи, които ние настройваме на твоя компютър.</p>
              </li>
              <li className={`${st.kolona} ${st.kolonaPolza}`}>
                <h3 className={st.kolonaZ}>Ползата</h3>
                <p>
                  30-те часа се връщат при човека ти за огледи и продажби. Обявите стоят отгоре в групите всеки ден, а ти знаеш как работи
                  всичко.
                </p>
              </li>
            </ol>

            <div className={st.ofertaMrezha}>
              <div>
                <h3 className={st.h3}>Какво влиза</h3>
                <ul className={st.otmetki}>
                  {[
                    "Claude на твоя компютър, инсталиран и настроен от нас. Автоматичните задачи вървят всеки ден: качване в групите, подновяване, отговори.",
                    "Връзка с imot.bg, mobile.bg и cars.bg: даваш линк или нова обява, системата прави останалото.",
                    "AI текстове за всяка обява: заглавие, описание и 3 варианта за различните групи.",
                    "Снимките: изсветляване и изправяне. Кратко видео от снимките за всяка обява, с етикет за AI по правилата на ЕС.",
                    "Отговори на коментари и съобщения с цената и телефона ти. Сериозните ти идват като известие.",
                    "Твоята система: табло с обявите, групите и запитванията.",
                    "Видео уроци за всичко, което правим, да ги пуснеш, когато ти потрябват.",
                    "Обучение лично за теб и до 2 души от екипа ти.",
                  ].map((t) => (
                    <li key={t}>
                      <span className={st.otmetkaKrag} aria-hidden="true">
                        <Otmetka />
                      </span>
                      <span>{t}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className={st.cena} aria-label="Цената">
                <p className={st.cenaGlavna}>
                  <span className={st.cenaChislo}>3 900 €</span> <span className={st.cenaDds}>с ДДС</span>
                </p>
                <p className={st.cenaPod}>еднократно · цялата инсталация и обучението · 30–60 дни</p>
                <p className={st.chesten}>
                  Месечният абонамент за Claude е на твое име и го плащаш директно на тях. С него вървят задачите всеки ден. Компютърът, на
                  който работи, трябва да е включен в часовете за качване.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 5. Как върви + 6. Въпроси */}
        <section className={st.sekcia} aria-label="Как върви и въпроси">
          <div className={`${st.obvivka} ${st.dveKoloni}`}>
            <div>
              <h2 className={st.h2}>Как върви</h2>
              <ol className={st.vreme}>
                {[
                  ["Понеделник, 14.12, 12:00", "минаваме офертата с Тео и отговаряме на всичко."],
                  [
                    "Първата седмица",
                    "инсталираме Claude при теб и пускаме качването в групите. Започваме оттам, защото там е часът ти на ден.",
                  ],
                  ["Следващите седмици", "текстовете, снимките, видеата и отговорите."],
                  ["До ден 60", "всичко работи, а ти и екипът сте минали обучението."],
                ].map(([koga, kakvo], i) => (
                  <li key={koga} className={i === 0 ? st.vremeParvo : undefined}>
                    <span className={st.vremeNomer} aria-hidden="true">
                      {i + 1}
                    </span>
                    <p>
                      <b>{koga}</b> · {kakvo}
                    </p>
                  </li>
                ))}
              </ol>
            </div>

            <div>
              <h2 className={st.h2}>Въпроси</h2>
              <div className={st.vaprosi}>
                {[
                  [
                    "Ще ми спрат ли профила във Facebook?",
                    "Качваме по една група на 4–7 минути, с различен текст, само в групи, в които си член или администратор. Ако някоя група забранява повтарящи се обяви, я пропускаме.",
                  ],
                  [
                    "Трябва ли да разбирам от AI?",
                    "Не. Затова са обучението и видео уроците. Командваш го на български: „качи новите обяви“, „поднови колите“.",
                  ],
                  ["А колите?", "Влизат. mobile.bg и cars.bg минават по същия път като имотите."],
                  ["Ако нещо спре по време на инсталацията?", "През 30–60-те дни на инсталацията го оправяме ние."],
                  ["Как се плаща?", "3 900 € с ДДС, еднократно. Начина на плащане го уговаряме в понеделник с Тео."],
                ].map(([v, o]) => (
                  <details key={v} className={st.vapros}>
                    <summary>
                      <span>{v}</span>
                      <span className={st.plus} aria-hidden="true" />
                    </summary>
                    <p>{o}</p>
                  </details>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 7. Край */}
        <section className={st.krai} aria-labelledby="krai-z">
          <div className={st.obvivka}>
            <h2 id="krai-z" className={st.kraiZ}>
              Ще се видим в понеделник, 14.12, в 12:00
            </h2>
            <p className={st.kraiTekst}>Отвори демото още веднъж преди това и си запиши всичко, което искаш да питаш.</p>
            <a className={`${st.btn} ${st.btnBjal}`} href={MEET} target="_blank" rel="noopener noreferrer">
              Влез в разговора в Google Meet
            </a>
            <p className={st.kraiRed}>
              Въпроси преди това: Тео, <a href={`tel:${TEO_TEL}`}>0878 555 890</a>
            </p>
          </div>
        </section>
      </main>

      <footer className={st.dolu}>
        <div className={st.obvivka}>ProMarketing · AI автоматизации за фирми · 🌐 petevai.com · promarketing.pw</div>
      </footer>
    </div>
  );
}

/* ───────── демото ───────── */

type Chetene = "chaka" | "chete" | "gotovo";

function Demo({ namaleno }: { namaleno: boolean }) {
  const [rezhim, setRezhim] = useState<Rezhim>("imot");
  const [otkl, setOtkl] = useState(1);
  const [s1, setS1] = useState<Chetene>("chaka");
  const [variant, setVariant] = useState(0);
  const [kacheni, setKacheni] = useState(0);
  const [chatN, setChatN] = useState(0);
  const [tabloP, setTabloP] = useState(0);
  const [avto, setAvto] = useState(false);
  const [plavashta, setPlavashta] = useState(false);

  const sekciaRef = useRef<HTMLElement>(null);
  const kontroliRef = useRef<HTMLDivElement>(null);

  const d = DANNI[rezhim];
  const v = Math.min(variant, d.varianti.length - 1);
  const chat = useMemo(() => chatZa(d.cena), [d.cena]);

  const kachGotovo = kacheni >= N_GRUPI;
  const chatGotov = chatN >= N_CHAT;
  const tabloGotovo = tabloP >= 1;
  const gotova = [s1 === "gotovo", true, kachGotovo, chatGotov, tabloGotovo];

  const otidi = useCallback(
    (n: number) => {
      setOtkl((o) => Math.max(o, n));
      if (namaleno) {
        if (n >= 3) setKacheni(N_GRUPI);
        if (n >= 4) setChatN(N_CHAT);
        if (n >= 5) setTabloP(1);
      }
      skroliDo(`stapka-${n}`, !namaleno);
    },
    [namaleno],
  );

  const nulirai = () => {
    setAvto(false);
    setOtkl(1);
    setS1("chaka");
    setVariant(0);
    setKacheni(0);
    setChatN(0);
    setTabloP(0);
  };

  const otnachalo = () => {
    nulirai();
    skroliDo("demo", !namaleno);
  };

  const pusniVsichko = () => {
    nulirai();
    if (namaleno) {
      setS1("gotovo");
      setOtkl(5);
      setKacheni(N_GRUPI);
      setChatN(N_CHAT);
      setTabloP(1);
    } else {
      setAvto(true);
    }
    skroliDo("stapka-1", !namaleno);
  };

  const napraviObyavata = () => {
    setS1(namaleno ? "gotovo" : "chete");
  };

  // Стъпка 1: „чете обявата…“
  useEffect(() => {
    if (s1 !== "chete") return;
    const t = window.setTimeout(() => setS1("gotovo"), 1300);
    return () => window.clearTimeout(t);
  }, [s1]);

  // Стъпка 3: групите светват една след друга.
  useEffect(() => {
    if (namaleno || otkl < 3 || kacheni >= N_GRUPI) return;
    const t = window.setTimeout(() => setKacheni((k) => Math.min(N_GRUPI, k + 1)), kacheni === 0 ? 650 : 600 + (kacheni % 3) * 150);
    return () => window.clearTimeout(t);
  }, [namaleno, otkl, kacheni]);

  // Стъпка 4: съобщенията идват едно по едно.
  useEffect(() => {
    if (namaleno || otkl < 4 || chatN >= N_CHAT) return;
    const t = window.setTimeout(() => setChatN((c) => Math.min(N_CHAT, c + 1)), chatN === 0 ? 500 : 950);
    return () => window.clearTimeout(t);
  }, [namaleno, otkl, chatN]);

  // Стъпка 5: числата в таблото броят нагоре.
  useEffect(() => {
    if (namaleno || otkl < 5 || tabloGotovo) return;
    let raf = 0;
    const nachalo = performance.now();
    const tik = (sega: number) => {
      const p = Math.min(1, (sega - nachalo) / 1400);
      setTabloP(p);
      if (p < 1) raf = window.requestAnimationFrame(tik);
    };
    raf = window.requestAnimationFrame(tik);
    return () => window.cancelAnimationFrame(raf);
  }, [namaleno, otkl, tabloGotovo]);

  // „Пусни цялото демо“: минава стъпките сама.
  useEffect(() => {
    if (!avto) return;
    let deistvie: (() => void) | null = null;
    let ms = 0;
    if (otkl === 1) {
      if (s1 === "chaka") {
        deistvie = () => setS1("chete");
        ms = 700;
      } else if (s1 === "gotovo") {
        deistvie = () => otidi(2);
        ms = 1300;
      }
    } else if (otkl === 2) {
      if (v < d.varianti.length - 1) {
        deistvie = () => setVariant(v + 1);
        ms = 1800;
      } else {
        deistvie = () => otidi(3);
        ms = 2000;
      }
    } else if (otkl === 3) {
      if (kachGotovo) {
        deistvie = () => otidi(4);
        ms = 1500;
      }
    } else if (otkl === 4) {
      if (chatGotov) {
        deistvie = () => otidi(5);
        ms = 1600;
      }
    } else if (tabloGotovo) {
      deistvie = () => setAvto(false);
      ms = 200;
    }
    if (!deistvie) return;
    const t = window.setTimeout(deistvie, ms);
    return () => window.clearTimeout(t);
  }, [avto, otkl, s1, v, d.varianti.length, kachGotovo, chatGotov, tabloGotovo, otidi]);

  // Плаващият превключвател: показва се, щом горните бутони излязат над екрана, а демото още е на екрана.
  useEffect(() => {
    const k = kontroliRef.current;
    const s = sekciaRef.current;
    if (!k || !s || typeof IntersectionObserver === "undefined") return;
    let kontroliNad = false;
    let sekciaVidima = false;
    const io = new IntersectionObserver((zapisi) => {
      for (const z of zapisi) {
        if (z.target === k) kontroliNad = !z.isIntersecting && z.boundingClientRect.top < 0;
        else sekciaVidima = z.isIntersecting;
      }
      setPlavashta(kontroliNad && sekciaVidima);
    });
    io.observe(k);
    io.observe(s);
    return () => io.disconnect();
  }, []);

  const izberiVariant = (i: number) => setVariant(i);
  const tabKlavish = (e: KeyboardEvent<HTMLDivElement>) => {
    const broi = d.varianti.length;
    let nov = -1;
    if (e.key === "ArrowRight") nov = (v + 1) % broi;
    else if (e.key === "ArrowLeft") nov = (v - 1 + broi) % broi;
    if (nov < 0) return;
    e.preventDefault();
    setVariant(nov);
    document.getElementById(`variant-tab-${nov}`)?.focus();
  };

  const variantNaPosta = d.varianti[v];
  const ease = 1 - Math.pow(1 - tabloP, 3);

  return (
    <section id="demo" ref={sekciaRef} className={`${st.sekcia} ${st.demo}`} aria-labelledby="demo-z">
      <div className={st.obvivka}>
        <h2 id="demo-z" className={st.h2}>
          Демото: как ще работи при теб
        </h2>
        <p className={st.sekciaPod}>Натисни стъпките една след друга. Обявата и групите са примерни, в системата ти ще са твоите.</p>

        <div ref={kontroliRef} className={st.kontroli}>
          <Prevkluchvatel rezhim={rezhim} smeni={setRezhim} />
          <div className={st.pusk}>
            <button type="button" className={`${st.btn} ${st.btnGlaven} ${st.btnMalak}`} onClick={pusniVsichko} disabled={avto}>
              {PLAY} Пусни цялото демо
            </button>
            <button type="button" className={`${st.btn} ${st.btnTih} ${st.btnMalak}`} onClick={otnachalo}>
              ↺ отначало
            </button>
          </div>
        </div>

        <div className={st.stapki}>
          {/* Стъпка 1 */}
          <Stapka n={1} otkl={otkl} gotova={gotova[0]} onSledvashta={() => otidi(2)}>
            <div className={st.dvoyno}>
              <div className={st.s1Lyavo}>
                <div className={st.pole}>
                  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
                    <path
                      d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1.2 1.2M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1.2-1.2"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.9"
                      strokeLinecap="round"
                    />
                  </svg>
                  <span>
                    <b>{d.pole.split(" · ")[0]}</b> · {d.pole.split(" · ")[1]}
                  </span>
                </div>
                <button type="button" className={`${st.btn} ${st.btnGlaven}`} onClick={napraviObyavata} disabled={s1 !== "chaka"}>
                  Направи обявата
                </button>
              </div>
              <div aria-live="polite">
                {s1 === "chete" ? (
                  <div className={st.chete}>
                    <span className={st.spinner} aria-hidden="true" />
                    чете обявата…
                  </div>
                ) : null}
                {s1 === "gotovo" ? (
                  <div className={st.fakti}>
                    <p className={st.faktiZ}>Прочетено от обявата:</p>
                    <p className={st.faktiEtiket}>{d.etiket}</p>
                    <ul className={st.faktiSpisak}>
                      {d.fakti.map((f) => (
                        <li key={f}>{f}</li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </div>
            </div>
          </Stapka>

          {/* Стъпка 2 */}
          <Stapka n={2} otkl={otkl} gotova={gotova[1]} onSledvashta={() => otidi(3)}>
            <div className={st.dvoyno}>
              <div>
                {d.varianti.length > 1 ? (
                  <div className={st.tabove} role="tablist" aria-label="Варианти на текста" onKeyDown={tabKlavish}>
                    {d.varianti.map((va, i) => (
                      <button
                        key={va.ime}
                        id={`variant-tab-${i}`}
                        type="button"
                        role="tab"
                        aria-selected={i === v}
                        aria-controls="post-panel"
                        tabIndex={i === v ? 0 : -1}
                        onClick={() => izberiVariant(i)}
                      >
                        <span>{va.ime}</span>
                        {va.pod ? <small>{va.pod}</small> : null}
                      </button>
                    ))}
                  </div>
                ) : null}
                <p className={st.postEtiket}>Пример за пост в група</p>
                <article
                  id="post-panel"
                  className={st.post}
                  role={d.varianti.length > 1 ? "tabpanel" : undefined}
                  aria-labelledby={d.varianti.length > 1 ? `variant-tab-${v}` : undefined}
                >
                  <div className={st.postGlava}>
                    <span className={st.avatar} aria-hidden="true">
                      И
                    </span>
                    <div>
                      <b>Иво Иванов</b>
                      <span>{d.grupi[0]}</span>
                    </div>
                  </div>
                  <div className={st.postTekst} key={`${rezhim}-${v}`}>
                    {variantNaPosta.redove.map((r, i) => (
                      <p key={i} className={i === 0 ? st.postParvi : undefined}>
                        {sTelefon(r)}
                      </p>
                    ))}
                  </div>
                  <div className={st.snimki} data-rezhim={rezhim} aria-hidden="true">
                    <span />
                    <span />
                    <span>
                      <b>+{d.snimki - 3}</b>
                    </span>
                  </div>
                </article>
              </div>

              <div className={st.s2Strana}>
                <p className={st.belezhka}>
                  Всяка група получава различен вариант. Така обявата не изглежда копирана и групите не я режат.
                </p>
                <div className={st.malkaKarta}>
                  <div className={st.predSled} data-rezhim={rezhim} aria-hidden="true">
                    <span />
                    <svg viewBox="0 0 20 20" width="18" height="18">
                      <path d="M4 10h11M11 6l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    <span />
                  </div>
                  <p>
                    <b>📸 Снимките:</b> изсветлени и изправени ({d.snimki} от {d.snimki})
                  </p>
                </div>
                <div className={st.malkaKarta}>
                  <div className={st.videoMini} data-rezhim={rezhim} aria-hidden="true">
                    <span className={st.videoPlay} />
                  </div>
                  <div>
                    <p>
                      <b>🎬 15-секундно видео</b> от снимките
                    </p>
                    <span className={st.aiEtiket}>🤖 Видео с AI</span>
                  </div>
                </div>
              </div>
            </div>
          </Stapka>

          {/* Стъпка 3 */}
          <Stapka n={3} otkl={otkl} gotova={gotova[2]} onSledvashta={() => otidi(4)}>
            <div className={st.dvoyno}>
              <div className={st.kachvane}>
                <div className={st.kachvaneGlava}>
                  <b>Качване · днес</b>
                  <span
                    className={st.progres}
                    role="progressbar"
                    aria-label="Качени групи"
                    aria-valuemin={0}
                    aria-valuemax={N_GRUPI}
                    aria-valuenow={kacheni}
                  >
                    <span style={{ width: `${(kacheni / N_GRUPI) * 100}%` }} />
                  </span>
                </div>
                <ol className={st.grupi}>
                  {d.grupi.map((g, i) => {
                    const s = i < kacheni ? "gotovo" : i === kacheni ? "sega" : "chaka";
                    return (
                      <li key={g} data-s={s}>
                        <span className={st.grupaNomer}>{i + 1}</span>
                        <span className={st.grupaIme}>{g}</span>
                        <span className={st.grupaStatus}>
                          {s === "gotovo" ? (
                            <span className={st.kacheno}>✅ качено {VREMENA[i]}</span>
                          ) : s === "sega" ? (
                            <span className={st.spinnerMalak} aria-hidden="true" />
                          ) : null}
                        </span>
                      </li>
                    );
                  })}
                </ol>
              </div>
              <div>
                <p className={st.redPod}>По една група на 4–7 минути, с различен вариант на текста. Утре в 09:00 подновява сама.</p>
                <aside className={st.zashto}>
                  <h4>Защо с Claude на твоя компютър</h4>
                  <p>
                    От април 2024 Facebook спря достъпа на програмите до групите. Затова Make, Zoho и останалите махнаха качването в групи.
                    Claude работи през твоя профил в Chrome, като човек: по една група на няколко минути, само в групи, в които си член или
                    администратор. Така пазим профила ти.
                  </p>
                </aside>
              </div>
            </div>
          </Stapka>

          {/* Стъпка 4 */}
          <Stapka n={4} otkl={otkl} gotova={gotova[3]} onSledvashta={() => otidi(5)}>
            <div className={st.dvoyno}>
              <div className={st.chat}>
                {chat.slice(0, chatN).map((m, i) =>
                  m.vid === "vhod" ? (
                    <div key={i} className={st.balonVhod}>
                      <span className={st.ot}>{m.ot}</span>
                      <p>{m.tekst}</p>
                    </div>
                  ) : (
                    <Fragment key={i}>
                      <div className={st.balonOtgovor}>
                        <span className={st.ot}>Отговор</span>
                        <p>{sTelefon(m.tekst)}</p>
                      </div>
                      {m.goreshto ? <p className={st.goreshto}>🔥 Сериозен интерес → известие до Иво на телефона</p> : null}
                    </Fragment>
                  ),
                )}
                {!chatGotov ? (
                  <div className={`${st.pishe} ${chatN % 2 === 1 ? st.pisheDyasno : ""}`} aria-hidden="true">
                    <span />
                    <span />
                    <span />
                  </div>
                ) : null}
              </div>
              <p className={st.redPod}>Сериозните ти идват като известие. Останалите получават отговор с телефона ти и не губят ничие време.</p>
            </div>
          </Stapka>

          {/* Стъпка 5 */}
          <Stapka n={5} otkl={otkl} gotova={gotova[4]}>
            <div className={st.tablo}>
              <p className={st.tabloEtiket}>пример за един ден</p>
              <dl className={st.tabloMrezha}>
                {TABLO.map((t) => (
                  <div key={t.ime} className={st.plochka}>
                    <dt>{t.ime}</dt>
                    <dd>
                      {Math.round(t.n * ease)}
                      {t.sled ? <small>{t.sled}</small> : null}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </Stapka>
        </div>
      </div>

      {plavashta ? (
        <div className={st.plavashta}>
          <span className={st.tochkiProgres} aria-hidden="true">
            {[1, 2, 3, 4, 5].map((n) => (
              <span key={n} data-s={n < otkl || (n === 5 && tabloGotovo) ? "gotova" : n === otkl ? "sega" : "chaka"} />
            ))}
          </span>
          <Prevkluchvatel rezhim={rezhim} smeni={setRezhim} malak />
        </div>
      ) : null}
    </section>
  );
}

function Stapka({
  n,
  otkl,
  gotova,
  onSledvashta,
  children,
}: {
  n: number;
  otkl: number;
  gotova: boolean;
  onSledvashta?: () => void;
  children: ReactNode;
}) {
  const otkljuchena = n <= otkl;
  const zavarshena = otkljuchena && (n < otkl || (n === STAPKI.length && gotova));
  const sastoyanie = !otkljuchena ? "zaklyuchena" : zavarshena ? "gotova" : "aktivna";
  return (
    <section id={`stapka-${n}`} className={st.stapka} data-s={sastoyanie} aria-labelledby={`stapka-${n}-z`}>
      <span className={st.vazel} aria-hidden="true">
        {zavarshena ? <Otmetka /> : n}
      </span>
      <h3 id={`stapka-${n}-z`} className={st.stapkaZ}>
        <span className={st.stapkaNomer}>Стъпка {n}</span>
        <span className={st.stapkaIme}>{STAPKI[n - 1]}</span>
      </h3>
      {otkljuchena ? (
        <div className={st.stapkaTyalo}>
          {children}
          {onSledvashta && n === otkl ? (
            <div className={st.sledvashtaRed}>
              <button type="button" className={`${st.btn} ${st.btnVtori}`} onClick={onSledvashta} disabled={!gotova}>
                Следваща стъпка
              </button>
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}

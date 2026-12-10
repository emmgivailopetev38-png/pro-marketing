"use client";

import {
  Fragment,
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from "react";
import st from "./video.module.css";

/* Целият текст е от tekst-lending.md, дума по дума. Нищо не се добавя тук:
   нито числа, нито обещания. „[ден и час]“ и „[ден, час]“ са нарочно места за деня на лайва. */

const TEO_TEL = "+359878555890";
const TEO_VIDIM = "0878 555 890";
const VIBER = "viber://chat?number=%2B359878555890";
// U+FE0E: ▶ да остане знак, а не емоджи (iPhone го рисува като синьо квадратче).
const PLAY = "▶︎";

type Rezhim = "produkt" | "laiv";
type Chetene = "chaka" | "chete" | "gotovo";

const REZHIMI: { r: Rezhim; emo: string; ime: string; kratko: string }[] = [
  { r: "produkt", emo: "📦", ime: "Видео за продукт", kratko: "Продукт" },
  { r: "laiv", emo: "🔴", ime: "Клипове от лайва", kratko: "Лайв" },
];

const STAPKI: Record<Rezhim, string[]> = {
  produkt: ["Пускаш суровия клип", "Claude реже", "Субтитри, кука, музика", "Три начала и описание", "Корица и готово"],
  laiv: ["Записът на лайва", "Claude намира силните моменти", "Реже 4 клипа", "Покана за следващия лайв", "Готови 4 клипа"],
};
const N_STAPKI = 5;

/* ───────── данните на демото ───────── */

// Стъпка 2 (продукт): 2:14 = 134 сек. Два грешни начала (26 сек), после последният дубъл:
// 12 парчета, които остават (41 сек), и 11 паузи между тях (67 сек). Накрая 0:41.
type Parche = { t: number; vid: "ostava" | "pauza" | "nachalo"; red?: number };
const OSTAVAT = [4, 3, 4, 3, 3, 4, 3, 4, 3, 3, 4, 3];
const PAUZI = [5, 7, 6, 8, 5, 6, 7, 5, 6, 7, 5];
const PARCHETA: Parche[] = (() => {
  // „red“ е редът, в който Claude маха парчето: първо паузите, после грешните начала.
  const p: Parche[] = [
    { t: 14, vid: "nachalo", red: 11 },
    { t: 12, vid: "nachalo", red: 12 },
  ];
  OSTAVAT.forEach((t, i) => {
    p.push({ t, vid: "ostava" });
    if (i < PAUZI.length) p.push({ t: PAUZI[i], vid: "pauza", red: i });
  });
  return p;
})();
const N_REZ = 13;
const OBSHTO_SEK = 134;

// Стъпка 3 (продукт): субтитрите дума по дума.
const KUKA = "Какво има в този палет от Amazon? 👀";
const TITRI = ["Днес отваряме", "палет с обувки", "и вижте какво излезе"];
const DUMI = TITRI.flatMap((red, ri) => red.split(" ").map((d) => ({ d, ri })));
const N_DUMI = DUMI.length;
const PARVA_DUMA_MS = 650;
const DUMA_MS = 430;
const SVIRENE_MS = PARVA_DUMA_MS + (N_DUMI - 1) * DUMA_MS;

// Стъпка 4 (продукт)
const NACHALA = [KUKA, "Платих палет, без да знам какво има вътре", "Тази кутия я отварям за първи път пред вас"];

// Лайвът: 58 минути, 214 коментара, по минути. Четирите върха са на 07:40, 19:05, 33:20 и 51:10.
const KOMENTARI = [
  1, 2, 2, 2, 2, 4, 5, 15, 7, 4, 3, 2, 3, 2, 3, 3, 2, 3, 5, 13, 6, 3, 2, 3, 2, 2, 3, 3, 3, 2, 3, 3, 5, 12, 5, 3, 2, 2, 3, 2, 3, 2, 2,
  3, 2, 3, 2, 3, 3, 3, 5, 14, 6, 3, 3, 2, 2, 1,
];
const MAX_K = Math.max(...KOMENTARI);
const MINUTI = KOMENTARI.length;

type Varh = { min: number; chas: string; tekst: string; kuka: string };
const VARHOVE: Varh[] = [
  { min: 7, chas: "07:40", tekst: "обувки за 15 €, 9 коментара за 10 секунди", kuka: "обувки за 15 €" },
  { min: 19, chas: "19:05", tekst: "„кой го взима?“, спор за цената", kuka: "„кой го взима?“" },
  { min: 33, chas: "33:20", tekst: "кутия, която никой не очаква", kuka: "кутия, която никой не очаква" },
  { min: 51, chas: "51:10", tekst: "последната бройка", kuka: "последната бройка" },
];
const N_VARHOVE = VARHOVE.length;
const N_KLIPA = VARHOVE.length;
// Сканирането минава графиката за 3 сек; всеки връх светва, когато линията стигне до него.
const SKAN_MS = 3000;
const VARH_PAUZI = [400, 590, 740, 920];

const CHISLA: { ch: string; ed?: string; t: string; laiv?: boolean }[] = [
  { ch: "3-ти", t: "месец на бизнеса" },
  { ch: "~30", ed: " мин", t: "монтаж на едно видео" },
  { ch: "50–100", ed: " €", t: "на клип за гледания" },
  { ch: "лайвът", t: "оттам идват продажбите", laiv: true },
];

const SEDMICA: { n: number; pred?: string; sled?: string; t: string; drob?: boolean; vid?: "akcent" | "staro" }[] = [
  { n: 9, t: "клипа качени" },
  { n: 4, t: "от тях са от лайва" },
  { n: 45, pred: "~", sled: " мин", t: "твое време за всичките", vid: "akcent" },
  { n: 4.5, pred: "~", sled: " ч", t: "толкова щеше да е при 30 мин на видео", drob: true, vid: "staro" },
];

const VLIZA = [
  "Claude на твоя компютър, настроен да обработва новите клипове в папката всеки ден, сам.",
  "Рязане на паузите и грешните дубли, субтитри на български дума по дума, кука в първите 2 секунди, музика, корица.",
  "Клипове от лайвовете: след всеки лайв по няколко къси клипа от моментите с най-много коментари, с покана за следващия лайв.",
  "Асистент за сценарии: от идеята ти прави скеч кадър по кадър, с текст за екрана и описание.",
  "Твоят стил: 2–3 шаблона (шрифт, цветове, начало и край), направени заедно с теб. 2 кръга корекции.",
  "Обучение за теб (и още един човек, ако имаш помощник): как да снимаш, за да излезе добре (светлина, звук, телефонът изправен) и как да командваш системата.",
  "30 дни поддръжка след пускането.",
];

const VAPROSI: [string, string][] = [
  [
    "Трябва ли да уча монтаж?",
    "Учиш само две неща: как да снимаш, за да излезе добре, и кога да кажеш „качвам“ или „друг вариант“.",
  ],
  [
    "Какво става, ако не ми хареса как изглежда?",
    "Стила го правим заедно в първия ден, после имаш 2 кръга корекции. Всяко видео го гледаш, преди да тръгне.",
  ],
  [
    "Ще личи ли, че е правено с AI?",
    "Лицето и гласът са твои. Claude реже, подрежда и пише субтитрите. Ако ползваме AI глас или картина, слагаме надпис „🤖 AI“.",
  ],
  ["Какъв компютър ми трябва?", "Лаптоп от последните 4–5 години стига, Mac или Windows. Минута видео се обработва за няколко минути."],
  ["Колко ще ми излиза на месец?", "Абонаментът за Claude, от около 20 € на месец. Месечна такса към нас няма."],
  [
    "Защо да не наема монтажист?",
    "Монтажистът взима на видео и чакаш него. Тук видеото е готово, докато си направиш кафе, и системата остава твоя.",
  ],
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

function skroliDo(id: string, plavno: boolean) {
  window.requestAnimationFrame(() => {
    document.getElementById(id)?.scrollIntoView({ behavior: plavno ? "smooth" : "auto", block: "start" });
  });
}

function mmss(sek: number): string {
  return `${Math.floor(sek / 60)}:${String(sek % 60).padStart(2, "0")}`;
}

function Otmetka({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">
      <path d="M4.5 10.5l3.5 3.5 7.5-8" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Nozhica() {
  return (
    <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">
      <circle cx="5.5" cy="5.5" r="2.6" fill="none" stroke="currentColor" strokeWidth="1.7" />
      <circle cx="5.5" cy="14.5" r="2.6" fill="none" stroke="currentColor" strokeWidth="1.7" />
      <path d="M7.7 7l9.3 8.5M7.7 13L17 4.5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}

function Chip({ children, tamen }: { children: ReactNode; tamen?: boolean }) {
  return <span className={`${st.chip} ${tamen ? st.chipTamen : ""}`}>{children}</span>;
}

function LaivTochka({ className }: { className?: string }) {
  return <span className={`${st.laivTochka} ${className ?? ""}`} aria-hidden="true" />;
}

/* ───────── телефонът (9:16, само CSS) ───────── */

/** Кадърът „на масата“: палет и кашони, нарисувани с CSS. */
function Scena({ v = 0, blizo }: { v?: number; blizo?: boolean }) {
  return (
    <span className={st.scena} data-v={v} data-blizo={blizo ? "1" : undefined} aria-hidden="true">
      <span className={st.lampa} />
      <span className={st.kutii}>
        <span />
        <span />
        <span />
      </span>
      <span className={st.palet} />
    </span>
  );
}

function Relsa() {
  return (
    <span className={st.relsa} aria-hidden="true">
      <span className={st.relsaAvatar} />
      <span>
        <svg viewBox="0 0 24 24" width="24" height="24">
          <path
            d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"
            fill="currentColor"
          />
        </svg>
      </span>
      <span>
        <svg viewBox="0 0 24 24" width="24" height="24">
          <path d="M5 6.5A2.5 2.5 0 0 1 7.5 4h9A2.5 2.5 0 0 1 19 6.5v7a2.5 2.5 0 0 1-2.5 2.5H11l-4 4v-4H7.5A2.5 2.5 0 0 1 5 13.5z" fill="currentColor" />
        </svg>
      </span>
      <span>
        <svg viewBox="0 0 24 24" width="24" height="24">
          <path d="M13 5l7 6.5-7 6.5v-4c-4.5 0-7 1.3-9 4.5.6-5 3.3-8.5 9-9z" fill="currentColor" />
        </svg>
      </span>
    </span>
  );
}

function Muzika({ svir }: { svir?: boolean }) {
  return (
    <span className={st.muzika} data-svir={svir ? "1" : undefined} aria-hidden="true">
      <span>♪</span>
      <span className={st.ekv}>
        <span />
        <span />
        <span />
      </span>
    </span>
  );
}

function Telefon({
  children,
  razmer,
  vid,
  scena = 0,
  blizo,
  relsa,
  etiket,
}: {
  children?: ReactNode;
  razmer?: "golyam" | "malak";
  vid?: "korica";
  scena?: number;
  blizo?: boolean;
  relsa?: boolean;
  etiket?: string;
}) {
  return (
    <div
      className={st.telefon}
      data-razmer={razmer}
      role={etiket ? "img" : undefined}
      aria-label={etiket}
      aria-hidden={etiket ? undefined : true}
    >
      <div className={st.ekran} data-vid={vid}>
        <Scena v={scena} blizo={blizo} />
        {relsa ? <Relsa /> : null}
        {children}
      </div>
    </div>
  );
}

/** Абстрактни субтитри: само ленти, без измислен текст. Средната е „думата сега“. */
function TitriLenti() {
  return (
    <span className={st.titriLenti} aria-hidden="true">
      <span />
      <span />
      <span />
      <span />
    </span>
  );
}

function KlipKarta({ v, i, pokana, malka }: { v: Varh; i: number; pokana?: boolean; malka?: boolean }) {
  return (
    <div className={`${st.klip} ${malka ? st.klipMalak : ""}`}>
      <Telefon razmer="malak" scena={i + 1}>
        <span className={st.kukaMalka}>{v.kuka}</span>
        <TitriLenti />
        {pokana ? <span className={st.pokanaZnak}>🔴</span> : null}
      </Telefon>
      {malka ? null : (
        <span className={st.klipChas}>
          <Nozhica />
          {v.chas}
        </span>
      )}
    </div>
  );
}

function Papka({ prazna, children }: { prazna: boolean; children?: ReactNode }) {
  return (
    <div className={st.papka}>
      <div className={st.papkaGlava}>
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
          <path
            d="M3.5 7.5A2 2 0 0 1 5.5 5.5h4l2 2h7a2 2 0 0 1 2 2v7.5a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"
            fill="currentColor"
          />
        </svg>
        <b>Видеа</b>
      </div>
      <div className={st.papkaTyalo}>
        {prazna ? (
          <span className={st.papkaPrazno} aria-hidden="true">
            <svg viewBox="0 0 24 24" width="22" height="22">
              <path d="M12 4v12M6.5 10.5L12 16l5.5-5.5M5 20h14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        ) : (
          children
        )}
      </div>
    </div>
  );
}

function PapkaRed({ ime, chete, laiv }: { ime: string; chete: boolean; laiv?: boolean }) {
  return (
    <div className={st.papkaRed}>
      <span className={st.failMini} aria-hidden="true">
        <Scena v={laiv ? 1 : 0} />
        {laiv ? <span className={st.laivZnakMini}>LIVE</span> : null}
      </span>
      <span className={st.papkaIme}>{ime}</span>
      <span className={st.papkaStatus}>
        {chete ? (
          <>
            <span className={st.spinnerMalak} aria-hidden="true" />
            чете…
          </>
        ) : (
          <span className={st.papkaOk}>
            <Otmetka />
          </span>
        )}
      </span>
    </div>
  );
}

function Prevkluchvatel({ rezhim, smeni, malak }: { rezhim: Rezhim; smeni: (r: Rezhim) => void; malak?: boolean }) {
  return (
    <div className={`${st.prevk} ${malak ? st.prevkMalak : ""}`} role="group" aria-label="Пример">
      {REZHIMI.map((m) => (
        <button
          key={m.r}
          type="button"
          aria-pressed={rezhim === m.r}
          aria-label={malak ? m.ime : undefined}
          onClick={() => smeni(m.r)}
        >
          <span className={st.prevkEmo} aria-hidden="true">
            {m.emo}
          </span>
          <span>{malak ? m.kratko : m.ime}</span>
        </button>
      ))}
    </div>
  );
}

/* ───────── страницата ───────── */

export function VideoDemo() {
  const namaleno = useNamalenoDvizhenie();

  const kam = (id: string) => (e: MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    skroliDo(id, !namaleno);
  };

  return (
    <div className={st.koren}>
      {/* Под страницата (при „ластика“ на iPhone) да е светло, а не тъмният фон на /demo. */}
      <style>{"html,body{background:#f7f6f2;color-scheme:light}"}</style>

      <div className={st.gornaLenta}>
        <div className={st.obvivka}>
          <b>ProMarketing</b> · Демо и оферта, приготвени за Александър Димитров · 10.12.2026
        </div>
      </div>

      <main>
        {/* 1. Начало */}
        <header className={st.hero}>
          <div className={`${st.obvivka} ${st.heroMrezha}`}>
            <div>
              <p className={st.nadzaglavie}>
                <LaivTochka />
                За Александър · палети от Amazon, продажби на живо в TikTok
              </p>
              <h1 className={st.h1}>
                Видеото, което сега ти взима 30 минути монтаж, <span className={st.h1Akcent}>готово за около 5</span>
              </h1>
              <p className={st.podzaglavie}>
                С Тео се чухте в четвъртък. Ето как ще изглежда при теб: снимаш на телефона както досега, а Claude на компютъра ти реже
                паузите, слага субтитри, кука в първите 2 секунди, музика и корица. От всеки лайв вади и по няколко къси клипа. Ти само
                гледаш и казваш „качвам“.
              </p>
              <div className={st.heroButoni}>
                <a href="#demo" onClick={kam("demo")} className={`${st.btn} ${st.btnGlaven}`}>
                  {PLAY} Пусни демото
                </a>
                <a href="#oferta" onClick={kam("oferta")} className={`${st.btn} ${st.btnVtori}`}>
                  Виж офертата
                </a>
              </div>
              <p className={st.sledvashtaStapka}>
                <span className={st.sledvashtaIkona} aria-hidden="true">
                  <svg viewBox="0 0 24 24" width="22" height="22">
                    <path
                      d="M6.6 3.8l2.6-.6 1.6 4-2 1.5a11 11 0 0 0 5.5 5.5l1.5-2 4 1.6-.6 2.6a2 2 0 0 1-2 1.6A15.6 15.6 0 0 1 5 5.8a2 2 0 0 1 1.6-2z"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
                <span>
                  <b>Следващата стъпка:</b> в понеделник сутринта ти звъним, за да намерим час за разговора.
                </span>
              </p>
            </div>

            <div className={st.heroVizia} aria-hidden="true">
              <Telefon razmer="golyam" relsa>
                <span className={st.kuka}>{KUKA}</span>
                <Muzika svir />
                <span className={st.titri}>
                  <span className={st.heroDuma}>палет</span> <span className={st.heroDuma}>с</span>{" "}
                  <span className={st.heroDuma}>обувки</span>
                </span>
                <span className={st.lenta}>
                  <span className={st.lentaHero} />
                </span>
              </Telefon>
              <span className={st.stiker}>
                <Nozhica />
                2:14 → 0:41
              </span>
            </div>
          </div>
        </header>

        {/* 2. Това чухме от теб */}
        <section className={st.sekcia} aria-labelledby="chuhme">
          <div className={st.obvivka}>
            <h2 id="chuhme" className={st.h2}>
              Това чухме от теб
            </h2>
            <dl className={st.chisla}>
              {CHISLA.map((c) => (
                <div key={c.t} className={st.chislo}>
                  <dt className={st.chisloTekst}>{c.t}</dt>
                  <dd className={`${st.chisloGolyamo} ${c.laiv ? st.chisloLaiv : ""}`}>
                    {c.laiv ? <LaivTochka /> : null}
                    {c.ch}
                    {c.ed ? <span className={st.chisloEdinica}>{c.ed}</span> : null}
                  </dd>
                </div>
              ))}
            </dl>
            <ul className={st.tochki}>
              <li>Взимаш палет с непотърсени пратки от Amazon и го отваряш на живо в TikTok. Кой пръв напише цената, неговото е.</li>
              <li>Натискаш коментара и принтерът ти вади етикет с цената, името и часа. После потвърждаваш във Viber и пращаш.</li>
              <li>
                Монтажът ти отнема около половин час на видео и пак не излиза както искаш. Сценариите с ChatGPT ги имаш, изпълнението
                куца.
              </li>
              <li>Пробвал си сайтове, които монтират сами. Излезе непрофесионално и ги спря.</li>
              <li>Плащаш по 50–100 € на клип. Гледанията идват, но интерес към стоката няма.</li>
              <li>Искаш да започнем само с видеата, „после нагоре и нагоре“.</li>
            </ul>
            <figure className={st.citat}>
              <blockquote>
                <p>„Като знам, че има бърз начин да ги обработя, ще имам мотивация да снимам повече.“</p>
              </blockquote>
              <figcaption>Александър, 10.12</figcaption>
            </figure>
          </div>
        </section>

        {/* 3. Демото */}
        <Demo namaleno={namaleno} />

        {/* 4. Защо гледанията не носят поръчки */}
        <section className={st.sekcia} aria-labelledby="zashto-z">
          <div className={`${st.obvivka} ${st.zashto}`}>
            <h2 id="zashto-z" className={st.h2}>
              Защо гледанията не носят поръчки
            </h2>
            <div className={st.zashtoTekst}>
              <p>
                Плащаш за гледания и TikTok ти дава точно гледания: показва клипа на хора, които ще го видят и ще продължат нататък.
                Продажбата при теб става на живо, когато някой пръв напише цената.
              </p>
              <p>
                Затова всеки клип завършва с покана за следващия лайв. А когато плащаш, в TikTok Promote избираш цел <b>„Boost LIVE“</b>{" "}
                (повече зрители в лайва) или посещения на профила. За целта с лайва TikTok иска поне 1 000 последователи, ще видим заедно
                къде си.
              </p>
            </div>
          </div>
        </section>

        {/* 5. Офертата */}
        <section id="oferta" className={`${st.sekcia} ${st.oferta}`} aria-labelledby="oferta-z">
          <div className={st.obvivka}>
            <h2 id="oferta-z" className={st.h2}>
              Офертата
            </h2>

            <ul className={st.triKoloni}>
              <li className={st.kolona}>
                <h3 className={st.kolonaZ}>
                  <span className={st.kolonaIkona} aria-hidden="true">
                    <svg viewBox="0 0 24 24" width="22" height="22">
                      <rect x="7" y="2.8" width="10" height="18.4" rx="2.4" fill="none" stroke="currentColor" strokeWidth="1.8" />
                      <path d="M10.5 18h3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                    </svg>
                  </span>
                  Ти
                </h3>
                <p>снимаш на телефона и казваш „качвам“</p>
              </li>
              <li className={`${st.kolona} ${st.kolonaClaude}`}>
                <h3 className={st.kolonaZ}>
                  <span className={st.kolonaIkona} aria-hidden="true">
                    <svg viewBox="0 0 24 24" width="22" height="22">
                      <rect x="4" y="5" width="16" height="11" rx="1.8" fill="none" stroke="currentColor" strokeWidth="1.8" />
                      <path d="M2.5 19h19" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                    </svg>
                  </span>
                  Claude на твоя компютър
                </h3>
                <p>реже, слага субтитри, кука, музика и корица, всеки ден, сам</p>
              </li>
              <li className={st.kolona}>
                <h3 className={st.kolonaZ}>
                  <span className={st.kolonaIkona} aria-hidden="true">
                    <svg viewBox="0 0 24 24" width="22" height="22">
                      <circle cx="9" cy="8.5" r="3.2" fill="none" stroke="currentColor" strokeWidth="1.8" />
                      <path d="M3.5 19.5a5.5 5.5 0 0 1 11 0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                      <path d="M15.5 5.6a3.2 3.2 0 0 1 0 6M17 14.3a5.5 5.5 0 0 1 3.5 5.2" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                    </svg>
                  </span>
                  Ние
                </h3>
                <p>инсталираме, настройваме стила ти и те обучаваме</p>
              </li>
            </ul>

            <div className={st.ofertaMrezha}>
              <div>
                <h3 className={st.h3}>Какво влиза</h3>
                <ol className={st.vliza}>
                  {VLIZA.map((t, i) => (
                    <li key={t}>
                      <span className={st.vlizaNomer} aria-hidden="true">
                        {i + 1}
                      </span>
                      <span>{t}</span>
                    </li>
                  ))}
                </ol>
              </div>

              <aside className={st.cena} aria-label="Цената">
                <p className={st.cenaGlavna}>
                  <span className={st.cenaChislo}>1 500 €</span> <span className={st.cenaDds}>+ ДДС</span>
                </p>
                <p className={st.cenaPod}>1 800 € с ДДС · еднократно · инсталацията и обучението · до 3 седмици</p>
                <p className={st.plashtane}>
                  <b>Плащане:</b> 50 % при старта, 50 % когато системата върви на твоя компютър.
                </p>
                <p className={st.chesten}>
                  Абонаментът за Claude е на твое име (от около 20 € на месец), плащаш го директно на тях. Компютърът трябва да е
                  включен, докато обработва. Твоето лице и гласът ти остават. Ако някой път ползваме AI глас или картина, видеото носи
                  надпис „🤖 AI“, както иска законът в ЕС.
                </p>
              </aside>
            </div>
          </div>
        </section>

        {/* 6. Как върви + 7. По-нататък */}
        <section className={st.sekcia} aria-label="Как върви и по-нататък">
          <div className={`${st.obvivka} ${st.dveKoloni}`}>
            <div>
              <h2 className={st.h2}>Как върви</h2>
              <ol className={st.vreme}>
                {[
                  ["Ден 1", "разговор 30 мин: гледаме твоите клипове и решаваме стила"],
                  ["Седмица 1", "инсталация на компютъра ти и първите 5 видеа от твой суров материал"],
                  ["Седмица 2", "клиповете от лайва и асистентът за сценарии"],
                  ["До седмица 3", "обучението, предаваме ти системата, от тук 30 дни поддръжка"],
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
              <h2 className={st.h2}>После, „нагоре и нагоре“</h2>
              <p className={st.sekciaPod}>Тези неща ги спомена и ще ги направим, когато решиш. Сега не влизат в цената.</p>
              <ul className={st.posle}>
                {[
                  [
                    "📊",
                    "Оборотът от лайвовете: кой какво е купил и колко си продал за деня и седмицата, от етикетите, които вече печаташ",
                  ],
                  ["💬", "Потвърждението във Viber да тръгва само след поръчката"],
                  ["👟", "Склад с баркод за обувките: цъкаш и виждаш какво имаш и къде е"],
                ].map(([emo, t]) => (
                  <li key={t}>
                    <span className={st.posleEmo}>{emo}</span>
                    <span>{t}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* 8. Въпроси */}
        <section className={`${st.sekcia} ${st.sekciaVaprosi}`} aria-labelledby="vaprosi-z">
          <div className={st.obvivka}>
            <h2 id="vaprosi-z" className={st.h2}>
              Въпроси
            </h2>
            <div className={st.vaprosi}>
              {VAPROSI.map(([v, o]) => (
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
        </section>

        {/* 9. Край */}
        <section className={st.krai} aria-labelledby="krai-z">
          <div className={st.obvivka}>
            <h2 id="krai-z" className={st.kraiZ}>
              Ще ти го покажем{" "}
              <span className={st.naZhivo}>
                <LaivTochka className={st.kraiTochka} />
                на живо
              </span>
            </h2>
            <p className={st.kraiTekst}>
              В понеделник сутринта ти звъним, за да намерим час, който ти пасва. На разговора пускаме системата върху твой клип.
            </p>
            <div className={st.kraiButoni}>
              <a className={`${st.btn} ${st.btnZhalt}`} href={`tel:${TEO_TEL}`}>
                📞 Обади се на Тео
              </a>
              <a className={`${st.btn} ${st.btnKontur}`} href={VIBER}>
                💬 Пиши на Тео във Viber
              </a>
            </div>
            <p className={st.kraiRed}>
              Тео, <a href={`tel:${TEO_TEL}`}>{TEO_VIDIM}</a>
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

function Demo({ namaleno }: { namaleno: boolean }) {
  const [rezhim, setRezhim] = useState<Rezhim>("produkt");
  const [otklR, setOtklR] = useState<Record<Rezhim, number>>({ produkt: 1, laiv: 1 });
  const [avto, setAvto] = useState(false);
  const [plavashta, setPlavashta] = useState(false);

  // 📦 Видео за продукт
  const [p1, setP1] = useState<Chetene>("chaka");
  const [p2, setP2] = useState(-1); // -1: не е пуснато; 0…13: махнати парчета
  const [p3, setP3] = useState(-1); // -1: не е пуснато; 0…8: думата сега; 9: готово
  const [p4, setP4] = useState(0);
  const [p4Ok, setP4Ok] = useState(false);
  const [p5, setP5] = useState(false);

  // 🔴 Клипове от лайва
  const [l1, setL1] = useState<Chetene>("chaka");
  const [l2, setL2] = useState(-1); // намерени върхове
  const [l3, setL3] = useState(-1); // изрязани клипове
  const [l4, setL4] = useState(-1); // клипове с поканата
  const [l5, setL5] = useState(false);

  const kontroliRef = useRef<HTMLDivElement>(null);
  const stapkiRef = useRef<HTMLDivElement>(null);

  const otkl = otklR[rezhim];
  const gotova =
    rezhim === "produkt"
      ? [p1 === "gotovo", p2 >= N_REZ, p3 >= N_DUMI, p4Ok, p5]
      : [l1 === "gotovo", l2 >= N_VARHOVE, l3 >= N_KLIPA, l4 >= N_KLIPA, l5];

  const otidi = useCallback(
    (n: number) => {
      setOtklR((o) => ({ ...o, [rezhim]: Math.max(o[rezhim], n) }));
      if (namaleno && n >= N_STAPKI) {
        if (rezhim === "produkt") setP5(true);
        else setL5(true);
      }
      skroliDo(`stapka-${n}`, !namaleno);
    },
    [namaleno, rezhim],
  );

  const nulirai = (r: Rezhim) => {
    setAvto(false);
    setOtklR((o) => ({ ...o, [r]: 1 }));
    if (r === "produkt") {
      setP1("chaka");
      setP2(-1);
      setP3(-1);
      setP4(0);
      setP4Ok(false);
      setP5(false);
    } else {
      setL1("chaka");
      setL2(-1);
      setL3(-1);
      setL4(-1);
      setL5(false);
    }
  };

  const otnachalo = () => {
    nulirai(rezhim);
    skroliDo("demo", !namaleno);
  };

  const pusniVsichko = () => {
    nulirai(rezhim);
    if (namaleno) {
      setOtklR((o) => ({ ...o, [rezhim]: N_STAPKI }));
      if (rezhim === "produkt") {
        setP1("gotovo");
        setP2(N_REZ);
        setP3(N_DUMI);
        setP4Ok(true);
        setP5(true);
      } else {
        setL1("gotovo");
        setL2(N_VARHOVE);
        setL3(N_KLIPA);
        setL4(N_KLIPA);
        setL5(true);
      }
    } else {
      setAvto(true);
    }
    skroliDo("stapka-1", !namaleno);
  };

  const smeni = (r: Rezhim) => {
    if (r === rezhim) return;
    setAvto(false);
    setRezhim(r);
  };

  // От плаващия превключвател: другият режим започва от своята стъпка 1.
  const smeniOtdolu = (r: Rezhim) => {
    if (r === rezhim) return;
    smeni(r);
    skroliDo("stapka-1", !namaleno);
  };

  /* ── 📦 стъпките една по една ── */

  useEffect(() => {
    if (p1 !== "chete") return;
    const t = window.setTimeout(() => setP1("gotovo"), 1300);
    return () => window.clearTimeout(t);
  }, [p1]);

  // Стъпка 2: сивите парчета изчезват едно след друго.
  useEffect(() => {
    if (p2 < 0 || p2 >= N_REZ) return;
    const t = window.setTimeout(() => setP2((x) => Math.min(N_REZ, x + 1)), p2 === 0 ? 380 : 190);
    return () => window.clearTimeout(t);
  }, [p2]);

  // Стъпка 3: субтитрите вървят дума по дума.
  useEffect(() => {
    if (p3 < 0 || p3 >= N_DUMI) return;
    const t = window.setTimeout(() => setP3((x) => x + 1), p3 === 0 ? PARVA_DUMA_MS : DUMA_MS);
    return () => window.clearTimeout(t);
  }, [p3]);

  // Стъпка 5: корицата е готова и чака „качвам“.
  useEffect(() => {
    if (otklR.produkt < N_STAPKI || p5) return;
    const t = window.setTimeout(() => setP5(true), 1000);
    return () => window.clearTimeout(t);
  }, [otklR.produkt, p5]);

  /* ── 🔴 стъпките една по една ── */

  useEffect(() => {
    if (l1 !== "chete") return;
    const t = window.setTimeout(() => setL1("gotovo"), 1300);
    return () => window.clearTimeout(t);
  }, [l1]);

  // Стъпка 2: върховете светват, когато сканиращата линия стигне до тях.
  useEffect(() => {
    if (l2 < 0 || l2 >= N_VARHOVE) return;
    const t = window.setTimeout(() => setL2((x) => x + 1), VARH_PAUZI[l2]);
    return () => window.clearTimeout(t);
  }, [l2]);

  useEffect(() => {
    if (l3 < 0 || l3 >= N_KLIPA) return;
    const t = window.setTimeout(() => setL3((x) => x + 1), l3 === 0 ? 350 : 520);
    return () => window.clearTimeout(t);
  }, [l3]);

  useEffect(() => {
    if (l4 < 0 || l4 >= N_KLIPA) return;
    const t = window.setTimeout(() => setL4((x) => x + 1), l4 === 0 ? 450 : 330);
    return () => window.clearTimeout(t);
  }, [l4]);

  useEffect(() => {
    if (otklR.laiv < N_STAPKI || l5) return;
    const t = window.setTimeout(() => setL5(true), 900);
    return () => window.clearTimeout(t);
  }, [otklR.laiv, l5]);

  // „Пусни цялото демо“: минава стъпките на избрания режим сама.
  useEffect(() => {
    if (!avto) return;
    let deistvie: (() => void) | null = null;
    let ms = 0;
    if (rezhim === "produkt") {
      if (otkl === 1) {
        if (p1 === "chaka") {
          deistvie = () => setP1("chete");
          ms = 700;
        } else if (p1 === "gotovo") {
          deistvie = () => otidi(2);
          ms = 1300;
        }
      } else if (otkl === 2) {
        if (p2 < 0) {
          deistvie = () => setP2(0);
          ms = 900;
        } else if (p2 >= N_REZ) {
          deistvie = () => otidi(3);
          ms = 1400;
        }
      } else if (otkl === 3) {
        if (p3 < 0) {
          deistvie = () => setP3(0);
          ms = 900;
        } else if (p3 >= N_DUMI) {
          deistvie = () => otidi(4);
          ms = 1400;
        }
      } else if (otkl === 4) {
        if (!p4Ok) {
          if (p4 < NACHALA.length - 1) {
            deistvie = () => setP4(p4 + 1);
            ms = 1300;
          } else {
            deistvie = () => setP4Ok(true);
            ms = 1100;
          }
        } else {
          deistvie = () => otidi(5);
          ms = 1300;
        }
      } else if (p5) {
        deistvie = () => setAvto(false);
        ms = 200;
      }
    } else {
      if (otkl === 1) {
        if (l1 === "chaka") {
          deistvie = () => setL1("chete");
          ms = 700;
        } else if (l1 === "gotovo") {
          deistvie = () => otidi(2);
          ms = 1300;
        }
      } else if (otkl === 2) {
        if (l2 < 0) {
          deistvie = () => setL2(0);
          ms = 900;
        } else if (l2 >= N_VARHOVE) {
          deistvie = () => otidi(3);
          ms = 1700;
        }
      } else if (otkl === 3) {
        if (l3 < 0) {
          deistvie = () => setL3(0);
          ms = 900;
        } else if (l3 >= N_KLIPA) {
          deistvie = () => otidi(4);
          ms = 1400;
        }
      } else if (otkl === 4) {
        if (l4 < 0) {
          deistvie = () => setL4(0);
          ms = 900;
        } else if (l4 >= N_KLIPA) {
          deistvie = () => otidi(5);
          ms = 1400;
        }
      } else if (l5) {
        deistvie = () => setAvto(false);
        ms = 200;
      }
    }
    if (!deistvie) return;
    const t = window.setTimeout(deistvie, ms);
    return () => window.clearTimeout(t);
  }, [avto, rezhim, otkl, p1, p2, p3, p4, p4Ok, p5, l1, l2, l3, l4, l5, otidi]);

  // Плаващият превключвател: показва се, щом горните бутони излязат над екрана, а стъпките още са на екрана.
  useEffect(() => {
    const k = kontroliRef.current;
    const s = stapkiRef.current;
    if (!k || !s || typeof IntersectionObserver === "undefined") return;
    let kontroliNad = false;
    let stapkiVidimi = false;
    const io = new IntersectionObserver((zapisi) => {
      for (const z of zapisi) {
        if (z.target === k) kontroliNad = !z.isIntersecting && z.boundingClientRect.top < 0;
        else stapkiVidimi = z.isIntersecting;
      }
      setPlavashta(kontroliNad && stapkiVidimi);
    });
    io.observe(k);
    io.observe(s);
    return () => io.disconnect();
  }, []);

  const imena = STAPKI[rezhim];

  return (
    <section id="demo" className={`${st.sekcia} ${st.demo}`} aria-labelledby="demo-z">
      <div className={st.obvivka}>
        <h2 id="demo-z" className={st.h2}>
          Демото: как ще работи при теб
        </h2>
        <p className={st.sekciaPod}>Натисни стъпките една след друга. Клиповете са примерни, в системата ти ще са твоите.</p>

        <div ref={kontroliRef} className={st.kontroli}>
          <Prevkluchvatel rezhim={rezhim} smeni={smeni} />
          <div className={st.pusk}>
            <button type="button" className={`${st.btn} ${st.btnGlaven} ${st.btnMalak}`} onClick={pusniVsichko} disabled={avto}>
              {PLAY} Пусни цялото демо
            </button>
            <button type="button" className={`${st.btn} ${st.btnTih} ${st.btnMalak}`} onClick={otnachalo}>
              ↺ отначало
            </button>
          </div>
        </div>

        {/* Двата режима са различни компоненти; напредъкът на всеки се пази отделно тук, в Demo. */}
        <div ref={stapkiRef} className={st.stapki}>
          {rezhim === "produkt" ? (
            <StapkiProdukt
              imena={imena}
              otkl={otkl}
              gotova={gotova}
              otidi={otidi}
              namaleno={namaleno}
              p1={p1}
              p2={p2}
              p3={p3}
              p4={p4}
              p4Ok={p4Ok}
              p5={p5}
              pusniKlipa={() => setP1(namaleno ? "gotovo" : "chete")}
              izrezhi={() => setP2(namaleno ? N_REZ : 0)}
              sglobi={() => setP3(namaleno ? N_DUMI : 0)}
              izberi={setP4}
              potvardi={() => setP4Ok(true)}
            />
          ) : (
            <StapkiLaiv
              imena={imena}
              otkl={otkl}
              gotova={gotova}
              otidi={otidi}
              namaleno={namaleno}
              l1={l1}
              l2={l2}
              l3={l3}
              l4={l4}
              l5={l5}
              pusniZapisa={() => setL1(namaleno ? "gotovo" : "chete")}
              nameri={() => setL2(namaleno ? N_VARHOVE : 0)}
              izrezhi={() => setL3(namaleno ? N_KLIPA : 0)}
              dobavi={() => setL4(namaleno ? N_KLIPA : 0)}
            />
          )}
        </div>

        <div className={st.podDemo}>
          <IdeyaDemo namaleno={namaleno} />
          <Sedmica namaleno={namaleno} />
        </div>
      </div>

      {plavashta ? (
        <div className={st.plavashta}>
          <span className={st.tochkiProgres} aria-hidden="true">
            {[1, 2, 3, 4, 5].map((n) => (
              <span key={n} data-s={n < otkl || (n === N_STAPKI && gotova[4]) ? "gotova" : n === otkl ? "sega" : "chaka"} />
            ))}
          </span>
          <Prevkluchvatel rezhim={rezhim} smeni={smeniOtdolu} malak />
        </div>
      ) : null}
    </section>
  );
}

type ObshtiProps = {
  imena: string[];
  otkl: number;
  gotova: boolean[];
  otidi: (n: number) => void;
  namaleno: boolean;
};

/* ───────── 📦 Видео за продукт ───────── */

function StapkiProdukt({
  imena,
  otkl,
  gotova,
  otidi,
  namaleno,
  p1,
  p2,
  p3,
  p4,
  p4Ok,
  p5,
  pusniKlipa,
  izrezhi,
  sglobi,
  izberi,
  potvardi,
}: ObshtiProps & {
  p1: Chetene;
  p2: number;
  p3: number;
  p4: number;
  p4Ok: boolean;
  p5: boolean;
  pusniKlipa: () => void;
  izrezhi: () => void;
  sglobi: () => void;
  izberi: (i: number) => void;
  potvardi: () => void;
}) {
  // Стъпка 2
  const rezano = Math.max(0, p2);
  const sega = OBSHTO_SEK - PARCHETA.reduce((s, p) => s + (p.red !== undefined && p.red < rezano ? p.t : 0), 0);
  const pauziOk = p2 >= PAUZI.length;
  const rezhaGotovo = p2 >= N_REZ;

  // Стъпка 3
  const sviri = p3 >= 0 && p3 < N_DUMI;
  const kraj = p3 >= N_DUMI;
  const tekushta = kraj ? N_DUMI - 1 : p3;
  const red = p3 < 0 ? -1 : DUMI[tekushta].ri;
  const kukaVidima = (sviri && p3 <= 3) || kraj;
  const blizo = sviri && red === 1;

  const nachaloKlavish = (e: KeyboardEvent<HTMLDivElement>) => {
    const broi = NACHALA.length;
    let nov = -1;
    if (e.key === "ArrowDown" || e.key === "ArrowRight") nov = (p4 + 1) % broi;
    else if (e.key === "ArrowUp" || e.key === "ArrowLeft") nov = (p4 - 1 + broi) % broi;
    if (nov < 0) return;
    e.preventDefault();
    izberi(nov);
    document.getElementById(`nachalo-${nov}`)?.focus();
  };

  return (
    <>
      {/* Стъпка 1 */}
      <Stapka n={1} ime={imena[0]} otkl={otkl} gotova={gotova[0]} onSledvashta={() => otidi(2)}>
        <div className={st.dvoyno}>
          <div className={st.kolonaDeistvie}>
            <div className={st.fail}>
              <span className={st.failMini} aria-hidden="true">
                <Scena />
              </span>
              <span className={st.failTekst}>
                <b className={st.failIme}>IMG_4471.MOV</b>
                <span className={st.failMeta}>2:14 мин · суров запис от телефона</span>
              </span>
            </div>
            <p className={st.tekstStapka}>
              Снимаш както досега. Клипът сам отива в папка „Видеа“ на компютъра (през Google Drive или iCloud). Друго не правиш.
            </p>
            <button type="button" className={`${st.btn} ${st.btnGlaven}`} onClick={pusniKlipa} disabled={p1 !== "chaka"}>
              Пусни го в папката
            </button>
          </div>
          <div className={st.kolonaRezultat} aria-live="polite">
            {p1 !== "chaka" ? (
              <p className={st.izvestie}>📥 Нов клип в папката · Claude го взима</p>
            ) : null}
            <Papka prazna={p1 === "chaka"}>
              <PapkaRed ime="IMG_4471.MOV" chete={p1 === "chete"} />
            </Papka>
          </div>
        </div>
      </Stapka>

      {/* Стъпка 2 */}
      <Stapka n={2} ime={imena[1]} otkl={otkl} gotova={gotova[1]} onSledvashta={() => otidi(3)}>
        <div className={st.dvoyno}>
          <div className={st.kolonaDeistvie}>
            <div className={st.montazh}>
              <div className={st.montazhGlava}>
                <span>IMG_4471.MOV</span>
                <b className={st.montazhVreme} data-gotovo={rezhaGotovo ? "1" : undefined}>
                  {mmss(sega)}
                </b>
              </div>
              <div className={st.vremeva} aria-hidden="true">
                {PARCHETA.map((p, i) => {
                  const mahnato = p.red !== undefined && p.red < rezano;
                  return (
                    <span
                      key={i}
                      className={st.parche}
                      data-vid={p.vid}
                      data-mahnato={mahnato ? "1" : undefined}
                      style={{ width: mahnato ? 0 : `${(p.t / sega) * 100}%` }}
                    />
                  );
                })}
              </div>
              <div className={st.montazhSkala} aria-hidden="true">
                <span>0:00</span>
                <span>{mmss(sega)}</span>
              </div>
            </div>
            <button type="button" className={`${st.btn} ${st.btnGlaven}`} onClick={izrezhi} disabled={p2 >= 0}>
              <Nozhica />
              Изрежи
            </button>
          </div>
          <ul className={st.legenda}>
            <li data-ok={pauziOk ? "1" : undefined}>
              <span className={`${st.swatch} ${st.swatchPauza}`} aria-hidden="true" />
              <span>махнати 11 паузи</span>
              <span className={st.legendaOk}>{pauziOk ? <Otmetka /> : null}</span>
            </li>
            <li data-ok={rezhaGotovo ? "1" : undefined}>
              <span className={`${st.swatch} ${st.swatchNachalo}`} aria-hidden="true" />
              <span>махнати 2 грешни начала (взима последния дубъл, той е поправеният)</span>
              <span className={st.legendaOk}>{rezhaGotovo ? <Otmetka /> : null}</span>
            </li>
            <li className={st.legendaRezultat} data-ok={rezhaGotovo ? "1" : undefined}>
              <span className={`${st.swatch} ${st.swatchOstava}`} aria-hidden="true" />
              <span>2:14 → 0:41</span>
              <span className={st.legendaOk}>{rezhaGotovo ? <Otmetka /> : null}</span>
            </li>
          </ul>
        </div>
      </Stapka>

      {/* Стъпка 3 */}
      <Stapka n={3} ime={imena[2]} otkl={otkl} gotova={gotova[2]} onSledvashta={() => otidi(4)}>
        <div className={st.dvoyno}>
          <div className={st.kolonaDeistvie}>
            <ul className={st.sloeve}>
              <li>
                <span className={st.sloyIkona} aria-hidden="true">
                  Аа
                </span>
                <span>горе, първите 2 секунди, голям текст: „{KUKA}“</span>
              </li>
              <li>
                <span className={`${st.sloyIkona} ${st.sloyZhalt}`} aria-hidden="true">
                  Аа
                </span>
                <span>
                  долу, субтитри дума по дума (думата, която казваш, светва в жълто): „{TITRI.join(" / ")}“
                </span>
              </li>
              <li>
                <span className={st.sloyIkona} aria-hidden="true">
                  ♪
                </span>
                <span>музика тихо под гласа · приближава на продукта, когато го показваш</span>
              </li>
            </ul>
            <div className={st.butoniRed}>
              <button type="button" className={`${st.btn} ${st.btnGlaven}`} onClick={sglobi} disabled={p3 >= 0}>
                Сглоби видеото
              </button>
              {kraj && !namaleno ? (
                <button type="button" className={`${st.btn} ${st.btnTih} ${st.btnIkona}`} onClick={() => sglobi()} aria-label="Пусни пак">
                  ↺
                </button>
              ) : null}
            </div>
          </div>
          <div className={st.telefonMyasto}>
            <Telefon blizo={blizo} relsa>
              {p3 < 0 ? <span className={st.pauzaZnak} /> : null}
              {kukaVidima ? (
                <span key={kraj ? "kraj" : "kuka"} className={st.kuka}>
                  {KUKA}
                </span>
              ) : null}
              <Muzika svir={sviri} />
              <span className={st.chasovnik}>0:41</span>
              {red >= 0 ? (
                <span className={st.titri} key={red}>
                  {DUMI.map((d, gi) =>
                    d.ri === red ? (
                      <Fragment key={gi}>
                        <span className={st.duma} data-s={gi === tekushta ? "sega" : undefined}>
                          {d.d}
                        </span>{" "}
                      </Fragment>
                    ) : null,
                  )}
                </span>
              ) : null}
              {sviri ? (
                <span className={st.lenta}>
                  <span className={st.lentaPalni} style={{ animationDuration: `${SVIRENE_MS}ms` }} />
                </span>
              ) : null}
            </Telefon>
          </div>
        </div>
      </Stapka>

      {/* Стъпка 4 */}
      <Stapka n={4} ime={imena[3]} otkl={otkl} gotova={gotova[3]} onSledvashta={() => otidi(5)}>
        <div className={st.dvoyno}>
          <div className={st.kolonaDeistvie}>
            <p className={st.malakZ} id="nachala-z">
              Три варианта за първите 2 секунди <span>(избираш с натискане)</span>
            </p>
            <div className={st.nachala} role="radiogroup" aria-labelledby="nachala-z" onKeyDown={nachaloKlavish}>
              {NACHALA.map((t, i) => (
                <button
                  key={t}
                  id={`nachalo-${i}`}
                  type="button"
                  role="radio"
                  aria-checked={i === p4}
                  tabIndex={i === p4 ? 0 : -1}
                  className={st.nachalo}
                  onClick={() => izberi(i)}
                >
                  <span className={st.nachaloNomer} aria-hidden="true">
                    {p4Ok && i === p4 ? <Otmetka /> : i + 1}
                  </span>
                  <span>„{t}“</span>
                </button>
              ))}
            </div>
            <button type="button" className={`${st.btn} ${st.btnGlaven}`} onClick={potvardi} disabled={p4Ok}>
              Избери начало
            </button>
          </div>
          <div>
            <p className={st.malakZ}>Описание (пример)</p>
            <div className={st.opisanie}>
              <p>
                Отваряме още един палет с непотърсени пратки от Amazon 📦 Каквото видиш на лайва, може да е твое: пиши цената първи.
              </p>
              <p>
                🔴 Следващият лайв: <Chip tamen>[ден и час]</Chip>
              </p>
              <p className={st.heshtagove}>#палет #amazon #лайв #разопаковане</p>
            </div>
          </div>
        </div>
      </Stapka>

      {/* Стъпка 5 */}
      <Stapka n={5} ime={imena[4]} otkl={otkl} gotova={gotova[4]}>
        <div className={st.dvoyno}>
          <div className={st.telefonMyasto}>
            <Telefon vid="korica" etiket="Корица: КАКВО ИМА ВЪТРЕ? 📦">
              <span className={st.zatamni} />
              <span className={st.koricaTekst}>
                КАКВО ИМА ВЪТРЕ? <span className={st.koricaEmo}>📦</span>
              </span>
            </Telefon>
          </div>
          <div aria-live="polite">
            {p5 ? (
              <div className={st.gotovo}>
                <p className={st.gotovoRed}>✅ Готово · обработено за 4 мин · чака твоето „качвам“</p>
                <div className={st.gotovoButoni} aria-hidden="true">
                  <span className={`${st.btn} ${st.btnGlaven} ${st.samoZaPokaz}`}>Качвам</span>
                  <span className={`${st.btn} ${st.btnVtori} ${st.samoZaPokaz}`}>Друг вариант</span>
                </div>
              </div>
            ) : (
              <div className={st.chete}>
                <span className={st.spinner} aria-hidden="true" />
              </div>
            )}
          </div>
        </div>
      </Stapka>
    </>
  );
}

/* ───────── 🔴 Клипове от лайва ───────── */

function StapkiLaiv({
  imena,
  otkl,
  gotova,
  otidi,
  namaleno,
  l1,
  l2,
  l3,
  l4,
  l5,
  pusniZapisa,
  nameri,
  izrezhi,
  dobavi,
}: ObshtiProps & {
  l1: Chetene;
  l2: number;
  l3: number;
  l4: number;
  l5: boolean;
  pusniZapisa: () => void;
  nameri: () => void;
  izrezhi: () => void;
  dobavi: () => void;
}) {
  const nameneni = Math.max(0, l2);
  const pokana = l4 >= 1;

  return (
    <>
      {/* Стъпка 1 */}
      <Stapka n={1} ime={imena[0]} otkl={otkl} gotova={gotova[0]} onSledvashta={() => otidi(2)}>
        <div className={st.dvoyno}>
          <div className={st.kolonaDeistvie}>
            <div className={st.fail}>
              <span className={st.failMini} aria-hidden="true">
                <Scena v={1} />
                <span className={st.laivZnakMini}>LIVE</span>
              </span>
              <span className={st.failTekst}>
                <b className={st.failIme}>
                  <LaivTochka />
                  Лайв
                </b>
                <span className={st.failMeta}>58 мин · 214 коментара</span>
              </span>
            </div>
            <p className={st.tekstStapka}>След всеки лайв записът отива в същата папка.</p>
            <button type="button" className={`${st.btn} ${st.btnGlaven}`} onClick={pusniZapisa} disabled={l1 !== "chaka"}>
              Пусни записа
            </button>
          </div>
          <div className={st.kolonaRezultat} aria-live="polite">
            <Papka prazna={l1 === "chaka"}>
              <PapkaRed ime="Лайв · 58 мин" chete={l1 === "chete"} laiv />
            </Papka>
          </div>
        </div>
      </Stapka>

      {/* Стъпка 2 */}
      <Stapka n={2} ime={imena[1]} otkl={otkl} gotova={gotova[1]} onSledvashta={() => otidi(3)}>
        <div className={st.grafika}>
          <p className={st.grafikaZ}>
            <span>Коментарите по минути</span>
            <span>214</span>
          </p>
          <div className={st.stalbove} aria-hidden="true">
            {KOMENTARI.map((k, i) => {
              const vi = VARHOVE.findIndex((v) => v.min === i);
              return (
                <span
                  key={i}
                  className={st.stalb}
                  data-varh={vi >= 0 && vi < nameneni ? "1" : undefined}
                  style={{ height: `${(k / MAX_K) * 100}%` }}
                />
              );
            })}
            {VARHOVE.map((v, i) =>
              i < nameneni ? (
                <span
                  key={v.chas}
                  className={st.marker}
                  style={{
                    left: `${((v.min + 0.5) / MINUTI) * 100}%`,
                    bottom: `calc(${(KOMENTARI[v.min] / MAX_K) * 100}% + 6px)`,
                  }}
                >
                  {i + 1}
                </span>
              ) : null,
            )}
            {l2 >= 0 && !namaleno ? <span className={st.skener} style={{ animationDuration: `${SKAN_MS}ms` }} /> : null}
          </div>
          <div className={st.os} aria-hidden="true">
            <span>0</span>
            <span>58 мин</span>
          </div>
        </div>
        <div className={`${st.dvoyno} ${st.dvoynoPod}`}>
          <div className={st.kolonaDeistvie}>
            <p className={st.tekstStapka}>Там, където коментарите скачат, хората са се заинтересували. Оттам режем.</p>
            <button type="button" className={`${st.btn} ${st.btnGlaven}`} onClick={nameri} disabled={l2 >= 0}>
              Намери моментите
            </button>
          </div>
          <ol className={st.varhove} aria-live="polite">
            {VARHOVE.slice(0, nameneni).map((v, i) => (
              <li key={v.chas}>
                <span className={st.varhNomer} aria-hidden="true">
                  {i + 1}
                </span>
                <span>
                  <b>{v.chas}</b> · {v.tekst}
                </span>
              </li>
            ))}
          </ol>
        </div>
      </Stapka>

      {/* Стъпка 3 */}
      <Stapka n={3} ime={imena[2]} otkl={otkl} gotova={gotova[2]} onSledvashta={() => otidi(4)}>
        <div className={st.kolonaDeistvie}>
          <button type="button" className={`${st.btn} ${st.btnGlaven}`} onClick={izrezhi} disabled={l3 >= 0}>
            <Nozhica />
            Изрежи клиповете
          </button>
        </div>
        <ul className={st.klipove} aria-live="polite">
          {VARHOVE.map((v, i) => (
            <li key={v.chas} className={st.klipMyasto}>
              {i < l3 ? (
                <KlipKarta v={v} i={i} />
              ) : (
                <span className={st.klipPrazno} aria-hidden="true">
                  {i + 1}
                </span>
              )}
            </li>
          ))}
        </ul>
      </Stapka>

      {/* Стъпка 4 */}
      <Stapka n={4} ime={imena[3]} otkl={otkl} gotova={gotova[3]} onSledvashta={() => otidi(5)}>
        <div className={st.dvoyno}>
          <div className={st.kolonaDeistvie}>
            <p className={st.malakZ}>Последните 2 секунди на всеки клип:</p>
            <p className={st.pokanaCitat}>
              „🔴 На живо пак <Chip>[ден, час]</Chip> · ела първи“
            </p>
            <ul className={st.klipLenti} aria-hidden="true">
              {VARHOVE.map((v, i) => (
                <li key={v.chas}>
                  <span className={st.klipLentaChas}>{v.chas}</span>
                  <span className={st.klipLenta}>
                    <span className={st.klipLentaTyalo} />
                    <span className={st.klipLentaKrai} data-ima={i < l4 ? "1" : undefined} />
                  </span>
                </li>
              ))}
            </ul>
            <p className={st.tekstStapka}>Всеки клип води хората към лайва, където продаваш.</p>
            <button type="button" className={`${st.btn} ${st.btnGlaven}`} onClick={dobavi} disabled={l4 >= 0}>
              Добави поканата
            </button>
          </div>
          <div className={st.telefonMyasto}>
            <Telefon scena={1} relsa>
              {pokana ? null : <TitriLenti />}
              {pokana ? (
                <span className={st.pokana}>
                  🔴 На живо пак <Chip>[ден, час]</Chip> · ела първи
                </span>
              ) : null}
              <span className={st.lenta}>
                <span className={st.lentaKraj} />
              </span>
            </Telefon>
          </div>
        </div>
      </Stapka>

      {/* Стъпка 5 */}
      <Stapka n={5} ime={imena[4]} otkl={otkl} gotova={gotova[4]}>
        <div className={st.dvoyno}>
          <ul className={st.klipoveMalki} aria-hidden="true">
            {VARHOVE.map((v, i) => (
              <li key={v.chas}>
                <KlipKarta v={v} i={i} pokana malka />
              </li>
            ))}
          </ul>
          <div aria-live="polite">
            {l5 ? (
              <div className={st.gotovo}>
                <p className={st.gotovoRed}>✅ 4 клипа · обработени за 11 мин · чакат твоето „качвам“</p>
              </div>
            ) : (
              <div className={st.chete}>
                <span className={st.spinner} aria-hidden="true" />
              </div>
            )}
          </div>
        </div>
      </Stapka>
    </>
  );
}

function Stapka({
  n,
  ime,
  otkl,
  gotova,
  onSledvashta,
  children,
}: {
  n: number;
  ime: string;
  otkl: number;
  gotova: boolean;
  onSledvashta?: () => void;
  children: ReactNode;
}) {
  const otkljuchena = n <= otkl;
  const zavarshena = otkljuchena && (n < otkl || (n === N_STAPKI && gotova));
  const sastoyanie = !otkljuchena ? "zaklyuchena" : zavarshena ? "gotova" : "aktivna";
  return (
    <section id={`stapka-${n}`} className={st.stapka} data-s={sastoyanie} aria-labelledby={`stapka-${n}-z`}>
      <span className={st.vazel} aria-hidden="true">
        {zavarshena ? <Otmetka /> : n}
      </span>
      <h3 id={`stapka-${n}-z`} className={st.stapkaZ}>
        <span className={st.stapkaNomer}>Стъпка {n}</span>
        <span className={st.stapkaIme}>{ime}</span>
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

/* ───────── малкото демо: идеята ти → сценарий ───────── */

function IdeyaDemo({ namaleno }: { namaleno: boolean }) {
  const [s, setS] = useState<Chetene>("chaka");

  useEffect(() => {
    if (s !== "chete") return;
    const t = window.setTimeout(() => setS("gotovo"), 1400);
    return () => window.clearTimeout(t);
  }, [s]);

  return (
    <section className={st.ideya} aria-labelledby="ideya-z">
      <h3 id="ideya-z" className={st.h3Golyam}>
        Идеята ти → сценарий кадър по кадър
      </h3>
      <div className={`${st.dvoyno} ${st.ideyaMrezha}`}>
        <div className={st.kolonaDeistvie}>
          <p className={st.ideyaPole}>
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
              <path
                d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z M13.5 6.5l4 4"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span>Клиент пита на лайва „а това ново ли е?“, а аз вадя етикета от Amazon</span>
          </p>
          <button
            type="button"
            className={`${st.btn} ${st.btnGlaven}`}
            onClick={() => setS(namaleno ? "gotovo" : "chete")}
            disabled={s !== "chaka"}
          >
            Направи сценарий
          </button>
        </div>
        <div aria-live="polite">
          {s === "chete" ? (
            <div className={st.chete}>
              <span className={st.spinner} aria-hidden="true" />
              чете…
            </div>
          ) : null}
          {s === "gotovo" ? (
            <ol className={st.scenarii}>
              <li>
                <span className={st.kadar} aria-hidden="true">
                  1
                </span>
                <span>
                  <b>Кадър 1 (0–2 сек):</b> гледаш в камерата, четеш коментара на глас: „а това ново ли е?“
                </span>
              </li>
              <li>
                <span className={st.kadar} aria-hidden="true">
                  2
                </span>
                <span>
                  <b>Кадър 2 (2–6 сек):</b> бавно вадиш кутията, приближение на етикета
                </span>
              </li>
              <li>
                <span className={st.kadar} aria-hidden="true">
                  3
                </span>
                <span>
                  <b>Кадър 3 (6–10 сек):</b> „Още е в найлона. Лайвът е довечера.“
                </span>
              </li>
              <li>
                <span className={`${st.kadar} ${st.kadarPlus}`} aria-hidden="true">
                  +
                </span>
                <span>Текст на екрана + описание + 3 начала, както в стъпка 4</span>
              </li>
            </ol>
          ) : null}
        </div>
      </div>
      <p className={st.redPod}>Снимаш го за 10 минути. Монтажът е като в стъпки 2–5.</p>
    </section>
  );
}

/* ───────── таблото: седмицата (пример) ───────── */

function Sedmica({ namaleno }: { namaleno: boolean }) {
  const ref = useRef<HTMLDListElement>(null);
  const [vidyano, setVidyano] = useState(false);
  const [p, setP] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      const r = window.requestAnimationFrame(() => setVidyano(true));
      return () => window.cancelAnimationFrame(r);
    }
    const io = new IntersectionObserver(
      (zapisi) => {
        if (zapisi.some((z) => z.isIntersecting)) {
          setVidyano(true);
          io.disconnect();
        }
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Числата броят нагоре веднъж, когато таблото влезе в екрана.
  useEffect(() => {
    if (!vidyano || namaleno) return;
    let raf = 0;
    const nachalo = performance.now();
    const tik = (sega: number) => {
      const q = Math.min(1, (sega - nachalo) / 1200);
      setP(q);
      if (q < 1) raf = window.requestAnimationFrame(tik);
    };
    raf = window.requestAnimationFrame(tik);
    return () => window.cancelAnimationFrame(raf);
  }, [vidyano, namaleno]);

  const ease = namaleno ? 1 : 1 - Math.pow(1 - p, 3);

  return (
    <section className={st.sedmica} aria-labelledby="sedmica-z">
      <h3 id="sedmica-z" className={st.h3Golyam}>
        Седмицата ти (пример)
      </h3>
      <dl ref={ref} className={st.tabloMrezha}>
        {SEDMICA.map((t) => {
          const x = t.n * ease;
          const chislo = t.drob ? x.toFixed(1).replace(".", ",") : String(Math.round(x));
          return (
            <div key={t.t} className={st.plochka} data-vid={t.vid}>
              <dt>{t.t}</dt>
              <dd>
                {t.pred ?? ""}
                {chislo}
                {t.sled ? <small>{t.sled}</small> : null}
              </dd>
            </div>
          );
        })}
      </dl>
      <p className={st.redPod}>Числата са пример. Колко клипа ще качваш, решаваш ти.</p>
    </section>
  );
}

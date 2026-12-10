"use client";

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ChangeEvent,
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
  type SyntheticEvent,
} from "react";
import { AUDIO_SEK, AUDIO_SRC, REPLIKI } from "./razgovor";
import st from "./zayavki.module.css";

/* Целият видим текст е от заданието за Велизар, дума по дума. Нищо не се добавя тук:
   нито числа, нито обещания. Клиентите, артикулите и цените в демото са примерни. */

const TEO_TEL = "+359878555890";
const TEO_VIDIM = "0878 555 890";
const VIBER = "viber://chat?number=%2B359878555890";
// U+FE0E: ▶ да остане знак, а не емоджи (iPhone го рисува като синьо квадратче).
const PLAY = "▶︎";

type Chetene = "chaka" | "chete" | "gotovo";
type Vid = "ohl" | "zamr";
type FirmaN = 1 | 2;

const STAPKI: { ime: string; kratko: string }[] = [
  { ime: "Вечерта: кой при кого", kratko: "Вечерта" },
  { ime: "Сутринта: агентът звъни", kratko: "Обаждането" },
  { ime: "Заявката е в офиса, разделена по фирми", kratko: "Офисът" },
  { ime: "8:00: анализът за вчера", kratko: "Анализът" },
];

/* ───────── данните на демото (примерни) ───────── */

const CHISLA: { ch: string; ed?: string; t: string }[] = [
  { ch: "8", ed: " г.", t: "на пазара, от нулата" },
  { ch: "2", ed: " фирми", t: "две бази в една програма" },
  { ch: "2 + 1", t: "търговци, третият се обучава" },
  { ch: "2", ed: " пъти", t: "доставка до клиент, минимум" },
];

type Klient = { ime: string; den: string; agent: boolean; vZapisa?: boolean };

// Стъпка 1: списъкът за утре. Грил „Центъра“ е в записа и остава на 📞.
const KLIENTI: Klient[] = [
  { ime: "Грил „Центъра“", den: "вторник", agent: true, vZapisa: true },
  { ime: "Механа „Старата круша“", den: "понеделник", agent: false },
  { ime: "Ресторант „Тихият кът“", den: "вторник", agent: true },
  { ime: "Магазин „Кварталът“", den: "петък", agent: true },
  { ime: "Хотел „Панорама“", den: "понеделник", agent: false },
  { ime: "Столова „Заводска“", den: "вторник", agent: true },
  { ime: "Бърза закуска „При гарата“", den: "петък", agent: true },
  { ime: "Бистро „Ъгъла“", den: "вторник", agent: true },
];

const PROMOCII: { ime: string; cena: string; vid: Vid }[] = [
  { ime: "Карначета", cena: "9,40 €/кг", vid: "ohl" },
  { ime: "Пилешки бутчета", cena: "3,90 €/кг", vid: "zamr" },
  { ime: "Свински ребра", cena: "6,20 €/кг", vid: "zamr" },
];

/* Стъпка 2: кога какво се случва в заявката. Всичко е вързано към индекса на репликата в razgovor.ts
   (t0 = началото ѝ, t1 = краят ѝ), за да се сменят времената само там. */
type RedZayavka = {
  artikul: string;
  kg: number;
  vid: Vid;
  firma: FirmaN;
  /** индекс на репликата, в чието начало идва редът */
  pri: number;
  /** закъснение след началото на репликата, за да влизат редовете един след друг */
  sled: number;
  etiket?: "podseteno" | "promo";
};

const STAGGER = 0.25;
const ZAYAVKA: RedZayavka[] = [
  { artikul: "Кайма смес", kg: 20, vid: "ohl", firma: 1, pri: 2, sled: 0 },
  { artikul: "Кебапчета", kg: 10, vid: "ohl", firma: 1, pri: 2, sled: STAGGER },
  { artikul: "Пилешко филе", kg: 15, vid: "ohl", firma: 2, pri: 2, sled: STAGGER * 2 },
  { artikul: "Свински врат", kg: 8, vid: "ohl", firma: 2, pri: 4, sled: 0, etiket: "podseteno" },
  { artikul: "Карначета", kg: 5, vid: "ohl", firma: 1, pri: 8, sled: 0, etiket: "promo" },
];
/** Задачата за търговеца идва с реплика 9 (индекс 8). */
const ZADACHA_PRI = 8;
/** „Потвърдена“ идва в края на реплика 12 (индекс 11), „Изпратена“ 0,6 s след това. */
const POTVARDENA_PRI = 11;
const IZPRATENA_SLED = 0.6;
/** „слуша…“ докато клиентът казва заявката (реплика 2, индекс 1). */
const SLUSHA_PRI = 1;
const POSLEDNA = REPLIKI.length - 1;

// Стъпка 3: общата таблица в офиса.
type RedOfis = {
  id: string;
  klient: string;
  artikul: string;
  kg: number;
  vid: Vid;
  firma: FirmaN;
  ot: "agent" | "targovec";
  nov?: boolean;
};

const OFIS: RedOfis[] = [
  { id: "g1", klient: "Грил „Центъра“", artikul: "Кайма смес", kg: 20, vid: "ohl", firma: 1, ot: "agent" },
  { id: "g2", klient: "Грил „Центъра“", artikul: "Кебапчета", kg: 10, vid: "ohl", firma: 1, ot: "agent" },
  { id: "g3", klient: "Грил „Центъра“", artikul: "Карначета", kg: 5, vid: "ohl", firma: 1, ot: "agent" },
  { id: "g4", klient: "Грил „Центъра“", artikul: "Пилешко филе", kg: 15, vid: "ohl", firma: 2, ot: "agent" },
  { id: "g5", klient: "Грил „Центъра“", artikul: "Свински врат", kg: 8, vid: "ohl", firma: 2, ot: "agent" },
  { id: "t1", klient: "Ресторант „Тихият кът“", artikul: "Кайма смес", kg: 12, vid: "ohl", firma: 1, ot: "agent" },
  { id: "t2", klient: "Ресторант „Тихият кът“", artikul: "Свински ребра", kg: 10, vid: "zamr", firma: 2, ot: "agent" },
  { id: "m1", klient: "Механа „Старата круша“", artikul: "Кайма смес", kg: 15, vid: "ohl", firma: 1, ot: "targovec", nov: true },
  { id: "m2", klient: "Механа „Старата круша“", artikul: "Свински врат", kg: 10, vid: "ohl", firma: 2, ot: "targovec", nov: true },
  { id: "m3", klient: "Механа „Старата круша“", artikul: "Пилешки бутчета", kg: 20, vid: "zamr", firma: 2, ot: "targovec", nov: true },
];
const PRATENI_REDA = OFIS.filter((r) => r.nov).length;

// Стъпка 4: въпросите към анализа.
const PITANIA: { v: string; o: string }[] = [
  {
    v: "Кои клиенти не са поръчвали от 2 седмици?",
    o: "Двама: бистро „Ъгъла“ (16 дни) и бърза закуска „При гарата“ (15 дни). И двамата са в списъка за обаждане утре.",
  },
  {
    v: "Кой артикул върви най-много тази седмица?",
    o: "Кайма смес: 184 кг за 4 дни, с 12 % над миналата седмица. Втори са кебапчетата със 96 кг.",
  },
  {
    v: "Колко заявки взе всеки търговец вчера?",
    o: "Търговец 1: 6 заявки. Търговец 2: 4 заявки. Агентът: 5 заявки по телефона.",
  },
];
const BUKVA_MS = 20;

const SRAVNENIE: { kakvo: string; dnes: string; agent: string }[] = [
  {
    kakvo: "Заявката при клиента",
    dnes: "На лист или във Viber групата",
    agent: "Търговецът я пише в системата от телефона си, в едно поле, без смяна на база",
  },
  { kakvo: "Клиентите без посещение", dnes: "Прозвънявате ги вие", agent: "Звъни агентът по списъка за деня" },
  {
    kakvo: "Пропуските",
    dnes: "Разчиташ търговецът да се сети",
    agent: "Подсеща за липсващото и казва промоциите на всеки клиент",
  },
  {
    kakvo: "Офисът",
    dnes: "Преписва заявките в програмата",
    agent: "Получава ги подредени по фирми и ги потвърждава",
  },
  { kakvo: "Анализът", dnes: "Един човек го прави всеки ден в Google таблици", agent: "Идва сам в 8:00" },
];

const SPISATSI: { ime: string; t: string }[] = [
  { ime: "Артикулите", t: "Номенклатурата с мерните единици, охладено или замразено, и от коя фирма е всеки артикул." },
  { ime: "Клиентите", t: "Обектите с телефон, дните им за доставка и последните им заявки." },
  { ime: "Промоциите", t: "Продуктите за седмицата с цените. Сменяш ги сам от едно място." },
];

const VAPROSI: [string, string][] = [
  [
    "Клиентът ще разбере ли, че говори с AI?",
    "Да. Агентът го казва още в първото изречение. Така е редно и така е по закон.",
  ],
  [
    "Ами ако клиентът попита нещо, което агентът не знае?",
    "Оставя задача на търговеца и казва на клиента, че ще му се обадят. Цени и срокове не измисля.",
  ],
  [
    "Ами ако клиентът не вдигне?",
    "Звъни пак в час, който ти си задал. Ако и тогава не вдигне, клиентът отива в списъка на търговеца за деня.",
  ],
  [
    "Какво става, ако агентът чуе грешно количество?",
    "Накрая повтаря цялата заявка и чака клиентът да каже „да“. Всеки разговор остава със запис и текст, които офисът може да отвори.",
  ],
  [
    "Къде точно търговецът пише заявката?",
    "В същата система, от телефона си. Отваря я от икона на екрана, без инсталиране. Избира клиента и пише или диктува заявката в едно поле, както днес я пише във Viber групата. Системата сама разделя артикулите по двете фирми и редовете излизат в общата таблица при офиса.",
  ],
  [
    "Ще се върже ли с програмата, с която работите?",
    "Зависи от програмата. Ако приема файл или има връзка за данни, заявките влизат направо. Ако няма, офисът ги получава подредени по фирми и ги прехвърля. Това го проверяваме заедно още в началото.",
  ],
  [
    "Може ли анализът да следи и други неща?",
    "Да. Това в демото са примери. Ти казваш какво да следи: топ клиентите, кой увеличава и кой намалява заявките, търговците, шофьорите, артикулите. Когато ти потрябва още нещо, го добавяме. Можеш и да го питаш с думи за всичко, което е в данните.",
  ],
  ["Така ли ще звучи агентът по телефона?", "Гласа го избираме заедно. В записа тук е един от вариантите."],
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
  const s = Math.max(0, Math.floor(sek));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

function redove(n: number): string {
  return n === 1 ? "ред" : "реда";
}

function Otmetka({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">
      <path d="M4.5 10.5l3.5 3.5 7.5-8" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Slushalka({ size = 22 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
      <path
        d="M6.6 3.8l2.6-.6 1.6 4-2 1.5a11 11 0 0 0 5.5 5.5l1.5-2 4 1.6-.6 2.6a2 2 0 0 1-2 1.6A15.6 15.6 0 0 1 5 5.8a2 2 0 0 1 1.6-2z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ZelenaTochka({ pulsira = true, className }: { pulsira?: boolean; className?: string }) {
  return (
    <span className={`${st.zelenaTochka} ${className ?? ""}`} data-pulsira={pulsira ? "1" : undefined} aria-hidden="true" />
  );
}

/** Малка звукова вълна до етикета на репликата, която звучи в момента. */
function Valna({ className, broi = 4 }: { className?: string; broi?: number }) {
  return (
    <span className={`${st.valna} ${className ?? ""}`} aria-hidden="true">
      {Array.from({ length: broi }, (_, i) => (
        <span key={i} />
      ))}
    </span>
  );
}

function VidChip({ v }: { v: Vid }) {
  return (
    <span className={st.vid} data-v={v}>
      {v === "zamr" ? "❄ замразено" : "охладено"}
    </span>
  );
}

function FirmaChip({ f }: { f: FirmaN }) {
  return (
    <span className={st.firma} data-f={f}>
      Фирма {f}
    </span>
  );
}

/* ───────── звукът: записът или собствен часовник ───────── */

type Razgovor = {
  t: number;
  sviri: boolean;
  tih: boolean;
  greshka: boolean;
  pusnato: boolean;
  dalzhina: number;
  pusni: () => void;
  pauza: () => void;
  prevarti: (x: number) => void;
  smeniTih: () => void;
  otnachalo: () => void;
  nulirai: () => void;
  priGreshka: () => void;
  priMetadata: (e: SyntheticEvent<HTMLAudioElement>) => void;
  priKrai: () => void;
};

/**
 * Времето на разговора. Докато свири записът, се чете от audio.currentTime (requestAnimationFrame).
 * „Без звук“ (или ако записът липсва / play() е отказан) движи същото време със собствен часовник.
 * Всичко на екрана се смята от това време, затова превъртането назад скрива каквото още не е дошло.
 */
function useRazgovor(): { razgovor: Razgovor; zakachi: (el: HTMLAudioElement | null) => void } {
  // <audio> е в състояние (callback ref), а не в useRef: подава се надолу, без да се чете ref по време на рендер.
  const [audio, setAudio] = useState<HTMLAudioElement | null>(null);
  const [t, setT] = useState(0);
  const [sviri, setSviri] = useState(false);
  const [tih, setTih] = useState(false);
  const [greshka, setGreshka] = useState(false);
  const [pusnato, setPusnato] = useState(false);
  const [dalzhina, setDalzhina] = useState(AUDIO_SEK);
  // Собственият часовник за „Без звук“: от кое време на разговора и в кой момент (performance.now) е тръгнал.
  const [otchet, setOtchet] = useState({ ot: 0, koga: 0 });

  const tihOt = (ot: number) => setOtchet({ ot, koga: performance.now() });

  const kamTih = (ot: number) => {
    setGreshka(true);
    setTih(true);
    tihOt(ot);
  };

  const sKursor = (a: HTMLAudioElement, x: number) => {
    try {
      a.currentTime = x;
    } catch {
      // Някои браузъри не дават да се мести, преди да има метаданни: тогава записът тръгва от началото.
    }
  };

  const pusniZapisa = (a: HTMLAudioElement, ot: number) => {
    if (Math.abs(a.currentTime - ot) > 0.25) sKursor(a, ot);
    a.play().catch((e: unknown) => {
      // AbortError: паузата е натисната, преди записът да тръгне. Това не е грешка.
      if (e instanceof DOMException && e.name === "AbortError") return;
      kamTih(ot);
    });
  };

  const otNachaloAkoE = () => (t >= dalzhina - 0.05 ? 0 : t);

  const pusni = () => {
    const ot = otNachaloAkoE();
    setT(ot);
    setPusnato(true);
    setSviri(true);
    if (tih || greshka) {
      tihOt(ot);
      return;
    }
    if (audio) pusniZapisa(audio, ot);
    else kamTih(ot);
  };

  const pauza = () => {
    audio?.pause();
    setSviri(false);
  };

  const prevarti = (x: number) => {
    setT(x);
    if (tih) tihOt(x);
    else if (audio) sKursor(audio, x);
  };

  const smeniTih = () => {
    if (!tih) {
      audio?.pause();
      setTih(true);
      const ot = sviri ? t : otNachaloAkoE();
      setT(ot);
      tihOt(ot);
      if (!sviri) {
        setPusnato(true);
        setSviri(true);
      }
      return;
    }
    if (greshka) return;
    setTih(false);
    if (sviri && audio) pusniZapisa(audio, t);
  };

  const otnachalo = () => {
    audio?.pause();
    setSviri(false);
    setT(0);
    if (audio) sKursor(audio, 0);
  };

  const nulirai = () => {
    otnachalo();
    setPusnato(false);
    setTih(greshka);
  };

  const priGreshka = () => kamTih(t);

  const priMetadata = (e: SyntheticEvent<HTMLAudioElement>) => {
    const d = e.currentTarget.duration;
    if (Number.isFinite(d) && d > 0) setDalzhina(d);
  };

  const priKrai = () => {
    setSviri(false);
    setT(dalzhina);
  };

  // Часовникът: докато свири, обновява времето ~20 пъти в секунда (от записа или от собствения часовник).
  useEffect(() => {
    if (!sviri) return;
    let raf = 0;
    const tik = (sega: number) => {
      const x = !tih && audio ? audio.currentTime : Math.max(0, otchet.ot + (sega - otchet.koga) / 1000);
      if (x >= dalzhina) {
        setT(dalzhina);
        setSviri(false);
        return;
      }
      setT(Math.round(x * 20) / 20);
      raf = window.requestAnimationFrame(tik);
    };
    raf = window.requestAnimationFrame(tik);
    return () => window.cancelAnimationFrame(raf);
  }, [sviri, tih, dalzhina, audio, otchet]);

  // Звукът спира, ако компонентът изчезне.
  useEffect(() => () => audio?.pause(), [audio]);

  const razgovor: Razgovor = {
    t,
    sviri,
    tih,
    greshka,
    pusnato,
    dalzhina,
    pusni,
    pauza,
    prevarti,
    smeniTih,
    otnachalo,
    nulirai,
    priGreshka,
    priMetadata,
    priKrai,
  };
  return { razgovor, zakachi: setAudio };
}

/* ───────── страницата ───────── */

export function ZayavkiDemo() {
  const namaleno = useNamalenoDvizhenie();
  const { razgovor, zakachi } = useRazgovor();
  const [agent, setAgent] = useState<boolean[]>(() => KLIENTI.map((k) => k.agent));
  const [otkl, setOtkl] = useState(1);
  const [sega, setSega] = useState(1);

  const zaObazhdane = agent.filter(Boolean).length;

  const idi = (n: number) => {
    setOtkl((o) => Math.max(o, n));
    setSega(n);
    if (n !== 2) razgovor.pauza();
    skroliDo(`stapka-${n}`, !namaleno);
  };

  const chuiRazgovora = (e: MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    setOtkl((o) => Math.max(o, 2));
    setSega(2);
    // play() се вика тук, в самия клик: иначе браузърът може да откаже звука.
    razgovor.pusni();
    skroliDo("stapka-2", !namaleno);
  };

  const otnachalo = () => {
    razgovor.nulirai();
    setAgent(KLIENTI.map((k) => k.agent));
    setOtkl(1);
    setSega(1);
    skroliDo("demo", !namaleno);
  };

  const smeniKlient = (i: number, naAgent: boolean) => {
    if (KLIENTI[i].vZapisa) return;
    setAgent((a) => a.map((x, j) => (j === i ? naAgent : x)));
  };

  return (
    <div className={st.koren}>
      {/* Под страницата (при „ластика“ на iPhone) да е светло, а не тъмният фон на /demo. */}
      <style>{"html,body{background:#f7f6f2;color-scheme:light}"}</style>

      <div className={st.gornaLenta}>
        <div className={st.obvivka}>
          <b>ProMarketing</b> · Демо, приготвено за Велизар · Натур Алимент · 10.12.2026
        </div>
      </div>

      <main>
        {/* 1. Начало */}
        <header className={st.hero}>
          <div className={`${st.obvivka} ${st.heroMrezha}`}>
            <div>
              <p className={st.nadzaglavie}>
                <ZelenaTochka />
                За Велизар · Натур Алимент · производство и разнос на месо
              </p>
              <h1 className={st.h1}>
                AI агент, който всяка сутрин звъни на клиентите ти <span className={st.h1Akcent}>и взима заявките им</span>
              </h1>
              <p className={st.podzaglavie}>
                С Теодор Стоев се чухте в четвъртък. Досега си чувал агент за недвижими имоти и агент на център за гуми. Този тук говори
                за твоята стока: пита за заявката и подсеща какво липсва спрямо миналия път. Накрая предлага промоциите за седмицата.
                Звъни само на клиентите, които си му подал за деня.
              </p>
              <div className={st.heroButoni}>
                <a href="#demo" onClick={chuiRazgovora} className={`${st.btn} ${st.btnGlaven}`}>
                  {PLAY} Чуй разговора
                </a>
              </div>
              <p className={st.sledvashtaStapka}>
                <span className={st.sledvashtaIkona} aria-hidden="true">
                  <Slushalka />
                </span>
                <span>
                  <b>Следващата стъпка:</b> Теодор ще ти пише, за да изберете ден и час за втория разговор.
                </span>
              </p>
            </div>

            <div className={st.heroVizia} aria-hidden="true">
              <div className={st.heroTel}>
                <div className={st.heroEkran}>
                  <p className={st.heroKoi}>Натур Алимент → Грил „Центъра“</p>
                  <p className={st.heroVreme}>
                    <ZelenaTochka />
                    01:12
                  </p>
                  <Valna className={st.heroValna} broi={14} />
                  <div className={st.heroKarta}>
                    <b>Заявка за утре · 5 реда</b>
                    <span className={st.heroLenti}>
                      <span />
                      <span />
                      <span />
                    </span>
                    <VidChip v="zamr" />
                  </div>
                </div>
              </div>
              <span className={st.stiker}>📞 → 🧾 за 1 разговор</span>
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
                  <dd className={st.chisloGolyamo}>
                    {c.ch}
                    {c.ed ? <span className={st.chisloEdinica}>{c.ed}</span> : null}
                  </dd>
                </div>
              ))}
            </dl>
            <ul className={st.tochki}>
              <li>Произвеждате и разнасяте месо, охладено и замразено. Преди 8 години сте започнали от нулата.</li>
              <li>
                Програмата ви има и мобилен вариант, но търговците не го ползват. При клиента е трудно да минат от базата на едната фирма
                в базата на другата.
              </li>
              <li>Затова заявката се пише на лист или във Viber групата, а в офиса я качват на ръка, за да стигне до производството.</li>
              <li>
                Всеки ден решавате при кои клиенти ще мине търговец и на кои ще се звъни. Искаш да подаваш списъка за следващия ден и агентът да
                звъни сам по него.
              </li>
              <li>
                По телефона агентът взима заявката и подсеща какво липсва спрямо предишната. Накрая предлага промоциите, а новите
                продукти остават за търговеца на място.
              </li>
              <li>
                В офиса един човек всеки ден прави анализите в Google таблици: топ клиентите, кой увеличава и кой намалява заявките,
                денят на шофьорите и търговците.
              </li>
            </ul>
            <figure className={st.citat}>
              <blockquote>
                <p>„Да обучим агент, който да има списък с обаждания за деня и по график той да ги излъчва.“</p>
              </blockquote>
              <figcaption>Велизар, 10.12</figcaption>
            </figure>
          </div>
        </section>

        {/* 3. Демото */}
        <Demo
          namaleno={namaleno}
          razgovor={razgovor}
          zakachi={zakachi}
          agent={agent}
          smeniKlient={smeniKlient}
          zaObazhdane={zaObazhdane}
          otkl={otkl}
          sega={sega}
          idi={idi}
          otnachalo={otnachalo}
        />

        {/* 4. Какво се променя в деня ви */}
        <section className={st.sekcia} aria-labelledby="den-z">
          <div className={st.obvivka}>
            <h2 id="den-z" className={st.h2}>
              Какво се променя в деня ви
            </h2>
            <div className={st.sravnenie}>
              <div className={st.sravnenieGlava} aria-hidden="true">
                <span />
                <span>Днес</span>
                <span>С агента</span>
              </div>
              <ol className={st.sravnenieRedove}>
                {SRAVNENIE.map((r) => (
                  <li key={r.kakvo} className={st.sravnenieRed}>
                    <h3 className={st.sravnenieKakvo}>{r.kakvo}</h3>
                    <p className={st.sravnenieDnes}>
                      <span className={st.sravnenieEtiket}>Днес</span>
                      {r.dnes}
                    </p>
                    <p className={st.sravnenieAgent}>
                      <span className={st.sravnenieEtiket}>С агента</span>
                      {r.agent}
                    </p>
                  </li>
                ))}
              </ol>
            </div>
            <p className={st.sekciaAbzac}>
              Човекът, който днес прави анализите, остава свободен за другите процеси. Ти сам каза, че го държиш като резерв за тях, ако работата се увеличи.
            </p>
          </div>
        </section>

        {/* 5. Как агентът научава стоката ти */}
        <section className={`${st.sekcia} ${st.sekciaByala}`} aria-labelledby="uchi-z">
          <div className={st.obvivka}>
            <h2 id="uchi-z" className={st.h2}>
              Как агентът научава стоката ти
            </h2>
            <p className={st.sekciaPod}>От теб трябват три списъка. Останалото го правим ние.</p>
            <ol className={st.triKoloni}>
              {SPISATSI.map((s, i) => (
                <li key={s.ime} className={st.kolona}>
                  <h3 className={st.kolonaZ}>
                    <span className={st.kolonaNomer} aria-hidden="true">
                      {i + 1}
                    </span>
                    {s.ime}
                  </h3>
                  <p>{s.t}</p>
                </li>
              ))}
            </ol>
            <p className={st.sekciaAbzac}>Агентът говори само по това, което си му дал. За всичко останало оставя задача на търговеца.</p>
          </div>
        </section>

        {/* 6. После */}
        <section className={st.sekcia} aria-labelledby="posle-z">
          <div className={st.obvivka}>
            <h2 id="posle-z" className={st.h2}>
              После
            </h2>
            <p className={st.sekciaPod}>Две неща, които могат да се добавят, когато решиш.</p>
            <ul className={st.posle}>
              {[
                [
                  "📍",
                  "GPS-ът и таблицата на шофьорите в същия сутрешен анализ: кой къде е бил, в колко е доставил и колко е събрал",
                ],
                ["📞", "Същият агент може и да вдига, когато клиент звъни сам. Ти каза, че сега ти трябват изходящите обаждания, затова това остава за после."],
              ].map(([emo, t]) => (
                <li key={t}>
                  <span className={st.posleEmo} aria-hidden="true">
                    {emo}
                  </span>
                  <span>{t}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* 7. Въпроси */}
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

        {/* 8. Край */}
        <section className={st.krai} aria-labelledby="krai-z">
          <div className={st.obvivka}>
            <h2 id="krai-z" className={st.kraiZ}>
              Следва{" "}
              <span className={st.kraiAkcent}>
                <ZelenaTochka className={st.kraiTochka} />
                вторият разговор
              </span>
            </h2>
            <p className={st.kraiTekst}>
              Теодор ще ти пише, за да изберете ден и час. На разговора минаваме демото заедно и го нареждаме по твоите клиенти и
              артикули.
            </p>
            <div className={st.kraiButoni}>
              <a className={`${st.btn} ${st.btnSvetal}`} href={`tel:${TEO_TEL}`}>
                📞 Обади се на Теодор
              </a>
              <a className={`${st.btn} ${st.btnKontur}`} href={VIBER}>
                💬 Пиши на Теодор във Viber
              </a>
            </div>
            <p className={st.kraiRed}>
              Теодор Стоев, <a href={`tel:${TEO_TEL}`}>{TEO_VIDIM}</a>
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

function Demo({
  namaleno,
  razgovor,
  zakachi,
  agent,
  smeniKlient,
  zaObazhdane,
  otkl,
  sega,
  idi,
  otnachalo,
}: {
  namaleno: boolean;
  razgovor: Razgovor;
  zakachi: (el: HTMLAudioElement | null) => void;
  agent: boolean[];
  smeniKlient: (i: number, naAgent: boolean) => void;
  zaObazhdane: number;
  otkl: number;
  sega: number;
  idi: (n: number) => void;
  otnachalo: () => void;
}) {
  const sastoyanie = (n: number): StapkaS => (n > otkl ? "zaklyuchena" : n === sega ? "aktivna" : n < sega ? "gotova" : "otvorena");

  return (
    <section id="demo" className={`${st.sekcia} ${st.demo}`} aria-labelledby="demo-z">
      {/* Записът е тук, извън стъпките: съществува още при клика „Чуй разговора“ горе и не изчезва при смяна на стъпка. */}
      <audio
        ref={zakachi}
        preload="metadata"
        src={AUDIO_SRC}
        onError={razgovor.priGreshka}
        onLoadedMetadata={razgovor.priMetadata}
        onEnded={razgovor.priKrai}
      />
      <div className={st.obvivka}>
        <h2 id="demo-z" className={st.h2}>
          Демото: един ден с агента
        </h2>
        <p className={st.sekciaPod}>
          Натисни стъпките една след друга. Клиентите, артикулите и цените са примерни, в системата влизат твоите.
        </p>

        <div className={st.kontroli}>
          <nav aria-label="Стъпките на демото">
            <ol className={st.napredak}>
              {STAPKI.map((s, i) => {
                const n = i + 1;
                return (
                  <li key={s.kratko}>
                    <button
                      type="button"
                      data-s={sastoyanie(n)}
                      aria-current={n === sega ? "step" : undefined}
                      onClick={() => idi(n)}
                    >
                      <span className={st.napredakNomer} aria-hidden="true">
                        {sastoyanie(n) === "gotova" ? <Otmetka /> : n}
                      </span>
                      <span className={st.skrito}>Стъпка {n}: </span>
                      <span>{s.kratko}</span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </nav>
          <button type="button" className={`${st.btn} ${st.btnTih} ${st.btnMalak}`} onClick={otnachalo}>
            ↺ Отначало
          </button>
        </div>

        <div className={st.stapki}>
          <Stapka n={1} s={sastoyanie(1)}>
            <Stapka1 agent={agent} smeni={smeniKlient} zaObazhdane={zaObazhdane} napred={() => idi(2)} />
          </Stapka>
          <Stapka n={2} s={sastoyanie(2)}>
            <Stapka2 razgovor={razgovor} zaObazhdane={zaObazhdane} namaleno={namaleno} napred={() => idi(3)} />
          </Stapka>
          <Stapka n={3} s={sastoyanie(3)}>
            <Stapka3 namaleno={namaleno} napred={() => idi(4)} />
          </Stapka>
          <Stapka n={4} s={sastoyanie(4)}>
            <Stapka4 namaleno={namaleno} zaObazhdane={zaObazhdane} otnachalo={otnachalo} />
          </Stapka>
        </div>
      </div>
    </section>
  );
}

type StapkaS = "zaklyuchena" | "aktivna" | "gotova" | "otvorena";

function Stapka({ n, s, children }: { n: number; s: StapkaS; children: ReactNode }) {
  const otkljuchena = s !== "zaklyuchena";
  return (
    <section id={`stapka-${n}`} className={st.stapka} data-s={s} aria-labelledby={`stapka-${n}-z`}>
      <span className={st.vazel} aria-hidden="true">
        {s === "gotova" ? <Otmetka /> : n}
      </span>
      <h3 id={`stapka-${n}-z`} className={st.stapkaZ}>
        <span className={st.stapkaNomer}>Стъпка {n}</span>
        <span className={st.stapkaIme}>{STAPKI[n - 1].ime}</span>
      </h3>
      {otkljuchena ? <div className={st.stapkaTyalo}>{children}</div> : null}
    </section>
  );
}

/* ───────── стъпка 1: вечерта ───────── */

function Stapka1({
  agent,
  smeni,
  zaObazhdane,
  napred,
}: {
  agent: boolean[];
  smeni: (i: number, naAgent: boolean) => void;
  zaObazhdane: number;
  napred: () => void;
}) {
  const priTargovec = agent.length - zaObazhdane;
  return (
    <>
      <p className={st.tekstStapka}>
        Отваряш списъка за утре и отбелязваш при кои клиенти ще мине търговец. На всички останали звъни агентът. Променяш го
        всеки ден, както решиш.
      </p>
      <div className={st.dvoyno}>
        <div className={st.karta}>
          <p className={st.kartaGlava}>
            <b>Списък за утре</b>
          </p>
          <ul className={st.spisak}>
            {KLIENTI.map((k, i) => {
              const naAgent = agent[i];
              return (
                <li key={k.ime} className={st.spisakRed} data-agent={naAgent ? "1" : undefined}>
                  <span className={st.spisakIme}>
                    <b>{k.ime}</b>
                    <span className={st.spisakMeta}>
                      последна заявка: {k.den}
                      {k.vZapisa ? <span className={st.vZapisa}>в записа</span> : null}
                    </span>
                  </span>
                  <span className={st.izbor} role="group" aria-label={k.ime}>
                    <button
                      type="button"
                      aria-pressed={!naAgent}
                      disabled={k.vZapisa}
                      onClick={() => smeni(i, false)}
                    >
                      🚗 Търговец
                    </button>
                    <button
                      type="button"
                      aria-pressed={naAgent}
                      disabled={k.vZapisa}
                      onClick={() => smeni(i, true)}
                    >
                      📞 Агентът
                    </button>
                  </span>
                </li>
              );
            })}
          </ul>
          <p className={st.broyach} aria-live="polite">
            <span>🚗 При търговец: {priTargovec}</span>
            <span aria-hidden="true"> · </span>
            <span>📞 За обаждане: {zaObazhdane}</span>
          </p>
        </div>

        <div className={st.kolonaDeistvie}>
          <div className={st.karta}>
            <p className={st.kartaGlava}>
              <b>Промоции за седмицата</b>
            </p>
            <div className={st.kartaTyalo}>
              <ul className={st.promocii}>
                {PROMOCII.map((p) => (
                  <li key={p.ime} className={st.promo} data-v={p.vid}>
                    {p.vid === "zamr" ? "❄ " : ""}
                    {p.ime} · <b>{p.cena}</b>
                  </li>
                ))}
              </ul>
              <p className={st.dreben}>Сменяш ги сам всяка седмица. Агентът ги казва на всеки клиент.</p>
            </div>
          </div>
          <p className={st.dreben}>Часовете за звънене ги задаваш ти, например от 8:30 до 10:30.</p>
          <button type="button" className={`${st.btn} ${st.btnGlaven}`} onClick={napred}>
            Готово, пусни обажданията
          </button>
        </div>
      </div>
    </>
  );
}

/* ───────── стъпка 2: обаждането ───────── */

function Stapka2({
  razgovor,
  zaObazhdane,
  namaleno,
  napred,
}: {
  razgovor: Razgovor;
  zaObazhdane: number;
  namaleno: boolean;
  napred: () => void;
}) {
  const { t, sviri, tih, greshka, pusnato, dalzhina } = razgovor;
  const chatRef = useRef<HTMLDivElement>(null);

  const vidimi = REPLIKI.filter((r) => r.t0 <= t).length;
  const aktivna = REPLIKI.findIndex((r) => r.t0 <= t && t < r.t1);
  const predi = vidimi === 0 && !sviri;
  const redoveSega = ZAYAVKA.filter((r) => t >= REPLIKI[r.pri].t0 + r.sled);
  const zadacha = t >= REPLIKI[ZADACHA_PRI].t0;
  const potvardena = t >= REPLIKI[POTVARDENA_PRI].t1;
  const izpratena = t >= REPLIKI[POTVARDENA_PRI].t1 + IZPRATENA_SLED;
  const slusha = aktivna === SLUSHA_PRI;
  const krai = t >= REPLIKI[POSLEDNA].t1;
  const posleden = redoveSega[redoveSega.length - 1];
  const procent = dalzhina > 0 ? Math.min(100, (t / dalzhina) * 100) : 0;

  // Новото балонче: скролва само рамката на разговора, не цялата страница.
  useEffect(() => {
    const el = chatRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: namaleno ? "auto" : "smooth" });
  }, [vidimi, namaleno]);

  const lenta = (e: ChangeEvent<HTMLInputElement>) => razgovor.prevarti(Number(e.target.value));

  return (
    <>
      <p className={st.tekstStapka}>Агентът минава списъка един по един. Това е обаждането до грил „Центъра“.</p>
      <div className={st.razgovorMrezha}>
        <div className={st.razgovorKolona}>
          <div className={st.tel2}>
            <div className={st.pleyar}>
              <div className={st.pleyarGore}>
                <span className={st.obazhdane}>
                  <ZelenaTochka pulsira={sviri} />
                  <span>Обаждане 1 от {zaObazhdane} · Грил „Центъра“</span>
                </span>
                <span className={st.aiGlas}>🤖 AI глас</span>
              </div>
              <div className={st.pleyarSreda}>
                <button
                  type="button"
                  className={st.pusniBtn}
                  onClick={sviri ? razgovor.pauza : razgovor.pusni}
                  data-sviri={sviri ? "1" : undefined}
                >
                  <span className={st.pusniIkona} aria-hidden="true">
                    {sviri ? (
                      <svg viewBox="0 0 20 20" width="18" height="18">
                        <rect x="4.5" y="3.5" width="4" height="13" rx="1.2" fill="currentColor" />
                        <rect x="11.5" y="3.5" width="4" height="13" rx="1.2" fill="currentColor" />
                      </svg>
                    ) : (
                      <svg viewBox="0 0 20 20" width="18" height="18">
                        <path d="M6 3.8v12.4a.8.8 0 0 0 1.2.7l10-6.2a.8.8 0 0 0 0-1.4l-10-6.2a.8.8 0 0 0-1.2.7z" fill="currentColor" />
                      </svg>
                    )}
                  </span>
                  {sviri ? "Пауза" : "Пусни разговора"}
                </button>
              </div>
              <div className={st.lentaRed}>
                <input
                  type="range"
                  className={st.lenta}
                  min={0}
                  max={dalzhina}
                  step={0.1}
                  value={Math.min(t, dalzhina)}
                  onChange={lenta}
                  aria-label="Превъртане на разговора"
                  aria-valuetext={`${mmss(t)} от ${mmss(dalzhina)}`}
                  style={{ "--p": `${procent}%` } as CSSProperties}
                />
                <span className={st.vreme} aria-hidden="true">
                  {mmss(t)} / {mmss(dalzhina)}
                </span>
              </div>
              <div className={st.pleyarDolu}>
                <button
                  type="button"
                  className={st.pleyarBtn}
                  aria-pressed={tih}
                  disabled={greshka}
                  onClick={razgovor.smeniTih}
                >
                  Без звук
                </button>
                <button type="button" className={st.pleyarBtn} onClick={razgovor.otnachalo}>
                  ↺ Отначало
                </button>
              </div>
              <p className={st.zvukNe} role="status">
                {greshka && pusnato ? "Звукът не тръгна, показваме разговора с текст." : ""}
              </p>
            </div>

            {/* На телефона: заявката като лента под плейъра, за да се вижда новият ред, без да се скролва. */}
            <div className={st.kompaktna} aria-hidden="true">
              <span className={st.kompaktnaZ}>🧾 {redoveSega.length} {redove(redoveSega.length)}</span>
              <span key={redoveSega.length} className={st.kompaktnaRed}>
                {izpratena
                  ? "→ Изпратена в офиса"
                  : potvardena
                    ? "✓ Потвърдена от клиента"
                    : posleden
                      ? `${posleden.artikul} · ${posleden.kg} кг`
                      : slusha
                        ? "слуша…"
                        : ""}
              </span>
            </div>

            {/* tabIndex: рамката се скролва, затова трябва да може да се стигне и с клавиатурата. */}
            <div ref={chatRef} className={st.chat} role="log" aria-label="Разговорът" tabIndex={0}>
              {predi ? (
                <>
                  <Balon koi={REPLIKI[0].koi} tekst={REPLIKI[0].tekst} priglusheno />
                  <p className={st.chatPodskazka}>Натисни {PLAY}, за да чуеш разговора</p>
                </>
              ) : (
                REPLIKI.slice(0, vidimi).map((r, i) => (
                  <Balon key={i} koi={r.koi} tekst={r.tekst} aktivna={i === aktivna && sviri} />
                ))
              )}
            </div>
          </div>
          <p className={st.aiRed}>🤖 Гласовете на агента и на клиента в записа са генерирани с AI. Клиентът е примерен.</p>
        </div>

        <div className={st.zayavkaKolona}>
          <div className={st.zayavka}>
            <p className={st.kartaGlava}>
              <b>Заявка за утре · Грил „Центъра“</b>
            </p>
            <div className={st.zayavkaTyalo} aria-live="polite">
              {redoveSega.length === 0 ? (
                <p className={st.zayavkaPrazno}>
                  Заявката се пълни, докато говорят
                  {slusha ? (
                    <span className={st.slusha}>
                      <Valna broi={3} />
                      слуша…
                    </span>
                  ) : null}
                </p>
              ) : (
                <ul className={st.zayavkaRedove}>
                  {redoveSega.map((r) => (
                    <li key={r.artikul} className={st.zayavkaRed}>
                      <span className={st.zayavkaArtikul}>
                        <b>{r.artikul}</b> · <span className={st.kg}>{r.kg} кг</span>
                      </span>
                      <span className={st.chipove}>
                        <VidChip v={r.vid} />
                        <FirmaChip f={r.firma} />
                        {r.etiket === "podseteno" ? <span className={st.etiket}>🔔 подсетено от агента</span> : null}
                        {r.etiket === "promo" ? <span className={st.etiket}>🏷 промоция</span> : null}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              {potvardena ? (
                <div className={st.status}>
                  <span className={st.statusOk}>✓ Потвърдена от клиента</span>
                  {izpratena ? <span className={st.statusPratena}>→ Изпратена в офиса</span> : null}
                </div>
              ) : null}
            </div>
          </div>
          <div aria-live="polite">
            {zadacha ? <p className={st.zadacha}>🚗 Задача за търговеца: грил „Центъра“ пита за телешки шол</p> : null}
          </div>
        </div>
      </div>

      <div aria-live="polite">
        {krai ? (
          <div className={st.sled}>
            <ul className={st.malkiChisla}>
              <li>
                <b>5</b> реда в заявката
              </li>
              <li>
                <b>1</b> подсетен от агента
              </li>
              <li>
                <b>1</b> от промоциите
              </li>
              <li>
                <b>1</b> задача за търговеца
              </li>
            </ul>
            <button type="button" className={`${st.btn} ${st.btnGlaven}`} onClick={napred}>
              Виж я в офиса
            </button>
          </div>
        ) : null}
      </div>
    </>
  );
}

function Balon({
  koi,
  tekst,
  aktivna,
  priglusheno,
}: {
  koi: "agent" | "klient";
  tekst: string;
  aktivna?: boolean;
  priglusheno?: boolean;
}) {
  return (
    <div
      className={st.balon}
      data-koi={koi}
      data-aktivna={aktivna ? "1" : undefined}
      data-priglusheno={priglusheno ? "1" : undefined}
    >
      <span className={st.balonKoi}>
        {koi === "agent" ? "Ели · AI агент" : "Клиент"}
        {aktivna ? <Valna /> : null}
      </span>
      <p>{tekst}</p>
    </div>
  );
}

/* ───────── стъпка 3: офисът ───────── */

function Stapka3({ namaleno, napred }: { namaleno: boolean; napred: () => void }) {
  const [prateno, setPrateno] = useState<Chetene>("chaka");
  const [filtar, setFiltar] = useState<0 | FirmaN>(0);
  const [potvardeni, setPotvardeni] = useState<string[]>([]);

  useEffect(() => {
    if (prateno !== "chete") return;
    const tm = window.setTimeout(() => setPrateno("gotovo"), 1000);
    return () => window.clearTimeout(tm);
  }, [prateno]);

  const vsichki = OFIS.filter((r) => !r.nov || prateno === "gotovo");
  const vidimi = vsichki.filter((r) => filtar === 0 || r.firma === filtar);
  const f1 = vidimi.filter((r) => r.firma === 1).length;
  const f2 = vidimi.filter((r) => r.firma === 2).length;
  const vsichkiPotvardeni = vidimi.length > 0 && vidimi.every((r) => potvardeni.includes(r.id));
  const broyach =
    filtar === 0
      ? `${vidimi.length} ${redove(vidimi.length)} · Фирма 1: ${f1} · Фирма 2: ${f2}`
      : `${vidimi.length} ${redove(vidimi.length)} · Фирма ${filtar}: ${filtar === 1 ? f1 : f2}`;

  const potvardi = () => setPotvardeni((p) => [...new Set([...p, ...vidimi.map((r) => r.id)])]);

  const FILTRI: { f: 0 | FirmaN; ime: string }[] = [
    { f: 0, ime: "Всички" },
    { f: 1, ime: "Фирма 1" },
    { f: 2, ime: "Фирма 2" },
  ];

  return (
    <>
      <p className={st.tekstStapka}>
        Заявката от обаждането вече е в общата таблица. Системата знае кой артикул от коя фирма е и я разделя сама. Търговецът
        пише своите заявки на същото място: отваря системата на телефона си, избира клиента и пише или диктува в едно поле, без
        да сменя база.
      </p>
      <div className={st.ofisMrezha}>
        <div className={st.kolonaDeistvie}>
          <div className={st.malakTel}>
            <p className={st.malakTelGlava}>Телефонът на търговеца · нова заявка</p>
            <p className={st.telPole}>
              <span>Клиент</span>
              Механа „Старата круша“
            </p>
            <p className={st.telPole}>
              <span>Заявка · пише или диктува 🎤</span>
              кайма 15, свински врат 10, бутчета замразени 20
            </p>
            <div aria-live="polite">
              {prateno === "chete" ? (
                <p className={st.cheteTel}>
                  <span className={st.spinnerMalak} aria-hidden="true" />
                  чете…
                </p>
              ) : null}
              {prateno === "gotovo" ? (
                <p className={st.prieta}>
                  ✓ Приета · {PRATENI_REDA} {redove(PRATENI_REDA)} · разделена по фирми
                </p>
              ) : null}
            </div>
          </div>
          <button
            type="button"
            className={`${st.btn} ${st.btnGlaven}`}
            onClick={() => setPrateno(namaleno ? "gotovo" : "chete")}
            disabled={prateno !== "chaka"}
          >
            Изпрати заявката
          </button>
          <p className={st.dreben}>
            Това е страница в телефона на търговеца. Отваря се от икона на екрана, без инсталиране и без избор на фирма.
          </p>
        </div>

        <div className={st.karta}>
          <div className={st.tablicaGlava}>
            <b id="tablica-z">Заявки за утре</b>
            <div className={st.filtri} role="group" aria-label="Филтър по фирма">
              {FILTRI.map((x) => (
                <button key={x.f} type="button" aria-pressed={filtar === x.f} onClick={() => setFiltar(x.f)}>
                  {x.ime}
                </button>
              ))}
            </div>
          </div>

          {/* Широк екран: таблица. Телефон: един ред = една карта (без хоризонтален скрол). */}
          <table className={st.tablica} aria-labelledby="tablica-z">
            <thead>
              <tr>
                <th scope="col">Клиент</th>
                <th scope="col">Артикул</th>
                <th scope="col" className={st.kgKol}>
                  Кг
                </th>
                <th scope="col">Охл./замр.</th>
                <th scope="col">Фирма</th>
                <th scope="col">Откъде</th>
              </tr>
            </thead>
            <tbody>
              {vidimi.map((r) => {
                const ok = potvardeni.includes(r.id);
                return (
                  <tr key={r.id} data-nov={r.nov ? "1" : undefined} data-ok={ok ? "1" : undefined}>
                    <td>{r.klient}</td>
                    <td>
                      <b>{r.artikul}</b>
                    </td>
                    <td className={st.kgKol}>{r.kg}</td>
                    <td>
                      <VidChip v={r.vid} />
                    </td>
                    <td>
                      <FirmaChip f={r.firma} />
                    </td>
                    <td>
                      <span className={st.otkade}>{r.ot === "agent" ? "📞 агентът" : "🚗 търговец"}</span>
                      {ok ? <span className={st.vProizvodstvo}>✓ В производството</span> : null}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          <ul className={st.redKarti} aria-labelledby="tablica-z">
            {vidimi.map((r) => {
              const ok = potvardeni.includes(r.id);
              return (
                <li key={r.id} className={st.redKarta} data-nov={r.nov ? "1" : undefined} data-ok={ok ? "1" : undefined}>
                  <span className={st.redKartaKlient}>{r.klient}</span>
                  <span className={st.redKartaArtikul}>
                    <b>{r.artikul}</b> · <span className={st.kg}>{r.kg} кг</span>
                  </span>
                  <span className={st.chipove}>
                    <VidChip v={r.vid} />
                    <FirmaChip f={r.firma} />
                    <span className={st.otkade}>{r.ot === "agent" ? "📞 агентът" : "🚗 търговец"}</span>
                  </span>
                  {ok ? <span className={st.vProizvodstvo}>✓ В производството</span> : null}
                </li>
              );
            })}
          </ul>

          <p className={st.broyachTablica} aria-live="polite">
            {broyach}
          </p>
        </div>
      </div>

      <div className={st.ofisDolu}>
        <button type="button" className={`${st.btn} ${st.btnGlaven}`} onClick={potvardi} disabled={vsichkiPotvardeni}>
          {vsichkiPotvardeni ? "Потвърдено" : "Потвърди към производството"}
        </button>
        <p className={st.dreben}>Как редовете влизат в програмата ви зависи от нея. Гледаме го заедно още в началото.</p>
        <button type="button" className={`${st.btn} ${st.btnVtori}`} onClick={napred}>
          Виж сутрешния анализ
        </button>
      </div>
    </>
  );
}

/* ───────── стъпка 4: анализът ───────── */

function Stapka4({
  namaleno,
  zaObazhdane,
  otnachalo,
}: {
  namaleno: boolean;
  zaObazhdane: number;
  otnachalo: () => void;
}) {
  const ref = useRef<HTMLDListElement>(null);
  const [vidyano, setVidyano] = useState(false);
  const [p, setP] = useState(0);
  const [vapros, setVapros] = useState<number | null>(null);
  const [bukvi, setBukvi] = useState(0);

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

  // Числата броят нагоре веднъж, когато отчетът влезе в екрана.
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

  // Отговорът се изписва знак по знак.
  useEffect(() => {
    if (vapros === null) return;
    if (bukvi >= PITANIA[vapros].o.length) return;
    const tm = window.setTimeout(() => setBukvi((b) => b + 1), BUKVA_MS);
    return () => window.clearTimeout(tm);
  }, [vapros, bukvi]);

  const ease = namaleno ? 1 : 1 - Math.pow(1 - p, 3);

  const plochki: { n: number; t: string; pod?: string; vid?: "akcent" }[] = [
    { n: zaObazhdane, t: "Обаждания" },
    { n: Math.max(0, zaObazhdane - 1), t: "Взети заявки", vid: "akcent" },
    { n: zaObazhdane > 0 ? 1 : 0, t: "Не вдигна", pod: "отива при търговеца" },
    { n: 3, t: "Редове от подсещане" },
    { n: 4, t: "Редове от промоциите" },
    { n: 2, t: "Задачи за търговците" },
  ];

  const pitai = (i: number) => {
    setVapros(i);
    setBukvi(namaleno ? PITANIA[i].o.length : 0);
  };

  const otgovor = vapros === null ? "" : PITANIA[vapros].o;

  return (
    <>
      <p className={st.tekstStapka}>
        Всяка сутрин в 8:00 получаваш анализа за предишния ден, без някой да го сглобява на ръка. Можеш и да го питаш с думи.
        Това тук са примери. Ти казваш какво да следи и го разширяваме, когато ти потрябва още нещо.
      </p>
      <div className={st.otchet}>
        <div className={st.otchetGlava}>
          <b>Анализ за вчера · 8:00</b>
          <span>примерни числа</span>
        </div>

        <dl ref={ref} className={st.plochki}>
          {plochki.map((x) => (
            <div key={x.t} className={st.plochka} data-vid={x.vid}>
              <dt>{x.t}</dt>
              <dd className={st.plochkaChislo}>{Math.round(x.n * ease)}</dd>
              {x.pod ? <dd className={st.plochkaPod}>{x.pod}</dd> : null}
            </div>
          ))}
        </dl>

        <div className={st.otchetBlokove}>
          <section className={st.blok} aria-labelledby="blok-malko">
            <h4 id="blok-malko" className={st.blokZ}>
              По-малка заявка от обичайното
            </h4>
            <ul className={st.blokRedove}>
              <li>
                <span>
                  <b>Магазин „Кварталът“</b> · 30 % под обичайното за последните 4 седмици
                </span>
                <span className={st.zaPoseshtenie}>за посещение</span>
              </li>
              <li>
                <span>
                  <b>Столова „Заводска“</b> · без заявка от 9 дни
                </span>
                <span className={st.zaPoseshtenie}>за посещение</span>
              </li>
            </ul>
          </section>

          <section className={st.blok} aria-labelledby="blok-shofyori">
            <h4 id="blok-shofyori" className={st.blokZ}>
              Шофьори
            </h4>
            <p className={st.blokTekst}>14 доставки · 1 разминаване между събрана сума и фактура (12 €)</p>
          </section>

          <section className={`${st.blok} ${st.blokPitai}`} aria-labelledby="blok-pitai">
            <h4 id="blok-pitai" className={st.blokZ}>
              Питай го
            </h4>
            <p className={st.dreben}>Примерни отговори. В системата смята по твоите данни.</p>
            <div className={st.pitania}>
              {PITANIA.map((x, i) => (
                <button key={x.v} type="button" aria-pressed={vapros === i} onClick={() => pitai(i)}>
                  {x.v}
                </button>
              ))}
            </div>
            {vapros !== null ? (
              <p className={st.otgovor}>
                <span aria-hidden="true">
                  {otgovor.slice(0, bukvi)}
                  {bukvi < otgovor.length ? <span className={st.kursor} /> : null}
                </span>
              </p>
            ) : null}
            <p className={st.skrito} aria-live="polite">
              {otgovor}
            </p>
          </section>
        </div>
      </div>

      <div className={st.kraiDemo}>
        <button type="button" className={`${st.btn} ${st.btnVtori}`} onClick={otnachalo}>
          ↺ Отначало
        </button>
      </div>
    </>
  );
}

"use client";

import { useEffect, useMemo, useState, type MouseEvent } from "react";
import {
  KLIENT,
  KLIENTI,
  PROMO_NACHALO,
  chasNaDena,
  hhmm,
  napraviGrafik,
  obobshti,
  redoveDuma,
  redoveOtObazhdane,
  sabitiaOtObazhdane,
  type PromoSast,
  type Red,
  type Sabitie,
} from "./danni";
import { EkranAnaliz } from "./EkranAnaliz";
import { EkranObazhdania } from "./EkranObazhdania";
import { EkranPromocii } from "./EkranPromocii";
import { EkranSpisak } from "./EkranSpisak";
import { EkranZayavki } from "./EkranZayavki";
import {
  PLAY,
  Slushalka,
  Valna,
  VidChip,
  ZelenaTochka,
  skroliDo,
  useNamalenoDvizhenie,
} from "./obshti";
import { AUDIO_SRC } from "./razgovor";
import { Dokazatelstva, Smetka } from "./Sekcii";
import { EKRANI, type EkranId, type Sistema } from "./tipove";
import { useRazgovor } from "./useRazgovor";
import st from "./zayavki.module.css";
import { DemoDiorama } from "@/components/scena3d/demo/DemoDiorama";
import dk from "@/components/scena3d/demo/zakachane.module.css";

/* Демото за Велизар (Натур Алимент), v2: системата, която получава, пусната за един работен ден.
   Цялото състояние е тук; екраните само четат и викат действията. Всички числа идват от danni.ts. */

const TEO_TEL = "+359878555890";
const TEO_VIDIM = "0878 555 890";
const VIBER = "viber://chat?number=%2B359878555890";
const TIK_MS = 100;

const CHISLA: { ch: string; ed?: string; t: string }[] = [
  { ch: "8", ed: " г.", t: "на пазара, от нулата" },
  { ch: "2", ed: " фирми", t: "две бази в една програма" },
  { ch: "2 + 1", t: "търговци, третият се обучава" },
  { ch: "2", ed: " пъти", t: "доставка до клиент, минимум" },
];

const SRAVNENIE: { kakvo: string; dnes: string; agent: string }[] = [
  {
    kakvo: "Заявката при клиента",
    dnes: "На лист или във Viber групата",
    agent:
      "Търговецът я пише в системата от телефона си, в едно поле, без смяна на база",
  },
  {
    kakvo: "Клиентите без посещение",
    dnes: "Прозвънявате ги вие",
    agent: "Звъни агентът по списъка за деня",
  },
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
  {
    kakvo: "Анализът",
    dnes: "Един човек го прави всеки ден в Google таблици",
    agent: "Идва сам в 8:00",
  },
];

/** Само това, което демото вече показа. По едно изречение за всяка роля. */
const NAKRATKO: [string, string][] = [
  [
    "Ти",
    "В 8:00 анализът за вчера идва на телефона ти и можеш да го питаш с думи.",
  ],
  [
    "Офисът",
    "Заявките от агента и от търговците са в една таблица, разделени по фирми, с готов лист за производството.",
  ],
  [
    "Търговците",
    "Пишат или диктуват заявката от телефона в едно поле и получават задачите от обажданията.",
  ],
  [
    "Клиентите ти",
    "Агентът им звъни сутрин, взима заявката, подсеща за пропуснатото и казва промоциите.",
  ],
];

const SPISATSI: { ime: string; t: string }[] = [
  {
    ime: "Артикулите",
    t: "Номенклатурата с мерните единици, охладено или замразено, и от коя фирма е всеки артикул.",
  },
  {
    ime: "Клиентите",
    t: "Обектите с телефон, дните им за доставка и последните им заявки.",
  },
  {
    ime: "Промоциите",
    t: "Продуктите за седмицата с цените. Сменяш ги сам от едно място.",
  },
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
  [
    "Така ли ще звучи агентът по телефона?",
    "Гласа го избираме заедно. В записа тук е един от вариантите.",
  ],
];

const agentNachalo = (): Record<string, boolean> =>
  Object.fromEntries(KLIENTI.map((k) => [k.id, k.agent]));

/* ───────── страницата ───────── */

export function ZayavkiDemo() {
  const namaleno = useNamalenoDvizhenie();
  const { razgovor, zakachi } = useRazgovor();

  // „Резултатът първо“: демото се отваря на таблото с обажданията.
  const [ekran, setEkran] = useState<EkranId>("obazhdania");
  const [vidyani, setVidyani] = useState<EkranId[]>(["obazhdania"]);
  const [agent, setAgent] = useState<Record<string, boolean>>(agentNachalo);
  const [promo, setPromo] = useState<PromoSast>(PROMO_NACHALO);
  const [tablo, setTablo] = useState({ ms: 0, iska: false, pusnato: false });
  const [izbrano, setIzbrano] = useState<string | null>(null);
  const [targovski, setTargovski] = useState<Record<string, Red[]>>({});
  const [potvardeni, setPotvardeni] = useState<string[]>([]);
  const [choveshki, setChoveshki] = useState<Sabitie[]>([]);

  /* ── всичко, което се смята (един източник) ── */
  const obazhdania = useMemo(() => KLIENTI.filter((k) => agent[k.id]), [agent]);
  const { slotove, obshto, denKrai } = useMemo(
    () => napraviGrafik(obazhdania),
    [obazhdania],
  );
  const redove = useMemo<Red[]>(
    () => [
      ...obazhdania.flatMap(redoveOtObazhdane),
      ...Object.entries(targovski)
        .filter(([id]) => !agent[id])
        .flatMap(([, r]) => r),
    ],
    [obazhdania, targovski, agent],
  );
  const ob = useMemo(() => obobshti(obazhdania, redove), [obazhdania, redove]);
  const sabitiaAgent = useMemo(
    () => slotove.flatMap(sabitiaOtObazhdane),
    [slotove],
  );

  // При намалено движение таблото е направо завършено.
  const ms = namaleno ? obshto : Math.min(tablo.ms, obshto);
  const teche =
    tablo.iska && !namaleno && ekran === "obazhdania" && ms < obshto;

  // Един часовник за таблото. Тече само докато екранът е „Обаждания“; спира се и се чисти при всяка смяна.
  useEffect(() => {
    if (!teche) return;
    let posledno = performance.now();
    const id = window.setInterval(() => {
      const sega = performance.now();
      const d = sega - posledno;
      posledno = sega;
      setTablo((t) => ({ ...t, ms: Math.min(obshto, t.ms + d) }));
    }, TIK_MS);
    return () => window.clearInterval(id);
  }, [teche, obshto]);

  /* ── действията ── */
  const idi = (e: EkranId, skroli = true) => {
    setEkran(e);
    setVidyani((v) => (v.includes(e) ? v : [...v, e]));
    if (e !== "obazhdania") razgovor.pauza();
    if (skroli) skroliDo("sistema", !namaleno);
  };

  const pusniSutrinta = () => {
    setTablo((t) => ({
      ms: t.ms >= obshto ? 0 : t.ms,
      iska: true,
      pusnato: true,
    }));
  };
  const pauza = () => setTablo((t) => ({ ...t, iska: false }));
  const pusniPak = () => {
    razgovor.pauza();
    setIzbrano(null);
    setTablo({ ms: 0, iska: true, pusnato: true });
  };
  const napravoKraya = () =>
    setTablo({ ms: obshto, iska: false, pusnato: true });

  const izberi = (id: string) => {
    if (id !== "gril") razgovor.pauza();
    setIzbrano(id);
  };

  const smeniKlient = (id: string, naAgent: boolean) => {
    if (KLIENT[id].vZapisa) return;
    setAgent((a) => ({ ...a, [id]: naAgent }));
    // Нов списък = нова сутрин: таблото тръгва отначало.
    setTablo({ ms: 0, iska: false, pusnato: false });
    setIzbrano(null);
  };

  const chasChovek = (n: number) => hhmm(denKrai + 15 * 60 + n * 7 * 60);

  const potvardi = (ids: string[]) => {
    if (ids.length === 0) return;
    setPotvardeni((p) => [...new Set([...p, ...ids])]);
    setChoveshki((c) => [
      ...c,
      {
        id: `p${c.length}`,
        chas: chasChovek(c.length),
        koi: "chovek",
        tekst: `Офисът потвърди ${ids.length} ${redoveDuma(ids.length)}`,
      },
    ]);
  };

  const izpratiTargovec = (klientId: string, r: Red[]) => {
    const k = KLIENT[klientId];
    setTargovski((t) => ({ ...t, [klientId]: r }));
    setPotvardeni((p) => p.filter((id) => !id.startsWith(`${klientId}-t`)));
    setChoveshki((c) => [
      ...c,
      {
        id: `t${c.length}`,
        chas: chasChovek(c.length),
        koi: "chovek",
        tekst: `Търговец ${k.targovec} изпрати заявка от ${k.ime} · ${r.length} ${redoveDuma(r.length)}`,
      },
    ]);
  };

  const otnachalo = () => {
    razgovor.nulirai();
    setAgent(agentNachalo());
    setPromo(PROMO_NACHALO);
    setTablo({ ms: 0, iska: false, pusnato: false });
    setIzbrano(null);
    setTargovski({});
    setPotvardeni([]);
    setChoveshki([]);
    setVidyani([]);
    idi("obazhdania");
  };

  // От началото на страницата: право на таблото, и то тръгва.
  const kamSutrinta = (e: MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    idi("obazhdania");
    pusniSutrinta();
  };

  // От началото на страницата: картата на първото обаждане и записът.
  const kamZapisa = (e: MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    setEkran("obazhdania");
    setTablo({ ms: obshto, iska: false, pusnato: true });
    setIzbrano("gril");
    // play() се вика тук, в самия клик: иначе браузърът може да откаже звука.
    razgovor.pusni();
    skroliDo("karta-obazhdane", !namaleno);
  };

  const s: Sistema = {
    namaleno,
    razgovor,
    agent,
    smeniKlient,
    promo,
    setPromo,
    obazhdania,
    slotove,
    obshto,
    denKrai,
    ms,
    teche,
    pusnato: tablo.pusnato,
    pusniSutrinta,
    pauza,
    pusniPak,
    napravoKraya,
    izbrano,
    izberi,
    redove,
    potvardeni,
    potvardi,
    izpratiTargovec,
    targovski,
    sabitiaAgent,
    choveshki,
    ob,
    idi,
  };

  const chasovnik: Record<EkranId, string> = {
    spisak: "Понеделник 18:40",
    obazhdania: `Вторник ${hhmm(chasNaDena(slotove, ms))}`,
    zayavki: `Вторник ${hhmm(denKrai + 15 * 60)}`,
    analiz: "Сряда 08:00",
    promocii: "Понеделник 09:10",
  };

  const nomer = EKRANI.findIndex((x) => x.id === ekran);
  const sledvasht = EKRANI[nomer + 1];
  const tekusht = EKRANI[nomer];

  return (
    <div className={st.koren}>
      {/* Под страницата (при „ластика“ на iPhone) да е светло, а не тъмният фон на /demo. */}
      <style>{"html,body{background:#f7f6f2;color-scheme:light}"}</style>

      <div className={st.gornaLenta}>
        <div className={st.obvivka}>
          <b>ProMarketing</b> · Демо, приготвено за Велизар · Натур Алимент ·
          10.12.2026
        </div>
      </div>

      <main>
        {/* 1. Начало */}
        <header className={st.hero}>
          <div className={`${st.obvivka} ${st.heroMrezha}`}>
            <div className={dk.gore}>
              <p className={st.nadzaglavie}>
                <ZelenaTochka />
                За Велизар · Натур Алимент · производство и разнос на месо
              </p>
              <h1 className={st.h1}>
                AI агент, който всяка сутрин звъни на клиентите ти{" "}
                <span className={st.h1Akcent}>и взима заявките им</span>
              </h1>
              <DemoDiorama tema="zayavki" ton="svetlo" kade="telefon" className={dk.podH1} />
              <p className={st.podzaglavie}>
                С Теодор Стоев се чухте в четвъртък. Досега си чувал агент за
                недвижими имоти и агент на център за гуми. Този тук говори за
                твоята стока: пита за заявката и подсеща какво липсва спрямо
                миналия път. Накрая предлага промоциите за седмицата. Звъни само
                на клиентите, които си му подал за деня.
              </p>
              <div className={st.heroButoni}>
                <a
                  href="#sistema"
                  onClick={kamSutrinta}
                  className={`${st.btn} ${st.btnGlaven}`}
                >
                  {PLAY} Пусни сутринта
                </a>
                <a
                  href="#sistema"
                  onClick={kamZapisa}
                  className={`${st.btn} ${st.btnVtori}`}
                >
                  Чуй разговора
                </a>
              </div>
              <p className={st.heroPod}>
                Гледаш как агентът звъни на 6 примерни клиента и как заявките им
                идват в офиса.
              </p>
              <p className={st.sledvashtaStapka}>
                <span className={st.sledvashtaIkona} aria-hidden="true">
                  <Slushalka />
                </span>
                <span>
                  <b>Следващата стъпка:</b> Теодор ще ти пише, за да изберете
                  ден и час за втория разговор.
                </span>
              </p>
            </div>

            <div className={dk.kolona}>
              <DemoDiorama tema="zayavki" ton="svetlo" kade="desktop" />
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
                    {c.ed ? (
                      <span className={st.chisloEdinica}>{c.ed}</span>
                    ) : null}
                  </dd>
                </div>
              ))}
            </dl>
            <ul className={st.tochki}>
              <li>
                Произвеждате и разнасяте месо, охладено и замразено. Преди 8
                години сте започнали от нулата.
              </li>
              <li>
                Програмата ви има и мобилен вариант, но търговците не го
                ползват. При клиента е трудно да минат от базата на едната фирма
                в базата на другата.
              </li>
              <li>
                Затова заявката се пише на лист или във Viber групата, а в офиса
                я качват на ръка, за да стигне до производството.
              </li>
              <li>
                Всеки ден решавате при кои клиенти ще мине търговец и на кои ще
                се звъни. Искаш да подаваш списъка за следващия ден и агентът да
                звъни сам по него.
              </li>
              <li>
                По телефона агентът взима заявката и подсеща какво липсва спрямо
                предишната. Накрая предлага промоциите, а новите продукти
                остават за търговеца на място.
              </li>
              <li>
                В офиса един човек всеки ден прави анализите в Google таблици:
                топ клиентите, кой увеличава и кой намалява заявките, денят на
                шофьорите и търговците.
              </li>
            </ul>
            <figure className={st.citat}>
              <blockquote>
                <p>
                  „Да обучим агент, който да има списък с обаждания за деня и по
                  график той да ги излъчва.“
                </p>
              </blockquote>
              <figcaption>Велизар, 10.12</figcaption>
            </figure>
          </div>
        </section>

        {/* 3. Демото: системата за един работен ден */}
        <section className={`${st.sekcia} ${st.demo}`} aria-labelledby="demo-z">
          <div className={st.obvivka}>
            <h2 id="demo-z" className={st.h2}>
              Твоята система за един работен ден
            </h2>
            <p className={st.sekciaPod}>
              Минавай екраните един след друг или натискай където искаш.
              Клиентите, артикулите и цените са примерни, в системата влизат
              твоите.
            </p>

            {/* Записът е тук, извън екраните: съществува още при клика горе и не изчезва при смяна на екран. */}
            <audio
              ref={zakachi}
              preload="metadata"
              src={AUDIO_SRC}
              onError={razgovor.priGreshka}
              onLoadedMetadata={razgovor.priMetadata}
              onEnded={razgovor.priKrai}
            />

            <div id="sistema" className={st.sistema}>
              <div className={st.sistemaGlava}>
                <p className={st.sistemaIme}>
                  <span className={st.sistemaLogo} aria-hidden="true">
                    НА
                  </span>
                  <span>
                    <b>Натур Алимент</b> · заявки
                  </span>
                </p>
                <p className={st.sistemaChas}>
                  <span className={st.skrito}>Часът в демото: </span>
                  {chasovnik[ekran]}
                </p>
              </div>

              <div className={st.sistemaTyalo}>
                <nav className={st.meniu} aria-label="Екраните на системата">
                  <ul>
                    {EKRANI.map((x) => (
                      <li key={x.id}>
                        <button
                          type="button"
                          aria-current={x.id === ekran ? "page" : undefined}
                          onClick={() => idi(x.id, false)}
                        >
                          <span className={st.meniuIme}>
                            {x.ime}
                            {vidyani.includes(x.id) ? (
                              <span className={st.meniuOtmetka}>
                                <span aria-hidden="true">✓</span>
                                <span className={st.skrito}>, видян</span>
                              </span>
                            ) : null}
                          </span>
                          <span className={st.meniuZa}>{x.zaKogo}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </nav>

                <div className={st.ekran} aria-labelledby="ekran-z">
                  <h3 id="ekran-z" className={st.ekranZ}>
                    {tekusht.ime}
                    <span>{tekusht.zaKogo}</span>
                  </h3>
                  {ekran === "spisak" ? <EkranSpisak s={s} /> : null}
                  {ekran === "obazhdania" ? <EkranObazhdania s={s} /> : null}
                  {ekran === "zayavki" ? <EkranZayavki s={s} /> : null}
                  {ekran === "analiz" ? <EkranAnaliz s={s} /> : null}
                  {ekran === "promocii" ? <EkranPromocii s={s} /> : null}

                  <div className={st.vodach}>
                    <p className={st.vodachBroi}>
                      Екран {nomer + 1} от {EKRANI.length}
                    </p>
                    {sledvasht ? (
                      <button
                        type="button"
                        className={`${st.btn} ${st.btnGlaven}`}
                        onClick={() => idi(sledvasht.id)}
                      >
                        Следваща стъпка: {sledvasht.ime}
                      </button>
                    ) : (
                      <button
                        type="button"
                        className={`${st.btn} ${st.btnGlaven}`}
                        onClick={() => skroliDo("smetka", !namaleno)}
                      >
                        Следваща стъпка: сметни го с твоите числа
                      </button>
                    )}
                    <button
                      type="button"
                      className={`${st.btn} ${st.btnTih} ${st.btnMalak}`}
                      onClick={otnachalo}
                    >
                      ↺ Демото отначало
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 4. Накратко: какво получаваш (частта, която може да препрати) */}
        <section className={st.sekcia} aria-labelledby="nakratko-z">
          <div className={st.obvivka}>
            <h2 id="nakratko-z" className={st.h2}>
              Накратко: какво получаваш
            </h2>
            <dl className={st.nakratko}>
              {NAKRATKO.map(([koi, kakvo]) => (
                <div key={koi}>
                  <dt>{koi}</dt>
                  <dd>{kakvo}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* 5. Сметни го */}
        <div id="smetka" className={st.kotva}>
          <Smetka />
        </div>

        {/* 5. Какво се променя в деня ви */}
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
              Човекът, който днес прави анализите, остава свободен за другите
              процеси. Ти сам каза, че го държиш като резерв за тях, ако
              работата се увеличи.
            </p>
          </div>
        </section>

        {/* 6. Как агентът научава стоката ти */}
        <section
          className={`${st.sekcia} ${st.sekciaByala}`}
          aria-labelledby="uchi-z"
        >
          <div className={st.obvivka}>
            <h2 id="uchi-z" className={st.h2}>
              Как агентът научава стоката ти
            </h2>
            <p className={st.sekciaPod}>
              От теб трябват три списъка. Останалото го правим ние.
            </p>
            <ol className={st.triKoloni}>
              {SPISATSI.map((x, i) => (
                <li key={x.ime} className={st.kolona}>
                  <h3 className={st.kolonaZ}>
                    <span className={st.kolonaNomer} aria-hidden="true">
                      {i + 1}
                    </span>
                    {x.ime}
                  </h3>
                  <p>{x.t}</p>
                </li>
              ))}
            </ol>
            <p className={st.sekciaAbzac}>
              Агентът говори само по това, което си му дал. За всичко останало
              оставя задача на търговеца.
            </p>
          </div>
        </section>

        {/* 7. Това вече работи при други */}
        <Dokazatelstva />

        {/* 8. После */}
        <section
          className={`${st.sekcia} ${st.sekciaPosle}`}
          aria-labelledby="posle-z"
        >
          <div className={st.obvivka}>
            <h2 id="posle-z" className={st.h2}>
              После
            </h2>
            <p className={st.sekciaPod}>
              Две неща, които могат да се добавят, когато решиш.
            </p>
            <ul className={st.posle}>
              {[
                [
                  "📍",
                  "GPS-ът и таблицата на шофьорите в същия сутрешен анализ: кой къде е бил, в колко е доставил и колко е събрал",
                ],
                [
                  "📞",
                  "Същият агент може и да вдига, когато клиент звъни сам. Ти каза, че сега ти трябват изходящите обаждания, затова това остава за после.",
                ],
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

        {/* 9. Въпроси */}
        <section
          className={`${st.sekcia} ${st.sekciaVaprosi}`}
          aria-labelledby="vaprosi-z"
        >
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

        {/* 10. Край */}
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
              Теодор ще ти пише, за да изберете ден и час. На разговора минаваме
              демото заедно и го нареждаме по твоите клиенти и артикули.
            </p>
            <div className={st.kraiButoni}>
              <a
                className={`${st.btn} ${st.btnSvetal}`}
                href={`tel:${TEO_TEL}`}
              >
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
        <div className={st.obvivka}>
          ProMarketing · AI автоматизации за фирми · 🌐 petevai.com ·
          promarketing.pw
        </div>
      </footer>
    </div>
  );
}

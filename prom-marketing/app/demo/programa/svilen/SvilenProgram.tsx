"use client";

import { useEffect, useState, type MouseEvent } from "react";
import { CeniSekcia } from "./Ceni";
import { OFERTI, type Dejnost } from "./danni";
import { PLAY, skroliDo, useNamalenoDvizhenie } from "./obshti";
import { MiniOferta, NACHALNA, OfertaSekcia, planOferta, type OfSast } from "./Oferta";
import { PostSekcia } from "./Post";
import { SaitSekcia } from "./Sait";
import { AiSekcia, KlientiSekcia, ReklamiSekcia, SaobshteniaSekcia, UchimSekcia, VaprosiSekcia } from "./Sekcii";
import st from "./svilen.module.css";
import { DemoDiorama } from "@/components/scena3d/demo/DemoDiorama";
import dk from "@/components/scena3d/demo/zakachane.module.css";

/* Страницата „какво получаваш“ за Свилен (Езера и градини – СЕД), след офертата във Viber.
   Едно състояние за превключвателя „Езера и градини / Подвижни стени“ (офертата, сайтът, цените)
   и едно за уау-то (офертата от гласово), защото бутоните в началото и в края го пускат. */

const IVAILO_TEL = "tel:+359877399963";
const IVAILO_VIBER = "viber://chat?number=%2B359877399963";

const KOTVI: { id: string; ime: string }[] = [
  { id: "oferta", ime: "Офертата" },
  { id: "sait", ime: "Сайтът" },
  { id: "ceni", ime: "Цените" },
  { id: "postove", ime: "Постовете" },
  { id: "saobshtenia", ime: "Съобщенията" },
  { id: "reklama", ime: "Рекламата" },
  { id: "ai", ime: "AI-ят" },
  { id: "klienti", ime: "Клиентите ни" },
  { id: "vaprosi", ime: "Въпроси" },
];

/* Само казаното на разговора, в реда, в който говорихме (най-дългата тема е първа). */
const CHUHME: { tekst: string; kam: string; kamIme: string }[] = [
  {
    tekst: "Хората, които те намират в интернет, не разбират от сайта с какво точно се занимаваш: подвижни стени или озеленяване.",
    kam: "sait",
    kamIme: "Сайтът с два входа",
  },
  { tekst: "ChatGPT ти пише офертите бързо, ама не ги прави както ги искаш.", kam: "oferta", kamIme: "Офертата от гласово" },
  {
    tekst: "Цените на пазара се сменят бързо и не смогваш да следиш кой на какви цени работи. Искаш актуалните цени.",
    kam: "ceni",
    kamIme: "Цените всеки понеделник",
  },
  { tekst: "„Скаран съм с компютъра.“", kam: "ai", kamIme: "Всичко става с говорене" },
];

export function SvilenProgram() {
  const namaleno = useNamalenoDvizhenie();
  const [dejnost, setDejnost] = useState<Dejnost>("ezera");
  const [of, setOf] = useState<OfSast>(NACHALNA);

  const krai = planOferta(OFERTI[dejnost]).length;
  const tEf = namaleno ? krai : of.za === dejnost ? of.t : of.t > 0 || of.vurvi ? krai : 0;
  const vidimo: OfSast = of.za === dejnost ? of : { ...NACHALNA, za: dejnost, t: tEf };

  // Уау-то: една стъпка на таймер, докато офертата е готова. Спира само.
  useEffect(() => {
    if (namaleno || !of.vurvi || of.za !== dejnost) return;
    const plan = planOferta(OFERTI[of.za]);
    if (of.t >= plan.length) return;
    const id = window.setTimeout(() => {
      setOf((s) => {
        if (s.za !== of.za || s.t !== of.t || !s.vurvi) return s;
        const t = s.t + 1;
        return { ...s, t, vurvi: t < plan.length };
      });
    }, plan[of.t]);
    return () => window.clearTimeout(id);
  }, [of, dejnost, namaleno]);

  const pusni = (d: Dejnost) => {
    setOf({ za: d, t: namaleno ? planOferta(OFERTI[d]).length : 0, vurvi: !namaleno, pdf: false, prateno: false });
  };

  const gotova = (s: OfSast): OfSast => (s.za === dejnost ? { ...s, t: krai, vurvi: false } : { ...NACHALNA, za: dejnost, t: krai });

  const kamOfertata = () => {
    pusni(dejnost);
    skroliDo("oferta-kontroli", !namaleno);
  };

  const kam = (id: string) => (e: MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    skroliDo(id, !namaleno);
  };

  return (
    <div className={st.koren}>
      {/* Под страницата (при „ластика“ на iPhone) да е светло, а не тъмният фон на /demo. */}
      <style>{"html,body{background:#eef2ea;color-scheme:light}"}</style>

      <main>
        {/* 1. Начало */}
        <header className={st.hero}>
          <div className={`${st.obvivka} ${st.heroMrezha}`}>
            <div className={dk.gore}>
              <p className={st.nadzaglavie}>За Свилен · Езера и градини – СЕД · Русе</p>
              <h1 className={st.h1}>Оферта от едно гласово и сайт, който хората разбират за 5 секунди</h1>
              <DemoDiorama tema="gradina" ton="svetlo" kade="telefon" className={dk.podH1} />
              <p className={st.podzaglavie}>
                Свиленчо, говорихме днес по телефона. Ето нагледно какво получаваш и какво казват хората, за които вече го правим.
              </p>
              <a href="#oferta" className={`${st.btn} ${st.btnVoda} ${st.heroBtn}`} onClick={(e) => {
                  e.preventDefault();
                  kamOfertata();
                }}>
                {PLAY} Виж офертата от гласово
              </a>
            </div>
            <div className={dk.kolona}>
              <DemoDiorama tema="gradina" ton="svetlo" kade="desktop" />
              <div className={st.heroMini} aria-hidden="true">
              <MiniOferta dejnost={dejnost} />
            </div>
            </div>
          </div>
          <nav className={st.kotvi} aria-label="Разделите на страницата">
            <ul>
              {KOTVI.map((k) => (
                <li key={k.id}>
                  <a href={`#${k.id}`} onClick={kam(k.id)}>
                    {k.ime}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </header>

        {/* 2. Това чухме от теб */}
        <section className={`${st.sekcia} ${st.sekciaBjala}`} aria-labelledby="chuhme-z">
          <div className={st.obvivka}>
            <h2 id="chuhme-z" className={st.h2}>
              Това чухме от теб
            </h2>
            <ul className={st.chuhme}>
              {CHUHME.map((c) => (
                <li key={c.kam}>
                  <p>{c.tekst}</p>
                  <a href={`#${c.kam}`} onClick={kam(c.kam)}>
                    ↓ {c.kamIme}
                  </a>
                </li>
              ))}
            </ul>
            <p className={st.primerniEkrani}>Примерни екрани. В системата влизат твоите цени, снимки и клиенти.</p>
          </div>
        </section>

        {/* 3. Уау-то */}
        <OfertaSekcia
          dejnost={dejnost}
          smeni={setDejnost}
          sast={vidimo}
          tEf={tEf}
          namaleno={namaleno}
          pusni={pusni}
          pokazhi={() => setOf(gotova)}
          setPdf={() => setOf((s) => ({ ...gotova(s), pdf: true }))}
          setPrateno={() => setOf((s) => ({ ...gotova(s), prateno: true }))}
        />

        <SaitSekcia dejnost={dejnost} smeni={setDejnost} />
        <CeniSekcia dejnost={dejnost} smeni={setDejnost} />
        <PostSekcia namaleno={namaleno} />
        <SaobshteniaSekcia />
        <ReklamiSekcia />
        <AiSekcia />
        <UchimSekcia />
        <KlientiSekcia />
        <VaprosiSekcia />

        {/* Край: повтаря върха */}
        <section className={st.krai} aria-labelledby="krai-z">
          <div className={`${st.obvivka} ${st.kraiMrezha}`}>
            <MiniOferta dejnost={dejnost} />
            <div>
              <h2 id="krai-z" className={st.kraiZ}>
                Въпрос или „да“?
              </h2>
              <p className={st.kraiTekst}>Пиши ми във Viber или ми звънни.</p>
              <div className={st.kraiButoni}>
                <a href={IVAILO_VIBER} className={`${st.btn} ${st.btnViber}`}>
                  💬 Пиши на Ивайло във Viber
                </a>
                <a href={IVAILO_TEL} className={`${st.btn} ${st.btnBjal}`}>
                  📞 Обади се на Ивайло
                </a>
                <a href="#oferta" className={`${st.btn} ${st.btnPrazen}`} onClick={(e) => {
                  e.preventDefault();
                  kamOfertata();
                }}>
                  ⟲ Виж офертата от гласово пак
                </a>
              </div>
              <p className={st.kraiRed}>Ивайло Петев · ProMarketing · +359 877 399 963</p>
            </div>
          </div>
        </section>
      </main>

      <footer className={st.dolu}>
        <div className={st.obvivka}>ProMarketing · AI автоматизации за фирми · 🌐 petevai.com · promarketing.pw</div>
      </footer>
    </div>
  );
}

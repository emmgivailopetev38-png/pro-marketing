"use client";

import dynamic from "next/dynamic";
import { useState, type MouseEvent } from "react";
import { DOKUMENTI } from "./danni";
import { EkranDokumenti, LENTA_KRAI, type Lenta } from "./EkranDokumenti";
import { EKRANI, PLAY, STAPKI, skroliDo, useNamalenoDvizhenie, useTiker, type EkranId, type Sistema } from "./obshti";
import { Chuhme, Dokazatelstva, DolnaLenta, IVAYLO, KakSeUchi, MiniOtchet, Nakratko, Posle, Sravnenie, Vaprosi } from "./Sekcii";
import { Krai } from "./Krai";
import st from "./ina.module.css";
import ss from "./sistema.module.css";
import { DemoDiorama } from "@/components/scena3d/demo/DemoDiorama";
import dk from "@/components/scena3d/demo/zakachane.module.css";

/* Демото за Ина: един неин работен ден с AI на компютъра. Цялото състояние е тук.
   Екраните след първия се зареждат мързеливо. Всички числа идват от danni.ts. */

const Zarezhda = () => <p className={ss.zarezhda}>Зарежда…</p>;
const EkranPoshta = dynamic(() => import("./EkranPoshta"), { loading: Zarezhda });
const EkranNap = dynamic(() => import("./EkranNap"), { loading: Zarezhda });
const EkranFakturi = dynamic(() => import("./EkranFakturi"), { loading: Zarezhda });
const EkranOtchet = dynamic(() => import("./EkranOtchet"), { loading: Zarezhda });

const NACHALO: Lenta = { ms: 0, teche: false, pusnata: false };

export function InaDemo() {
  const namaleno = useNamalenoDvizhenie();
  const [ekran, setEkran] = useState<EkranId>("dokumenti");
  const [stapka, setStapka] = useState(0);
  const [vidyani, setVidyani] = useState<EkranId[]>(["dokumenti"]);
  const [samSi, setSamSi] = useState(true);
  const [reshenie, setReshenie] = useState<Sistema["reshenie"]>(null);
  const [snimani, setSnimani] = useState<string[]>([]);
  const [napGotovo, setNapGotovo] = useState(false);
  const [pismaOdobreni, setPismaOdobreni] = useState(false);
  const [fakturiOdobreni, setFakturiOdobreni] = useState(false);
  const [lenta, setLenta] = useState<Lenta>(NACHALO);
  const [snimaiOtvoren, setSnimaiOtvoren] = useState(false);

  useTiker(lenta.teche, (dt) =>
    setLenta((l) => (l.ms + dt >= LENTA_KRAI ? { ms: LENTA_KRAI, teche: false, pusnata: true } : { ...l, ms: l.ms + dt })),
  );

  const pusni = () =>
    setLenta((l) =>
      l.pusnata ? l : namaleno ? { ms: LENTA_KRAI, teche: false, pusnata: true } : { ms: 0, teche: true, pusnata: true },
    );
  const pauza = () => setLenta((l) => ({ ...l, teche: !l.teche && l.ms < LENTA_KRAI }));
  const krai = () => setLenta({ ms: LENTA_KRAI, teche: false, pusnata: true });
  const otnachaloLenta = () => {
    setReshenie(null);
    setLenta(namaleno ? { ms: LENTA_KRAI, teche: false, pusnata: true } : { ms: 0, teche: true, pusnata: true });
  };

  const otvori = (id: EkranId) => {
    setEkran(id);
    setVidyani((v) => (v.includes(id) ? v : [...v, id]));
  };

  const idiStapka = (i: number) => {
    const x = STAPKI[i];
    setStapka(i);
    otvori(x.ekran);
    if (x.deystvie === "pusni" || x.deystvie === "snimai") pusni();
    if (x.deystvie === "snimai") setSnimaiOtvoren(true);
  };

  const izberiEkran = (id: EkranId) => {
    otvori(id);
    const i = STAPKI.findIndex((x) => x.ekran === id);
    setStapka(id === "dokumenti" ? (lenta.pusnata ? Math.max(1, Math.min(stapka, 2)) : 0) : i);
  };

  const kamSutrinta = (e: MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    idiStapka(1);
    // На телефон скачаме направо при документите, за да се вижда как AI ги чете.
    const telefon = window.matchMedia("(max-width: 700px)").matches;
    skroliDo(telefon ? "ina-sutrin" : "sistema", !namaleno);
  };

  const otnachalo = () => {
    setEkran("dokumenti");
    setStapka(0);
    setVidyani(["dokumenti"]);
    setReshenie(null);
    setSnimani([]);
    setNapGotovo(false);
    setPismaOdobreni(false);
    setFakturiOdobreni(false);
    setSnimaiOtvoren(false);
    setLenta(NACHALO);
    skroliDo("sistema", !namaleno);
  };

  const s: Sistema = {
    namaleno,
    samSi,
    setSamSi,
    reshenie,
    setReshenie,
    snimani,
    dobaviSnimka: (id) => setSnimani((x) => (x.includes(id) ? x : [...x, id])),
    napGotovo,
    setNapGotovo,
    pismaOdobreni,
    setPismaOdobreni,
    fakturiOdobreni,
    setFakturiOdobreni,
    lentaGotova: lenta.ms >= LENTA_KRAI,
  };

  const tekE = EKRANI.findIndex((x) => x.id === ekran);
  const tekS = STAPKI[stapka];
  const sledS = STAPKI[stapka + 1];

  return (
    <div className={st.koren}>
      {/* Под страницата (при „ластика“ на iPhone) да е светло, а не тъмният фон на /demo. */}
      <style>{"html,body{background:#f6f4ef;color-scheme:light}"}</style>

      <div className={st.gornaLenta}>
        <div className={st.obvivka}>
          <b>ProMarketing</b> · Демо, приготвено за Ина · 18.12.2026
        </div>
      </div>

      <main>
        <header className={st.hero}>
          <div className={`${st.obvivka} ${st.heroMrezha}`}>
            <div>
              <p className={st.nadzaglavie}>За Ина · счетоводна кантора</p>
              <h1 className={st.h1}>
                Документите се въвеждат сами. <span className={st.h1Akcent}>Ти само ги проверяваш.</span>
              </h1>
              <DemoDiorama tema="schetovodstvo" ton="svetlo" kade="telefon" className={dk.podH1} />
              <p className={st.podzaglavie}>Чухме се в петък. Ето как ще изглежда един твой ден с AI на компютъра.</p>
              <a href="#sistema" onClick={kamSutrinta} className={st.btnGlaven}>
                {PLAY} Пусни сутринта
              </a>
              <p className={st.heroPod}>{DOKUMENTI.length} примерни документа влизат за около 30 секунди. Гледаш как AI ги чете и ги въвежда.</p>
              <p className={st.sledvashta}>
                <b>Следващата стъпка:</b> пипни го на спокойствие и ми кажи кое ти хареса най-много.
              </p>
            </div>
            <div className={dk.kolona}>
              <DemoDiorama tema="schetovodstvo" ton="svetlo" kade="desktop" />
              <div className={st.heroVizia}>
              <MiniOtchet />
            </div>
            </div>
          </div>
        </header>

        <Chuhme />

        <section className={`${st.sekcia} ${st.demoSekcia}`} aria-labelledby="demo-ina">
          <div className={st.obvivka}>
            <h2 id="demo-ina" className={st.h2}>
              Един твой ден с AI на компютъра
            </h2>
            <p className={st.sekciaPod}>
              Минавай стъпките една след друга или натискай екраните. Фирмите, документите и сумите са примерни. В твоята система са
              твоите.
            </p>

            <div id="sistema" className={ss.sistema}>
              <div className={ss.glava}>
                <p className={ss.glavaIme}>
                  <span className={ss.logo} aria-hidden="true">
                    И
                  </span>
                  <span>
                    <b>Кантора</b> · AI на твоя компютър
                  </span>
                </p>
                <p className={ss.glavaDyasno}>
                  <span className={ss.simulacia}>{PLAY} Симулация на един ден</span>
                  <span className={ss.chas}>
                    <span className={ss.skrito}>Часът в демото: </span>
                    {EKRANI[tekE].chas}
                  </span>
                </p>
              </div>

              <nav className={ss.meniu} aria-label="Екраните на системата">
                <ul>
                  {EKRANI.map((x) => (
                    <li key={x.id}>
                      <button type="button" aria-current={x.id === ekran ? "page" : undefined} onClick={() => izberiEkran(x.id)}>
                        <span className={ss.meniuIme}>
                          <span aria-hidden="true">{x.ikona}</span> {x.ime}
                          {vidyani.includes(x.id) ? (
                            <span className={ss.meniuOtmetka}>
                              <span aria-hidden="true"> ✓</span>
                              <span className={ss.skrito}>, видян</span>
                            </span>
                          ) : null}
                        </span>
                        <span className={ss.meniuZa}>{x.zaKogo}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </nav>

              <div className={ss.tyalo}>
                <h3 className={ss.ekranZaglavie}>
                  {EKRANI[tekE].ikona} {EKRANI[tekE].ime} <span>· {EKRANI[tekE].zaKogo}</span>
                </h3>
                {ekran === "dokumenti" ? (
                  <EkranDokumenti
                    s={s}
                    lenta={lenta}
                    pusni={() => idiStapka(1)}
                    pauza={pauza}
                    krai={krai}
                    otnachalo={otnachaloLenta}
                    snimaiOtvoren={snimaiOtvoren}
                    setSnimaiOtvoren={(v) => {
                      setSnimaiOtvoren(v);
                      if (v) setStapka(2);
                    }}
                  />
                ) : null}
                {ekran === "poshta" ? <EkranPoshta /> : null}
                {ekran === "nap" ? <EkranNap s={s} /> : null}
                {ekran === "fakturi" ? <EkranFakturi s={s} /> : null}
                {ekran === "otchet" ? <EkranOtchet s={s} /> : null}
              </div>

              <div className={ss.vodach}>
                <div className={ss.vodachTekst}>
                  <p className={ss.vodachBroi}>
                    Екран {tekE + 1} от {EKRANI.length} · стъпка {stapka + 1} от {STAPKI.length}
                  </p>
                  <p className={ss.vodachZaglavie}>{tekS.zaglavie}</p>
                  <p className={ss.vodachPodskazka}>{tekS.podskazka}</p>
                </div>
                <div className={ss.vodachButoni}>
                  {stapka > 0 ? (
                    <button type="button" className={ss.btnMalak} onClick={() => idiStapka(stapka - 1)}>
                      ← Назад
                    </button>
                  ) : null}
                  {sledS ? (
                    <button type="button" className={ss.btnGlavenMalak} onClick={() => idiStapka(stapka + 1)}>
                      Следваща стъпка →
                    </button>
                  ) : (
                    <button type="button" className={ss.btnMalak} onClick={otnachalo}>
                      ⟲ Пусни отначало
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        <Nakratko />
        <Sravnenie />
        <KakSeUchi />
        <Dokazatelstva />
        <Posle />
        <Vaprosi />
        <Krai otnachalo={otnachalo} kontakt={IVAYLO} />
      </main>
      <DolnaLenta />
    </div>
  );
}

"use client";

import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";
import { stilTema, type Tema } from "./cvetove";
import { Kalkulator } from "./Kalkulator";
import { KitKontekst } from "./kontekst";
import { Krai, DolnaLenta } from "./Krai";
import { useMalkoDvizhenie, useNaTelefon, useVideni } from "./kuki";
import { Nachalo } from "./Nachalo";
import { NADPISI } from "./nadpisi";
import { ID_LENTA, Rama } from "./Rama";
import { Chuhme, DnesS, Dokazatelstva, KakSeUchi, Nakratko, Posle, Sekcia, Vaprosi } from "./sekcii";
import type { DemoDanni } from "./tipove";
import type { Den } from "./useDen";
import o from "./osnova.module.css";

/* Цялата страница в реда от закона: Начало → Това чухме → демото → Накратко → Днес / Със системата → сметката →
   Как се учи → доказателства → После → Въпроси → Край → долна лента. Празна секция не се рисува. */

export function DemoStranica({
  danni,
  ekrani,
  kartina,
  tema,
  akcent,
  podredba,
  den,
  priPusni,
  priOtnachalo,
}: {
  danni: DemoDanni;
  /** id на екран → съдържанието му. */
  ekrani: Record<string, ReactNode>;
  /** Готовият резултат: стои в Началото и пак в Края. */
  kartina?: ReactNode;
  tema: Tema;
  akcent?: string;
  /** Началото на компютър: картинката до текста или широка под него. */
  podredba?: "do" | "pod";
  /** useDen на уау екрана (първия): бутонът в Началото го пуска, часовникът върви с него. */
  den?: Den;
  /** Ако уау-то е друго: какво пуска бутонът в Началото. */
  priPusni?: () => void;
  /** Нулира собственото състояние на демото. */
  priOtnachalo?: () => void;
}) {
  const n = NADPISI[danni.obrashtenie];
  const naTelefon = useNaTelefon();
  const malko = useMalkoDvizhenie();
  const stapki = (naTelefon ? undefined : danni.vodach.kompyutar) ?? danni.vodach.telefon;
  const parva = stapki[0];
  const [id, setId] = useState(parva.id);
  const { videni, vidyah, nanovo } = useVideni(parva.id);
  const [skok, setSkok] = useState(0);
  const [krag, setKrag] = useState(0);
  const nakratkoRef = useRef<HTMLElement>(null);
  const stapka = stapki.find((s) => s.id === id) ?? parva;
  const uauEkran = parva.ekran;
  const plavno = malko ? "auto" : "smooth";

  const otvoriStapka = (nova: string) => {
    const s = stapki.find((x) => x.id === nova);
    if (!s) return;
    if (s.ekran !== uauEkran) den?.spri();
    setId(s.id);
    vidyah(s.id);
    setSkok((x) => x + 1);
  };
  const otvoriEkran = (ekran: string) => {
    const s = stapki.find((x) => x.ekran === ekran);
    if (s) otvoriStapka(s.id);
  };

  /* След смяна: на телефона екранът застава под лентата, а посоченото място (cel) влиза пред очите и светва. */
  const cel = stapka.cel;
  useEffect(() => {
    if (!skok) return;
    const t = window.setTimeout(() => {
      const ekran = document.getElementById(ID_LENTA);
      const mishena = cel ? document.getElementById(cel) : null;
      if (!ekran) return;
      const niska = window.matchMedia("(max-width: 899px)").matches;
      const e = ekran.getBoundingClientRect();
      const m = mishena?.getBoundingClientRect();
      if (m && m.top - e.top + Math.min(m.height, 240) > window.innerHeight - 150) mishena?.scrollIntoView({ behavior: plavno, block: "center" });
      else (niska ? ekran : ekran.parentElement)?.scrollIntoView({ behavior: plavno, block: "start" });
      if (!mishena) return;
      mishena.dataset.cel = "da";
      window.setTimeout(() => delete mishena.dataset.cel, 1800);
    }, 60);
    return () => window.clearTimeout(t);
  }, [skok, cel, plavno]);

  const zapochni = () => {
    otvoriStapka(parva.id);
    if (den && !den.gotovo) den.pusni();
    priPusni?.();
  };

  const napred = () => {
    const sled = stapki[stapki.findIndex((s) => s.id === stapka.id) + 1];
    if (sled) otvoriStapka(sled.id);
    else nakratkoRef.current?.scrollIntoView({ behavior: plavno, block: "start" });
  };

  const otnachalo = () => {
    den?.otnachalo();
    priOtnachalo?.();
    setId(parva.id);
    nanovo();
    setKrag((x) => x + 1);
    window.scrollTo({ top: 0, behavior: plavno });
  };

  const ekranDanni = danni.ekrani.find((e) => e.id === stapka.ekran);
  const chas = (stapka.ekran === uauEkran ? den?.chas : undefined) || ekranDanni?.chas || den?.chas || "08:00";
  const z = { ...n, ...danni.zaglaviya };

  const sekcii: { id: keyof NonNullable<DemoDanni["zaglaviya"]>; ima: boolean; t: ReactNode }[] = [
    { id: "nakratko", ima: danni.nakratko.length > 0, t: <Nakratko redove={danni.nakratko} /> },
    { id: "dnesS", ima: danni.dnesS.redove.length > 0, t: <DnesS danni={danni.dnesS} /> },
    { id: "kalkulator", ima: !!danni.kalkulator, t: danni.kalkulator ? <Kalkulator danni={danni.kalkulator} /> : null },
    { id: "kakSeUchi", ima: danni.kakSeUchi.length > 0, t: <KakSeUchi redove={danni.kakSeUchi} /> },
    { id: "dokazatelstva", ima: !!danni.dokazatelstva?.length, t: <Dokazatelstva redove={danni.dokazatelstva ?? []} /> },
    { id: "posle", ima: danni.posle.length > 0, t: <Posle redove={danni.posle} /> },
    { id: "vaprosi", ima: danni.vaprosi.length > 0, t: <Vaprosi redove={danni.vaprosi} /> },
  ];

  return (
    <KitKontekst.Provider value={{ n, otvori: otvoriEkran }}>
      <div className={o.koren} style={stilTema(tema, akcent)} data-tema={tema}>
        <Nachalo danni={danni} zapochni={zapochni} kartina={kartina} podredba={podredba} />
        {danni.chuhme.length ? (
          <Sekcia id="chuhme" zaglavie={z.chuhme}>
            <Chuhme redove={danni.chuhme} />
          </Sekcia>
        ) : null}

        <section id="demo" className={`${o.sekcia} ${o.ton} ${o.demo}`} aria-labelledby="demo-z">
          <div className={o.obvivka}>
            <h2 id="demo-z" className={o.h2}>
              {danni.rama.zaglavie}
            </h2>
            <p className={o.uvod}>{danni.rama.uvod}</p>
            <Fragment key={krag}>
              <Rama rama={danni.rama} ekrani={danni.ekrani} stapki={stapki} stapka={stapka} videni={videni} sadarzhanie={ekrani} chas={chas} otvoriEkran={otvoriEkran} otvoriStapka={otvoriStapka} napred={napred} kamNakratko={n.kamNakratko} />
            </Fragment>
          </div>
        </section>

        {sekcii
          .filter((s) => s.ima)
          .map((s, i) => (
            <Sekcia key={s.id} id={s.id} zaglavie={z[s.id]} ton={i % 2 === 1} ref={i === 0 ? nakratkoRef : undefined}>
              {s.t}
            </Sekcia>
          ))}

        <Krai danni={danni} otnachalo={otnachalo} kartina={kartina} />
        <DolnaLenta />
      </div>
    </KitKontekst.Provider>
  );
}

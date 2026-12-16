"use client";

/* eslint-disable @next/next/no-img-element -- малки снимки, оптимизирани предварително */
import dynamic from "next/dynamic";
import { useCallback, useRef, useState, type KeyboardEvent } from "react";
import o from "./osnova.module.css";
import st from "./vitrina.module.css";
import { IMG, KATEGORII, KONTAKT, PEKARNA, PRODUKTI, type Kategoriya } from "./danni";
import { Lenivo3D } from "./Lenivo3D";
import { AiTochka } from "./AiTochka";
import { ProduktList } from "./ProduktList";
import { PROMO } from "./sklad";

const Vitrina3D = dynamic(() => import("./Vitrina3D"), { ssr: false, loading: () => <div className={st.triZarezhda}>Палим лампите на витрината…</div> });

/** Уау 2: витрината като в магазина. Отгоре 3D, отдолу табелките по категории (работят и без 3D). */
export function Vitrina() {
  const [kat, setKat] = useState<Kategoriya>("susheni");
  const [izbran, setIzbran] = useState<string | null>(null);
  const tabove = useRef<HTMLDivElement>(null);
  const izberi = useCallback((id: string) => setIzbran(id), []);

  function strelki(e: KeyboardEvent) {
    const i = KATEGORII.findIndex((k) => k.id === kat);
    const n = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : -1;
    if (n < 0 || n >= KATEGORII.length) return;
    e.preventDefault();
    smeni(KATEGORII[n].id, true);
  }
  function smeni(id: Kategoriya, fokus = false) {
    setKat(id);
    const btn = tabove.current?.querySelector<HTMLButtonElement>(`[data-kat="${id}"]`);
    btn?.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
    if (fokus) btn?.focus();
  }

  const spisak = PRODUKTI.filter((p) => p.kat === kat);

  return (
    <section id="vitrina" className={st.sekciya} aria-labelledby="vitrina-h">
      <div className={o.ivitsa} aria-hidden="true" />
      <div className={st.glava}>
        <h2 id="vitrina-h" className={o.h2}>
          Витрината
        </h2>
        <p className={o.vavod}>Цените са от магазина, с ДДС. Продуктите на тегло ги претегляме и ти пращаме точната сума.</p>
      </div>

      <Lenivo3D
        className={st.triMyasto}
        rezerva={<img className={st.triSnimka} src={`${IMG}/vitrina-deli.webp`} alt="Витрината с колбасите и сушените меса в магазина в Студено буче" width={1200} height={800} loading="lazy" />}
      >
        <Vitrina3D onIzberi={izberi} />
      </Lenivo3D>

      <div className={st.kutiya}>
        <AiTochka etiket="Промо на седмицата" tekst="Всеки понеделник AI-то избира промото по наличностите и го пуска едновременно в сайта, във Viber и във Facebook. Ти само одобряваш." style={{ top: -18, right: 12 }} desno />
        <div ref={tabove} className={st.tabove} role="tablist" aria-label="Категории" onKeyDown={strelki}>
          {KATEGORII.map((k) => (
            <button
              key={k.id}
              type="button"
              role="tab"
              id={`tab-${k.id}`}
              data-kat={k.id}
              aria-selected={kat === k.id}
              aria-controls="vitrina-panel"
              tabIndex={kat === k.id ? 0 : -1}
              className={st.tab}
              onClick={() => smeni(k.id)}
            >
              {k.ime}
            </button>
          ))}
        </div>

        <div id="vitrina-panel" role="tabpanel" aria-labelledby={`tab-${kat}`} className={st.steklo}>
          {kat === "pekarna" ? (
            <div className={st.pekarna}>
              <img src={`${IMG}/hlyab.webp`} alt="Пресен хляб с квас в ръцете на хлебаря" width={720} height={960} loading="lazy" />
              <div>
                <p className={st.pekarnaZagl}>Пекарната е в Студено буче, до магазина</p>
                <ul>
                  {PEKARNA.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
                <p className={st.belezhka}>Хлябът се взима от магазина. Цените са на място.</p>
                <a className={o.btn} href={KONTAKT.georgi.href}>
                  Питки по поръчка: обади се
                </a>
              </div>
            </div>
          ) : (
            <ul className={st.reshetka}>
              {spisak.map((p) => (
                <li key={p.id}>
                  <button type="button" className={st.produkt} onClick={() => setIzbran(p.id)}>
                    <span className={st.produktSnimka}>
                      {p.snimka ? (
                        <img src={`${IMG}/${p.snimka}.webp`} alt="" width={640} height={427} loading="lazy" />
                      ) : (
                        <span className={st.bezSnimka}>{p.ime}</span>
                      )}
                      {p.id === PROMO.id && <span className={st.promoZnak}>Промо −10 % · примерно</span>}
                      {p.samoKaravana && <span className={st.karavanaZnak}>Само от каравана</span>}
                    </span>
                    <span className={st.tabelka}>
                      <span className={st.tabelkaIme}>{p.ime}</span>
                      <span className={st.tabelkaCena}>
                        {p.cena.toLocaleString("bg-BG", { minimumFractionDigits: 2 })} €<small>{p.ed === "kg" ? "/кг" : p.ed === "tarelka" ? " тарелка" : " бр."}</small>
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <ProduktList id={izbran} zatvori={() => setIzbran(null)} izberi={setIzbran} />
    </section>
  );
}

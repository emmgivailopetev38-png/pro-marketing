"use client";

/* eslint-disable @next/next/no-img-element -- малки снимки, оптимизирани предварително */
import { useEffect, useRef, useState } from "react";
import o from "./osnova.module.css";
import st from "./vitrina.module.css";
import { IMG, P, edinica, evro, grama } from "./danni";
import { cenaProdukt, dobaviProdukt, pocetnaKol, PROMO } from "./sklad";

/** Листът отдолу: снимка, цена, количество, „Добави“, „Върви с“ и истински отзив, ако има. */
export function ProduktList({ id, zatvori, izberi }: { id: string | null; zatvori: () => void; izberi: (id: string) => void }) {
  if (!id) return null;
  return <List key={id} id={id} zatvori={zatvori} izberi={izberi} />;
}

function List({ id, zatvori, izberi }: { id: string; zatvori: () => void; izberi: (id: string) => void }) {
  const p = P[id];
  const [kol, setKol] = useState(pocetnaKol(p));
  const [dobaveno, setDobaveno] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const predi = useRef<HTMLElement | null>(null);

  useEffect(() => {
    predi.current = document.activeElement as HTMLElement;
    ref.current?.focus();
    const esc = (e: globalThis.KeyboardEvent) => e.key === "Escape" && zatvori();
    window.addEventListener("keydown", esc);
    return () => {
      window.removeEventListener("keydown", esc);
      predi.current?.focus?.();
    };
  }, [zatvori]);

  const teglo = p.ed === "kg";
  const stapka = teglo ? p.stapka ?? 100 : 1;
  const min = teglo ? p.min ?? 200 : 1;
  const cena = cenaProdukt(p, kol);

  function dobavi() {
    dobaviProdukt(p.id, kol);
    setDobaveno(true);
  }

  return (
    <div className={st.fon} onClick={zatvori}>
      <div ref={ref} className={st.list} role="dialog" aria-modal="true" aria-labelledby="list-ime" tabIndex={-1} onClick={(e) => e.stopPropagation()}>
        <button type="button" className={st.zatvori} onClick={zatvori} aria-label="Затвори">
          ✕
        </button>
        {p.snimka && <img className={st.listSnimka} src={`${IMG}/${p.snimka}.webp`} alt={`${p.ime} на дъската, снимка на Марков 1991`} width={640} height={427} />}
        <div className={st.listTyalo}>
          <h3 id="list-ime" className={st.listIme}>
            {p.ime}
          </h3>
          <p className={st.listCena}>
            {edinica(p)}
            {p.id === PROMO.id && <span className={st.promoRed}> · промо −10 % (примерно)</span>}
          </p>
          <p className={st.listOpis}>{p.opis}</p>
          {p.samoKaravana && <p className={st.belezhka}>Само от караваните в София и с. Благово. Не се изпраща с куриер.</p>}
          {p.otziv && (
            <blockquote className={st.listOtziv}>
              „{p.otziv.tekst}“ <cite>{p.otziv.ime} · ★★★★★ в Google</cite>
            </blockquote>
          )}

          <div className={st.kolRed}>
            <div className={st.stapki}>
              <button type="button" onClick={() => setKol(Math.max(min, kol - stapka))} aria-label="По-малко" disabled={kol <= min}>
                −
              </button>
              <output aria-live="polite">{teglo ? grama(kol) : `${kol} ${p.ed === "tarelka" ? "тарелк" + (kol === 1 ? "а" : "и") : "бр."}`}</output>
              <button type="button" onClick={() => setKol(kol + stapka)} aria-label="Повече">
                +
              </button>
            </div>
            <button type="button" className={o.btn} onClick={dobavi}>
              Добави · {teglo ? "≈ " : ""}
              {evro(cena)}
            </button>
          </div>
          {teglo && <p className={st.belezhka}>Минимум {grama(min)}, на стъпки по {grama(stapka)}. Точната сума идва след претеглянето.</p>}
          {dobaveno && (
            <p className={st.dobaveno} role="status">
              ✓ Добавено в количката
            </p>
          )}

          {p.varviS && (
            <div className={st.varvi}>
              <p className={st.varviZagl}>Върви с</p>
              <div className={st.varviRed}>
                {p.varviS.map((v) => (
                  <button key={v} type="button" className={st.varviBtn} onClick={() => izberi(v)}>
                    {P[v].snimka && <img src={`${IMG}/${P[v].snimka}.webp`} alt="" width={64} height={43} />}
                    <span>
                      {P[v].ime}
                      <small>{edinica(P[v])}</small>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

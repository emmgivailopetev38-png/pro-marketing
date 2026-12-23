"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { Chasovnik } from "./drebni";
import { useMalkoDvizhenie } from "./kuki";
import type { DemoDanni, Ekran, Stapka } from "./tipove";
import { Vodach } from "./Vodach";
import r from "./rama.module.css";

/* Рамката като истински софтуер: лента с името на фирмата и часовника на деня, меню с „за кого“ и ✓, екранът, водачът.
   Отворен веднъж екран остава монтиран (скрит), за да пази каквото човекът е направил в него. */

export const ID_LENTA = "kit-ekran";

export function Rama({
  rama,
  ekrani,
  stapki,
  stapka,
  videni,
  sadarzhanie,
  chas,
  otvoriEkran,
  otvoriStapka,
  napred,
  kamNakratko,
}: {
  rama: DemoDanni["rama"];
  ekrani: Ekran[];
  stapki: Stapka[];
  stapka: Stapka;
  /** id на видените СТЪПКИ */
  videni: string[];
  sadarzhanie: Record<string, ReactNode>;
  chas: string;
  otvoriEkran: (id: string) => void;
  otvoriStapka: (id: string) => void;
  napred: () => void;
  kamNakratko: string;
}) {
  const menuRef = useRef<HTMLElement>(null);
  const malko = useMalkoDvizhenie();
  const ekran = ekrani.find((e) => e.id === stapka.ekran) ?? ekrani[0];
  const otvarian = (id: string) => id === ekran.id || stapki.some((s) => s.ekran === id && videni.includes(s.id));

  /* Активният раздел стои в средата на лентата с менюто. Превърта се само тя. */
  useEffect(() => {
    const nav = menuRef.current;
    const akt = nav?.querySelector<HTMLElement>("[aria-current='page']");
    if (nav && akt) nav.scrollTo({ left: akt.offsetLeft - (nav.clientWidth - akt.clientWidth) / 2, behavior: malko ? "auto" : "smooth" });
  }, [ekran.id, malko]);

  return (
    <div className={r.rama}>
      <div className={r.lenta}>
        <b className={r.ime}>{rama.ime}</b>
        <Chasovnik chas={chas} den={rama.den} />
        <span className={r.simulacia}>
          ▶ Симулация<span> на един ден</span>
        </span>
      </div>

      <nav ref={menuRef} className={r.menu} aria-label="Екраните на системата">
        {ekrani.map((e) => {
          const akt = e.id === ekran.id;
          return (
            <button key={e.id} type="button" className={r.menuBtn} aria-current={akt ? "page" : undefined} onClick={() => otvoriEkran(e.id)}>
              <b>
                {e.ime}
                {otvarian(e.id) && !akt ? <span className={r.otmetka}> ✓</span> : null}
              </b>
              <small>{e.zaKogo}</small>
            </button>
          );
        })}
      </nav>

      <div id={ID_LENTA} className={r.ekran}>
        <div className={r.glava} aria-live="polite">
          <h3>{ekran.zaglavie}</h3>
          <p key={stapka.id} className={r.podskazka}>
            {stapka.podskazka}
          </p>
        </div>
        <p className={r.uvod}>{ekran.uvod}</p>
        {ekrani
          .filter((e) => otvarian(e.id))
          .map((e) => (
            <div key={e.id} className={r.sadarzhanie} hidden={e.id !== ekran.id} data-ekran={e.id}>
              {sadarzhanie[e.id]}
            </div>
          ))}
      </div>

      <Vodach stapki={stapki} stapka={stapka} videni={videni} otvori={otvoriStapka} napred={napred} kamNakratko={kamNakratko} />
    </div>
  );
}

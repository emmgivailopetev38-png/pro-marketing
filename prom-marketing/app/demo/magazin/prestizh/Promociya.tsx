"use client";

import { useEffect, useState } from "react";
import { Buton, Nastroika, Panel, Pechat, Znachka, useMalkoDvizhenie } from "@/components/demo-kit";
import { Prilozhenie, Sait, type Karta } from "./Mesta";
import { ARTIKULI, DOKOGA, YASTIYA, evro } from "./smetki";
import s from "./prestizh.module.css";

/* Уау-то: промоцията се вкарва веднъж и излиза на сайта, в приложението и в системата с предложение към заявката. */

const KRAI = 3;

/** Местата светват едно след друго през 0,6 s. При намалено движение са готови веднага. */
function useEtapi() {
  const malko = useMalkoDvizhenie();
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!n || n >= KRAI) return;
    const t = window.setTimeout(() => setN(n + 1), 600);
    return () => window.clearTimeout(t);
  }, [n]);
  return { etap: n && malko ? KRAI : n, tragni: () => setN(1), nulirai: () => setN(0) };
}

export function usePromo() {
  const { etap, tragni, nulirai } = useEtapi();
  const [koi, setKoi] = useState(0);
  const [tsena, setTsena] = useState(ARTIKULI[0].promo);
  const [dokoga, setDokoga] = useState("nedelya");
  const [odobreno, setOdobreno] = useState(false);
  const a = ARTIKULI[koi];
  const promo = Number(tsena.trim().replace(",", "."));
  const stava = Number.isFinite(promo) && promo >= 0.01 && promo < a.tsena;
  return {
    a, koi, tsena, setTsena, promo, stava, dokoga, setDokoga, etap, odobreno,
    nadpis: DOKOGA.find((d) => d.id === dokoga)?.nadpis ?? "",
    odobri: () => setOdobreno(true),
    smeniArtikul: (i: number) => {
      setKoi(i);
      setTsena(ARTIKULI[i].promo);
    },
    pusni: () => {
      if (!etap && stava) tragni();
    },
    druga: () => {
      nulirai();
      setOdobreno(false);
    },
    nanovo: () => {
      nulirai();
      setOdobreno(false);
      setKoi(0);
      setTsena(ARTIKULI[0].promo);
      setDokoga("nedelya");
    },
  };
}
type Promo = ReturnType<typeof usePromo>;

export function Promociya({ promo: p }: { promo: Promo }) {
  const karta: Karta = { ikona: p.a.ikona, ime: p.a.ime, tsena: evro(p.promo), predi: evro(p.a.tsena), dokoga: p.nadpis };
  return (
    <>
      <div className={s.promo}>
        {p.etap ? (
          <div className={s.pusnata} role="status">
            {p.etap >= KRAI ? <Pechat>Готово ✓</Pechat> : <b>Пускам я…</b>}
            <Buton vid="vtori" onClick={p.druga}>
              Пусни друга
            </Buton>
          </div>
        ) : (
          <Forma p={p} />
        )}
        <div className={s.mesta}>
          <Sait karta={p.etap >= 1 ? karta : undefined} />
          <Prilozhenie karta={p.etap >= 2 ? karta : undefined} />
        </div>
        {p.etap >= KRAI ? <VSistemata p={p} /> : null}
      </div>
      <Menyu />
    </>
  );
}

function Forma({ p }: { p: Promo }) {
  return (
    <form className={s.forma} onSubmit={(e) => (e.preventDefault(), p.pusni())}>
      <div className={s.poleta}>
        <label>
          <b>Артикул</b>
          <select value={p.koi} onChange={(e) => p.smeniArtikul(Number(e.target.value))}>
            {ARTIKULI.map((a, i) => <option key={a.ime} value={i}>{a.ime}</option>)}
          </select>
        </label>
        <label>
          <b>Промо цена, €</b>
          <input inputMode="decimal" maxLength={6} value={p.tsena} onChange={(e) => p.setTsena(e.target.value)} aria-describedby="promo-pomosht" aria-invalid={!p.stava} />
        </label>
      </div>
      <p id="promo-pomosht" className={p.stava ? s.pomosht : s.zle}>
        {p.stava ? `Редовна цена ${evro(p.a.tsena)}` : `Напиши цена под редовната, ${evro(p.a.tsena)}`} <Znachka vid="primerno" />
      </p>
      <Nastroika vid="izbor" ime="Докога" stoinost={p.dokoga} smeni={p.setDokoga} izbori={DOKOGA} />
      <Buton type="submit" puls disabled={!p.stava}>
        Пусни промоцията
      </Buton>
    </form>
  );
}

function VSistemata({ p }: { p: Promo }) {
  const samoDnes = p.dokoga === "dnes";
  return (
    <section className={s.sistema} aria-label="В системата">
      <p className={s.red}>
        <b>В системата:</b> {p.a.ime}, {evro(p.promo)}, {p.nadpis}. Пусна я Емо · 09:12
      </p>
      <p>
        <Znachka vid="ai" /> На рафта и в склада: {p.a.ima} {p.a.ed.replace(/[^.]$/, "$&.")} При промоция стигат за около 2 дни.{" "}
        {samoDnes ? "За днес е достатъчно, заявката за утре остава същата." : <>Добавих {p.a.dobavi} {p.a.ed} към заявката за утре. {p.odobreno ? null : "Чака твоето „Одобри“."}</>}
      </p>
      {samoDnes ? null : p.odobreno ? (
        <p className={s.odobreno} role="status">
          Одобрено ✓ влезе в заявката
        </p>
      ) : (
        <Buton onClick={p.odobri}>Одобри</Buton>
      )}
    </section>
  );
}

function Menyu() {
  const { etap, tragni, nulirai } = useEtapi();
  const redove = YASTIYA.map((y) => ({ ...y, tsena: evro(y.tsena) }));
  return (
    <div className={s.menyu}>
      <Panel zaglavie="Менюто на топлата точка днес" desno={<Znachka vid="primerno" />} id="promo-menyu">
        <div className={s.promo}>
          <div className={s.forma}>
            <ul className={s.yastiya}>
              {redove.map((y) => (
                <li key={y.ime}>
                  <span>{y.ikona} {y.ime}</span>
                  <b>{y.tsena}</b>
                </li>
              ))}
            </ul>
            {etap ? (
              <div className={s.pusnata} role="status">
                <b>{etap >= 2 ? "Менюто е пуснато ✓" : "Пускам го…"}</b>
                <Buton vid="tih" onClick={nulirai}>
                  Свали го
                </Buton>
              </div>
            ) : (
              <Buton vid="vtori" onClick={tragni}>
                Пусни менюто
              </Buton>
            )}
          </div>
          {etap ? (
            <div className={s.mesta}>
              <Sait menyu={redove} />
              {etap >= 2 ? <Prilozhenie menyu={redove} /> : null}
            </div>
          ) : null}
        </div>
      </Panel>
    </div>
  );
}

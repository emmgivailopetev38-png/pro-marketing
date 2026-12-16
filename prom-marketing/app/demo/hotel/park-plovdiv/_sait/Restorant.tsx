"use client";

import Image from "next/image";
import { useState } from "react";
import st from "./restorant.module.css";
import { CHASOVE_OBYAD, GRUPI, MENU, SNIMKA } from "./sait-danni";
import { broiArtikuli, dobavi, evro, nomer, redove, suma, type Kolichka, type RedKolichka } from "./smetki";

/* Ресторант „Лаута“: обедното меню с истинските цени, количка и поръчка → бон за кухнята. */

type Bon = { nomer: string; redove: RedKolichka[]; suma: number; chas: string; nachin: string; ime: string };

const NACHINI = ["Ще го взема", "Запазете ми маса"];

export function Restorant() {
  const [k, setK] = useState<Kolichka>({});
  const [kasa, setKasa] = useState(false);
  const [nachin, setNachin] = useState(NACHINI[0]);
  const [chas, setChas] = useState(CHASOVE_OBYAD[2]);
  const [ime, setIme] = useState("");
  const [greshka, setGreshka] = useState("");
  const [bon, setBon] = useState<Bon | null>(null);
  const [broiBonove, setBroiBonove] = useState(0);
  const broi = broiArtikuli(k);

  function otvoriKasa() {
    setKasa(true);
    requestAnimationFrame(() => document.getElementById("lauta-kasa")?.scrollIntoView({ block: "center", behavior: "smooth" }));
  }

  function poruchai(e: React.FormEvent) {
    e.preventDefault();
    if (!ime.trim()) {
      setGreshka("Напишете име, за да знае кухнята за кого е поръчката.");
      return;
    }
    const n = broiBonove + 1;
    setBroiBonove(n);
    setBon({ nomer: nomer("L", n), redove: redove(k), suma: suma(k), chas, nachin, ime: ime.trim() });
    setK({});
    setKasa(false);
    setGreshka("");
    requestAnimationFrame(() => document.getElementById("lauta-bon")?.scrollIntoView({ block: "center", behavior: "smooth" }));
  }

  return (
    <section id="s-restorant" className={st.restorant} aria-labelledby="lauta-z" data-kolichka={broi > 0 && !kasa ? "pulna" : "prazna"}>
      <div className={st.glava}>
        <div className={st.glavaSnimka}>
          <Image src={SNIMKA("restorant")} alt="Ресторант „Лаута“" fill sizes="(max-width: 800px) 100vw, 480px" className={st.snimka} />
        </div>
        <div>
          <h2 id="lauta-z" className={st.zagl}>
            Ресторант „Лаута“
          </h2>
          <p className={st.uvod}>Българска и средиземноморска кухня. Две зали и лятна градина, до 140 гости. Всеки ден от 07:30 до 23:00.</p>
          <p className={st.tab}>Обедно меню · понеделник до петък, 12:00–15:00, до изчерпване</p>
        </div>
      </div>

      <div className={st.menu}>
        {GRUPI.map((g) => (
          <div key={g.key} className={st.grupa}>
            <h3 className={st.grupaIme}>{g.ime}</h3>
            <ul className={st.yastia}>
              {MENU.filter((y) => y.grupa === g.key).map((y) => {
                const n = k[y.id] ?? 0;
                return (
                  <li key={y.id} className={st.yastie}>
                    <span className={st.yIme}>
                      {y.ime} <small>{y.kolichestvo}</small>
                    </span>
                    <span className={st.yCena}>{evro(y.centa)}</span>
                    {n === 0 ? (
                      <button type="button" className={st.dobavi} onClick={() => setK((x) => dobavi(x, y.id, 1))} aria-label={`Добави ${y.ime}`}>
                        + Добави
                      </button>
                    ) : (
                      <span className={st.broiach}>
                        <button type="button" onClick={() => setK((x) => dobavi(x, y.id, -1))} aria-label={`Едно ${y.ime} по-малко`}>
                          −
                        </button>
                        <output aria-live="polite">{n}</output>
                        <button type="button" onClick={() => setK((x) => dobavi(x, y.id, 1))} aria-label={`Още едно ${y.ime}`}>
                          +
                        </button>
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
        <p className={st.malko}>Цените са от обедното меню на сегашния Ви сайт.</p>
      </div>

      {broi > 0 && !kasa && (
        <div className={st.lentaKolichka}>
          <span>
            🧺 {broi} {broi === 1 ? "ястие" : "ястия"} · <b>{evro(suma(k))}</b>
          </span>
          <button type="button" className={st.btnZlato} onClick={otvoriKasa}>
            Към поръчката
          </button>
        </div>
      )}

      {kasa && broi > 0 && (
        <form id="lauta-kasa" className={st.kasa} onSubmit={poruchai} noValidate>
          <h3 className={st.kasaZagl}>Вашата поръчка</h3>
          <ul className={st.kasaRedove}>
            {redove(k).map((r) => (
              <li key={r.yastie.id}>
                <span>
                  {r.broi} × {r.yastie.ime}
                </span>
                <span>{evro(r.centa)}</span>
              </li>
            ))}
          </ul>
          <p className={st.kasaSuma}>
            Общо <b>{evro(suma(k))}</b>
          </p>
          <fieldset className={st.nachini}>
            <legend>Как да е</legend>
            {NACHINI.map((x) => (
              <label key={x}>
                <input type="radio" name="nachin" checked={nachin === x} onChange={() => setNachin(x)} />
                <span>{x}</span>
              </label>
            ))}
          </fieldset>
          <div className={st.kasaPoleta}>
            <label>
              <span>Час</span>
              <select value={chas} onChange={(e) => setChas(e.target.value)}>
                {CHASOVE_OBYAD.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
            <label>
              <span>Име</span>
              <input type="text" value={ime} onChange={(e) => setIme(e.target.value)} autoComplete="off" />
            </label>
          </div>
          {greshka && (
            <p className={st.greshka} role="alert">
              {greshka}
            </p>
          )}
          <div className={st.kasaButoni}>
            <button type="submit" className={st.btnZlato}>
              Поръчай · {evro(suma(k))}
            </button>
            <button type="button" className={st.btnKontur} onClick={() => setKasa(false)}>
              Обратно към менюто
            </button>
          </div>
        </form>
      )}

      {bon && (
        <div id="lauta-bon" className={st.gotovo}>
          <p className={st.gotovoZagl}>Поръчката е в кухнята ✓</p>
          <div className={st.bon}>
            <p className={st.bonGlava}>
              <b>Бон № {bon.nomer}</b>
              <span>
                {bon.nachin === NACHINI[0] ? "за вземане" : "маса"} · {bon.chas}
              </span>
            </p>
            <p className={st.bonIme}>{bon.ime}</p>
            <ul>
              {bon.redove.map((r) => (
                <li key={r.yastie.id}>
                  <span>
                    {r.broi} × {r.yastie.ime}
                  </span>
                  <span>{evro(r.centa)}</span>
                </li>
              ))}
            </ul>
            <p className={st.bonSuma}>
              <span>Общо</span>
              <b>{evro(bon.suma)}</b>
            </p>
          </div>
          <p className={st.malko}>Симулация: така излиза бонът в кухнята. Нищо не е изпратено.</p>
          <button type="button" className={st.btnKontur} onClick={() => setBon(null)}>
            ⟲ Нова поръчка
          </button>
        </div>
      )}
    </section>
  );
}

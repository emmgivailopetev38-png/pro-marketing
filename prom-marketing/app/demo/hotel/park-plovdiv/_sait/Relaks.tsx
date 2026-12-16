"use client";

import Image from "next/image";
import { useState } from "react";
import st from "./stai.module.css";
import { CHASOVE_MASAZH, MASAZHI, SNIMKA } from "./sait-danni";
import { data, evro, nomer } from "./smetki";

/* Релакс клуб: термалната зона и масажите с истинските цени → избор, ден, час → запазен час. */

type Zapis = { nomer: string; masazh: string; minuti: number; centa: number; den: string; chas: string };

export function Relaks() {
  const [izbran, setIzbran] = useState(MASAZHI[0].id);
  const [den, setDen] = useState("");
  const [chas, setChas] = useState("");
  const [greshka, setGreshka] = useState("");
  const [broi, setBroi] = useState(0);
  const [zapis, setZapis] = useState<Zapis | null>(null);

  function zapazi(e: React.FormEvent) {
    e.preventDefault();
    if (!den || !chas) {
      setGreshka("Изберете ден и час.");
      return;
    }
    const m = MASAZHI.find((x) => x.id === izbran) ?? MASAZHI[0];
    const n = broi + 1;
    setBroi(n);
    setGreshka("");
    setZapis({ nomer: nomer("R", n), masazh: m.ime, minuti: m.minuti, centa: m.centa, den: data(den), chas });
  }

  return (
    <section id="s-relaks" className={st.relaks} aria-labelledby="relaks-z">
      <div className={st.relaksGlava}>
        <div className={st.relaksSnimka}>
          <Image src={SNIMKA("relaks-1")} alt="Релакс зоната със затоплящите шезлонги" fill sizes="(max-width: 800px) 100vw, 520px" className={st.snimka} />
        </div>
        <div>
          <h2 id="relaks-z" className={st.zagl}>
            Релакс клуб
          </h2>
          <p className={st.uvod}>Термалната зона: сауна, парна баня, джакузи и затоплящи шезлонги. След нея масаж по Ваш избор.</p>
        </div>
      </div>

      {zapis ? (
        <div className={st.relaksGotovo} aria-live="polite">
          <p className={st.gotovoZagl}>Часът е запазен ✓</p>
          <p className={st.nomer}>№ {zapis.nomer}</p>
          <p>
            {zapis.masazh}, {zapis.minuti} мин · {zapis.den} в {zapis.chas} · {evro(zapis.centa)}
          </p>
          <p className={st.malko}>Симулация: часовете са примерни, нищо не е запазено наистина.</p>
          <button type="button" className={st.btnKontur} onClick={() => setZapis(null)}>
            ⟲ Друг масаж
          </button>
        </div>
      ) : (
        <form className={st.relaksForma} onSubmit={zapazi} noValidate>
          <fieldset className={st.masazhi}>
            <legend>Масаж</legend>
            {MASAZHI.map((m) => (
              <label key={m.id} className={izbran === m.id ? st.masazhIzbran : st.masazh}>
                <input type="radio" name="masazh" checked={izbran === m.id} onChange={() => setIzbran(m.id)} />
                <span className={st.mIme}>{m.ime}</span>
                <span className={st.mMin}>{m.minuti} мин</span>
                <span className={st.mCena}>{evro(m.centa).replace(",00", "")}</span>
              </label>
            ))}
          </fieldset>
          <div className={st.denChas}>
            <label className={st.poleDen}>
              <span>Ден</span>
              <input type="date" value={den} onChange={(e) => setDen(e.target.value)} />
            </label>
            <fieldset className={st.chasove}>
              <legend>
                Свободни часове <span className={st.primerno}>примерно</span>
              </legend>
              <div>
                {CHASOVE_MASAZH.map((c) => (
                  <button key={c} type="button" aria-pressed={chas === c} className={chas === c ? st.chasIzbran : st.chas} onClick={() => setChas(c)}>
                    {c}
                  </button>
                ))}
              </div>
            </fieldset>
          </div>
          {greshka && (
            <p className={st.greshka} role="alert">
              {greshka}
            </p>
          )}
          <button type="submit" className={st.btnZlato}>
            Запазете час
          </button>
        </form>
      )}
    </section>
  );
}

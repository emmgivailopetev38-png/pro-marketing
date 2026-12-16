"use client";

import { useState } from "react";
import { PODREDBI, ZALI, type Ekstri, type PodredbaKey, type ZalaKey } from "../_zali3d/tipove";
import st from "./zali.module.css";
import { data, nomer } from "./smetki";

/* Запитването за зала и готовият резултат: какво вижда гостът и какво получава отдел Маркетинг.
   Нищо не се праща и нищо не се пази (само в паметта на страницата, докато е отворена). */

const PRODALZHITELNOST = ["Половин ден, сутрин", "Половин ден, следобед", "Цял ден"];

const EKSTRI_IME: Record<keyof Ekstri, string> = {
  proektor: "проектор и екран",
  mikrofoni: "озвучаване и микрофони",
  flipchart: "флипчарт",
  kafe: "кафе-пауза",
};

type Zapitvane = {
  nomer: string;
  zala: ZalaKey;
  podredba: PodredbaKey;
  gosti: number;
  ekstri: string;
  data: string;
  prod: string;
  ime: string;
  telefon: string;
  firma: string;
  belezhka: string;
};

export function ZalaForma({
  zala,
  podredba,
  gosti,
  ekstri,
  mozhe,
}: {
  zala: ZalaKey;
  podredba: PodredbaKey;
  gosti: number;
  ekstri: Ekstri;
  mozhe: boolean;
}) {
  const [den, setDen] = useState("");
  const [prod, setProd] = useState(PRODALZHITELNOST[2]);
  const [ime, setIme] = useState("");
  const [telefon, setTelefon] = useState("");
  const [firma, setFirma] = useState("");
  const [belezhka, setBelezhka] = useState("");
  const [greshka, setGreshka] = useState("");
  const [broi, setBroi] = useState(0);
  const [gotovo, setGotovo] = useState<Zapitvane | null>(null);
  const [potvardeno, setPotvardeno] = useState(false);

  function izprati(e: React.FormEvent) {
    e.preventDefault();
    if (!den || !ime.trim() || !telefon.trim()) {
      setGreshka("Попълнете датата, името и телефона.");
      return;
    }
    setGreshka("");
    const n = broi + 1;
    setBroi(n);
    setPotvardeno(false);
    const izbrani = (Object.keys(EKSTRI_IME) as (keyof Ekstri)[]).filter((k) => ekstri[k]).map((k) => EKSTRI_IME[k]);
    setGotovo({
      nomer: nomer("ZL", n),
      zala,
      podredba,
      gosti,
      ekstri: izbrani.length ? izbrani.join(", ") : "без екстри",
      data: data(den),
      prod,
      ime: ime.trim(),
      telefon: telefon.trim(),
      firma: firma.trim(),
      belezhka: belezhka.trim(),
    });
    requestAnimationFrame(() => document.getElementById("zala-gotovo")?.scrollIntoView({ block: "start", behavior: "smooth" }));
  }

  if (gotovo) {
    const redove: [string, string][] = [
      ["Зала", `${ZALI[gotovo.zala].ime}, ${PODREDBI[gotovo.podredba].ime.toLowerCase()}`],
      ["Дата", `${gotovo.data}, ${gotovo.prod.toLowerCase()}`],
      ["Гости", String(gotovo.gosti)],
      ["Към залата", gotovo.ekstri],
      ["Име", gotovo.ime],
      ["Телефон", gotovo.telefon],
      ...(gotovo.firma ? ([["Фирма", gotovo.firma]] as [string, string][]) : []),
      ...(gotovo.belezhka ? ([["Бележка", gotovo.belezhka]] as [string, string][]) : []),
    ];
    return (
      <div id="zala-gotovo" className={st.gotovo}>
        <span className={st.simulacia}>Симулация</span>
        <div className={st.dveKarti}>
          <article className={st.kartaGost}>
            <h3>Какво вижда гостът</h3>
            <p className={st.priet}>Запитването е прието ✓</p>
            <p className={st.nomer}>№ {gotovo.nomer}</p>
            <p>
              Зала {ZALI[gotovo.zala].ime} за {gotovo.gosti} гости на {gotovo.data}, {gotovo.prod.toLowerCase()}.
            </p>
            <p className={st.sledva}>Отдел Маркетинг ще Ви се обади за цената и потвърждението.</p>
          </article>
          <article className={st.kartaVie}>
            <h3>Какво получавате Вие</h3>
            <p className={st.kartaVieNad}>📩 В CRM-а и в имейла на отдел Маркетинг</p>
            <div className={st.crm}>
              <p className={st.crmZagl}>
                Ново запитване за зала · № {gotovo.nomer}
              </p>
              <dl className={st.crmRedove}>
                {redove.map(([k, v]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
              <button type="button" className={potvardeno ? st.btnPotvardeno : st.btnPotvardi} onClick={() => setPotvardeno(true)}>
                {potvardeno ? "Потвърдено ✓" : "Потвърди"}
              </button>
            </div>
          </article>
        </div>
        <button type="button" className={st.btnNovo} onClick={() => setGotovo(null)}>
          ⟲ Ново запитване
        </button>
      </div>
    );
  }

  return (
    <form className={st.forma} onSubmit={izprati} noValidate>
      <h3 className={st.formaZagl}>Запитване за зала {ZALI[zala].ime}</h3>
      <div className={st.formaMrezha}>
        <label className={st.pole}>
          <span>Дата на събитието</span>
          <input type="date" value={den} onChange={(e) => setDen(e.target.value)} required />
        </label>
        <fieldset className={st.poleRadio}>
          <legend>Продължителност</legend>
          {PRODALZHITELNOST.map((p) => (
            <label key={p}>
              <input type="radio" name="prod" checked={prod === p} onChange={() => setProd(p)} />
              <span>{p}</span>
            </label>
          ))}
        </fieldset>
        <label className={st.pole}>
          <span>Име</span>
          <input type="text" value={ime} onChange={(e) => setIme(e.target.value)} autoComplete="off" required />
        </label>
        <label className={st.pole}>
          <span>Телефон</span>
          <input type="tel" value={telefon} onChange={(e) => setTelefon(e.target.value)} autoComplete="off" inputMode="tel" required />
        </label>
        <label className={st.pole}>
          <span>Фирма (по желание)</span>
          <input type="text" value={firma} onChange={(e) => setFirma(e.target.value)} autoComplete="off" />
        </label>
        <label className={`${st.pole} ${st.poleShiroko}`}>
          <span>Бележка (по желание)</span>
          <textarea rows={2} value={belezhka} onChange={(e) => setBelezhka(e.target.value)} />
        </label>
      </div>
      {greshka && (
        <p className={st.greshka} role="alert">
          {greshka}
        </p>
      )}
      <button type="submit" className={st.btnIzprati} disabled={!mozhe}>
        Изпратете запитването
      </button>
      {!mozhe && <p className={st.malko}>Изберете подредба или зала, в която гостите се събират.</p>}
      <p className={st.malko}>Демо: нищо не се изпраща и данните не се пазят.</p>
    </form>
  );
}

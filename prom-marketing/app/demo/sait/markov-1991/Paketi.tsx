"use client";

/* eslint-disable @next/next/no-img-element -- малки снимки, оптимизирани предварително */
import dynamic from "next/dynamic";
import { useState } from "react";
import o from "./osnova.module.css";
import st from "./sekcii.module.css";
import { IMG, P, PRODUKTI, evro, grama } from "./danni";
import { Lenivo3D } from "./Lenivo3D";
import { AiTochka } from "./AiTochka";
import {
  ABONAMENT_OTSTAPKA, PAKETI, PK, PROMO, SAM_NIVA, cenaPaket, cenaProdukt, dobaviKarta, dobaviPaket, dobaviProdukt,
  dobaviSam, kr, nivoSam, pocetnaKol, sborSastav,
} from "./sklad";

const Kutiya3D = dynamic(() => import("./Kutiya3D"), { ssr: false, loading: () => <div className={st.kutiya3d} /> });

const ZA_SAM = PRODUKTI.filter((p) => p.snimka && !p.samoKaravana && ["susheni", "shpekove", "pusheni", "kolbasi"].includes(p.kat) && !["rumanski-shpek", "srabski-shpek"].includes(p.id));

function kolTekst(id: string, kol: number) {
  const p = P[id];
  if (p.ed === "kg") return grama(kol);
  if (p.ed === "tarelka") return `${kol} ${kol === 1 ? "тарелка" : "тарелки"}`;
  return `${kol} бр.`;
}

/** Кутиите, „Направи си сам“, абонаментът, подаръчната карта и промото на седмицата. Отстъпките са примерни. */
export function Paketi() {
  const [izbran, setIzbran] = useState("koleda");
  const [abonament, setAbonament] = useState(false);
  const [dobaven, setDobaven] = useState("");
  const [sam, setSam] = useState<string[]>([]);
  const pk = PK[izbran];
  const c = cenaPaket(pk, abonament);
  const samSbor = sborSastav(sam.map((id) => ({ id, kol: pocetnaKol(P[id]) })));
  const samOtst = nivoSam(sam.length);
  const samNova = Math.floor(samSbor * (1 - samOtst) * 10 + 1e-6) / 10;
  const promo = P[PROMO.id];

  function izberi(id: string) {
    setIzbran(id);
    setDobaven("");
  }

  return (
    <section id="kutii" className={`${o.sekciya} ${st.paketi}`} aria-labelledby="kutii-h">
      <div className={o.vatreshno}>
        <h2 id="kutii-h" className={o.h2}>Кутиите на Марков</h2>
        <p className={o.vavod}>Готови кутии от продуктите на витрината. Сменяш кутията и капакът се отваря с нея.</p>

        <div className={st.paketRazpolozhenie}>
          <Lenivo3D className={st.kutiyaMyasto} rezerva={<img className={st.kutiya3d} src={`${IMG}/${pk.snimka}.webp`} alt={`Продукт от ${pk.ime}`} width={640} height={427} loading="lazy" />}>
            <Kutiya3D paket={izbran} />
          </Lenivo3D>

          <div>
            <div className={st.chipove} role="radiogroup" aria-label="Избери кутия">
              {PAKETI.map((p) => (
                <button key={p.id} type="button" role="radio" aria-checked={izbran === p.id} className={st.chip} onClick={() => izberi(p.id)}>
                  {p.ime.replace(" Марков 1991", "")}
                </button>
              ))}
            </div>
            <div className={st.paketKarta}>
              <h3>{pk.ime}</h3>
              <p className={st.tih}>{pk.kratko}</p>
              <ul className={st.sastav}>
                {pk.sastav.map((x) => (
                  <li key={x.id}>
                    <span>{P[x.id].ime}</span>
                    <span>{kolTekst(x.id, x.kol)}</span>
                  </li>
                ))}
              </ul>
              <p className={st.ceni}>
                <s>{evro(c.stara)}</s> <b>{evro(c.nova)}</b>
              </p>
              <p className={st.tih}>
                Спестяваш {evro(c.spestyavash)}. Отстъпката е примерна; цените на продуктите са от магазина.
              </p>
              <label className={st.abon}>
                <input type="checkbox" checked={abonament} onChange={(e) => setAbonament(e.target.checked)} />
                <span>
                  <b>Всеки месец</b> с още {Math.round(ABONAMENT_OTSTAPKA * 100)} % отстъпка (примерно). Спираш, когато поискаш.
                </span>
              </label>
              <div className={st.btnRed}>
                <button type="button" className={o.btn} onClick={() => { dobaviPaket(izbran, abonament); setDobaven(pk.ime); }}>
                  Добави кутията · {evro(c.nova)}
                </button>
                {!pk.proba && (
                  <button type="button" className={st.tihLink} onClick={() => izberi("proba")}>
                    Искам първо да пробвам
                  </button>
                )}
              </div>
              {dobaven && <p className={st.ok} role="status">✓ {dobaven} е в количката</p>}
            </div>
          </div>
        </div>

        <div className={st.sam}>
          <h3>Направи си кутия сам</h3>
          <p className={st.tih}>Избери поне 3 неща от сухите мезета. Колкото повече, толкова по-голяма отстъпка (примерно).</p>
          <div className={st.niva} aria-hidden="true">
            {SAM_NIVA.map((n) => (
              <span key={n.broi} data-ok={sam.length >= n.broi || undefined}>{n.broi} артикула · −{Math.round(n.otstapka * 100)} %</span>
            ))}
          </div>
          <ul className={st.samSpisak}>
            {ZA_SAM.map((p) => {
              const v = sam.includes(p.id);
              return (
                <li key={p.id}>
                  <button type="button" aria-pressed={v} className={st.samBtn} onClick={() => setSam(v ? sam.filter((x) => x !== p.id) : [...sam, p.id])}>
                    <img src={`${IMG}/${p.snimka}.webp`} alt="" width={640} height={427} loading="lazy" />
                    <span>{p.ime}<small>{kolTekst(p.id, pocetnaKol(p))} · {evro(cenaProdukt(p, pocetnaKol(p), false))}</small></span>
                  </button>
                </li>
              );
            })}
          </ul>
          <p className={st.samSuma} aria-live="polite">
            {sam.length} избрани · {samOtst ? <><s>{evro(samSbor)}</s> </> : null}<b>{evro(sam.length ? samNova : 0)}</b>
            {samOtst ? ` · −${Math.round(samOtst * 100)} %` : sam.length ? ` · още ${SAM_NIVA[0].broi - sam.length} до отстъпката` : ""}
          </p>
          <button type="button" className={o.btn} disabled={sam.length < 1} onClick={() => { dobaviSam(sam.map((id) => ({ id, kol: pocetnaKol(P[id]) }))); setSam([]); }}>
            Добави твоята кутия
          </button>
        </div>

        <div className={st.dveKarti}>
          <div className={st.promo}>
            <AiTochka etiket="Промо цените" tekst="AI-то предлага промото на седмицата по това, което има в цеха. Ти казваш „да“ и то излиза в сайта, във Viber и във Facebook наведнъж." style={{ top: -16, left: 12 }} />
            <p className={st.znak}>Промо на седмицата · примерно</p>
            <img src={`${IMG}/${promo.snimka}.webp`} alt="Царската сланина на Марков 1991 на дъската" width={640} height={427} loading="lazy" />
            <h3>{promo.ime} −10 %</h3>
            <p className={st.ceni}>
              <s>{evro(promo.cena)}/кг</s> <b>{evro(kr(promo.cena * (1 - PROMO.otstapka)))}/кг</b>
            </p>
            <blockquote className={st.cit}>„Взех си царска сланина – приготвена е просто уникално.“ <cite>Tihomir Todorov, Google</cite></blockquote>
            <button type="button" className={o.btn} onClick={() => dobaviProdukt(promo.id, 200)}>Добави 200 г</button>
          </div>
          <div className={st.podarak}>
            <p className={st.znak}>Идея · примерно</p>
            <h3>Подари Марков</h3>
            <p className={st.tih}>Подаръчна карта за магазина. Пращаме я по имейл или във Viber, а човекът сам си избира.</p>
            <div className={st.btnRed}>
              {[25, 50, 100].map((v) => (
                <button key={v} type="button" className={`${o.btn} ${o.btnSvetal}`} onClick={() => dobaviKarta(v)}>{v} €</button>
              ))}
            </div>
            <p className={st.tih}>За фирми (примерно): кутии за служители и партньори. Обади се на Мирослав.</p>
          </div>
        </div>
      </div>
    </section>
  );
}

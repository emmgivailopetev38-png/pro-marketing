"use client";

/* eslint-disable @next/next/no-img-element -- малки снимки, оптимизирани предварително */
import { useEffect, useRef, useState } from "react";
import o from "./osnova.module.css";
import st from "./vitrina.module.css";
import { DOSTAVKA, IMG, evro, grama } from "./danni";
import { AiTochka } from "./AiTochka";
import {
  PK, cenaPaket, cenaRed, dobaviPaket, dobaviProdukt, imeRed, izprazni, mahni, predlozhenia, promeniKol,
  samoKaravana, setHlyab, skriiDownsell, smetka, useKolichka, type Red,
} from "./sklad";

type Nachin = "kurier" | "sofia" | "blagovo" | "magazin";
const NACHINI: { id: Nachin; ime: string; opis: string }[] = [
  { id: "kurier", ime: "Еконт или Спиди до цяла България", opis: "До офис, автомат или адрес. 1–2 работни дни. Плащаш при получаване." },
  { id: "sofia", ime: "Вземи от караваната в София", opis: "Всеки ден 08:00–20:00. Поръчка до 12:00 я вземаш на другия ден. Без доставка." },
  { id: "blagovo", ime: "Вземи от караваната в с. Благово", opis: "Всеки ден 08:00–20:00. Поръчка до 12:00 я вземаш на другия ден. Без доставка." },
  { id: "magazin", ime: "Вземи от магазина в Студено буче (предложение)", opis: "Всеки ден 8:00–20:00. Плащаш на място." },
];

function kolTekst(r: Red) {
  if (r.tip === "produkt") return r.kol >= 50 ? grama(r.kol) : `${r.kol} бр.`;
  return `${r.kol} бр.`;
}

/** Лепкавата количка долу и листът „Как да го получиш“ с лентата до безплатна доставка, upsell, order bump и downsell. */
export function Kolichka() {
  const { redove, hlyab, posledno, downsell } = useKolichka();
  const [otvorena, setOtvorena] = useState(false);
  const [nachin, setNachin] = useState<Nachin>("kurier");
  const [priet, setPriet] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const sm = smetka(redove);
  const samoKar = samoKaravana(redove);
  const izbranNachin: Nachin = samoKar && nachin === "kurier" ? "sofia" : nachin;
  const dostavka = izbranNachin === "kurier" && !sm.bezplatna ? DOSTAVKA.cena : 0;
  const obshto = Math.round((sm.sbor + dostavka) * 100) / 100;
  const pod = sm.sbor < DOSTAVKA.minPoruchka;
  const pr = predlozhenia(redove);

  function zatvori() {
    setOtvorena(false);
    setPriet(false);
  }

  useEffect(() => {
    if (!otvorena) return;
    listRef.current?.focus();
    const esc = (e: KeyboardEvent) => e.key === "Escape" && (setOtvorena(false), setPriet(false));
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [otvorena]);

  if (!redove.length && !priet && downsell !== "pokazan") return null;
  const proba = cenaPaket(PK.proba);

  return (
    <>
      {downsell === "pokazan" && (
        <div className={st.downsell} role="status">
          <p>Искаш ли първо да пробваш? Кутията за проба е {evro(proba.nova)}: луканка, шпек и царска сланина.</p>
          <div>
            <button type="button" className={o.btn} onClick={() => { dobaviPaket("proba"); skriiDownsell(); }}>Добави кутията за проба</button>
            <button type="button" className={st.tihBtn} onClick={skriiDownsell}>Не, благодаря</button>
          </div>
        </div>
      )}
      {(redove.length > 0 || priet) && (
        <div className={st.lepkava}>
          <button type="button" className={st.lepkavaBtn} onClick={() => setOtvorena(true)} aria-haspopup="dialog">
            <span aria-live="polite">
              Количката · {sm.broi} {sm.broi === 1 ? "артикул" : "артикула"} · {sm.teglo ? "≈ " : ""}
              {evro(sm.sbor)}
              {posledno && <span className={st.sr}>. Добавено: {posledno}</span>}
            </span>
            <b>Поръчай</b>
          </button>
        </div>
      )}
      {otvorena && (
        <div className={st.fon} onClick={zatvori}>
          <div ref={listRef} className={`${st.list} ${st.listKolichka}`} role="dialog" aria-modal="true" aria-labelledby="kol-h" tabIndex={-1} onClick={(e) => e.stopPropagation()}>
            <button type="button" className={st.zatvori} onClick={zatvori} aria-label="Затвори">✕</button>
            {priet ? (
              <div className={st.listTyalo}>
                <h3 id="kol-h" className={st.listIme}>Поръчката е приета ✓</h3>
                <div className={st.viber} aria-label="Пример за известие във Viber">
                  <AiTochka etiket="Известие във Viber" tekst="Щом поръчката влезе, клиентът получава потвърждение във Viber, а после и точната сума след претеглянето. Без ръчно писане." style={{ top: -16, right: 8 }} desno />
                  <span className={st.viberApp}>Viber · сега</span>
                  <b>Марков 1991</b>
                  <p>Здравей! Поръчката ти е приета. Ще я претеглим и ще ти пратим точната сума. Благодарим ти!</p>
                </div>
                <p className={st.belezhka}>Това е концепция. Поръчката е примерна и нищо не е изпратено.</p>
                <button type="button" className={o.btn} onClick={() => { setPriet(false); setOtvorena(false); }}>Обратно към сайта</button>
              </div>
            ) : (
              <div className={st.listTyalo}>
                <h3 id="kol-h" className={st.listIme}>Количката</h3>
                {!redove.length && <p className={st.belezhka}>Количката е празна. Избери нещо от витрината.</p>}
                <ul className={st.redove}>
                  {redove.map((r) => (
                    <li key={r.kluch}>
                      <span className={st.redIme}>
                        {imeRed(r)}
                        <small>{kolTekst(r)}</small>
                      </span>
                      <span className={st.stapki}>
                        <button type="button" onClick={() => promeniKol(r.kluch, -1)} aria-label={`По-малко ${imeRed(r)}`}>−</button>
                        <button type="button" onClick={() => promeniKol(r.kluch, 1)} aria-label={`Повече ${imeRed(r)}`}>+</button>
                      </span>
                      <span className={st.redCena}>{evro(cenaRed(r))}</span>
                      <button type="button" className={st.mahni} onClick={() => mahni(r.kluch)} aria-label={`Махни ${imeRed(r)}`}>✕</button>
                    </li>
                  ))}
                </ul>

                <div className={st.prag}>
                  <AiTochka etiket="Препоръки в количката" tekst="AI-то гледа какво има в количката и колко липсва до безплатната доставка, и предлага само неща, които вървят заедно." style={{ top: -18, right: 0 }} desno />
                  <div className={st.pragLenta} aria-hidden="true">
                    <span style={{ width: `${Math.min(100, (sm.sbor / DOSTAVKA.bezplatnaNad) * 100)}%` }} />
                  </div>
                  <p aria-live="polite">
                    {sm.bezplatna ? "🎉 Доставката е безплатна" : `Още ${evro(sm.doBezplatna)} до безплатна доставка (над ${evro(DOSTAVKA.bezplatnaNad)})`}
                  </p>
                  {pr.length > 0 && (
                    <ul className={st.upsell}>
                      {pr.map(({ p, kol, c }) => (
                        <li key={p.id}>
                          <img src={`${IMG}/${p.snimka}.webp`} alt="" width={64} height={43} />
                          <span>
                            {p.ime}
                            <small>{p.ed === "kg" ? `${grama(kol)} · ≈ ` : ""}{evro(c)}</small>
                          </span>
                          <button type="button" onClick={() => dobaviProdukt(p.id, kol)}>Добави</button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <fieldset className={st.nachini}>
                  <legend>Как да го получиш</legend>
                  {NACHINI.map((n) => {
                    const zabranen = n.id === "kurier" && samoKar;
                    return (
                      <label key={n.id} className={st.nachin} data-zabranen={zabranen || undefined}>
                        <input type="radio" name="nachin" checked={izbranNachin === n.id} disabled={zabranen} onChange={() => setNachin(n.id)} />
                        <span>
                          <b>{n.ime}</b>
                          <small>{zabranen ? "В количката има продукт „Само от каравана“." : n.opis}</small>
                        </span>
                        <em>{n.id === "kurier" ? (sm.bezplatna ? "0,00 €" : evro(DOSTAVKA.cena)) : "0,00 €"}</em>
                      </label>
                    );
                  })}
                </fieldset>

                <label className={st.bump}>
                  <input type="checkbox" checked={hlyab} onChange={(e) => setHlyab(e.target.checked)} />
                  <span>
                    <b>Сложи и хляб с квас от пещ на дърва</b>
                    <small>От пекарната до магазина. Цената му е в магазина и я добавяме към точната сума.</small>
                  </span>
                </label>

                <dl className={st.sumi}>
                  <div><dt>Продукти</dt><dd>{sm.teglo ? "≈ " : ""}{evro(sm.sbor)}</dd></div>
                  <div><dt>Доставка</dt><dd>{evro(dostavka)}</dd></div>
                  <div className={st.obshto}><dt>Общо</dt><dd>{sm.teglo ? "≈ " : ""}{evro(obshto)}</dd></div>
                </dl>
                {sm.teglo && <p className={st.belezhka}>≈ Продуктите на тегло ги претегляме и ти пращаме точната сума.</p>}
                {pod && <p className={st.belezhka}>Минималната поръчка е {evro(DOSTAVKA.minPoruchka)}.</p>}
                <button type="button" className={`${o.btn} ${st.poruchai}`} disabled={pod} onClick={() => { setPriet(true); izprazni(); }}>
                  Поръчай · {evro(obshto)}
                </button>
                <p className={st.belezhka}>Концепция: поръчката е примерна и нищо не се изпраща.</p>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}

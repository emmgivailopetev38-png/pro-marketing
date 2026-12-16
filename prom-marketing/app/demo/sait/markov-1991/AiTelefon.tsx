"use client";

import { useEffect, useRef, useState } from "react";
import o from "./osnova.module.css";
import st from "./sekcii2.module.css";
import { AiTochka } from "./AiTochka";
import { cenaPaket, PK } from "./sklad";
import { evro } from "./danni";

const KUTIYA = cenaPaket(PK.skara8).nova;

/** Разговорът е примерен: текст, без звук. Цените са от сайта им, отстъпката на кутията е примерна. */
const RAZGOVOR: { koi: "ai" | "klient"; t: string }[] = [
  { koi: "ai", t: "Здравейте, аз съм AI асистентът на Марков 1991. С какво да помогна?" },
  { koi: "klient", t: "Искам да взема за скара в събота. Ще сме към 8 души." },
  { koi: "ai", t: `Имаме кутия за скара за 8 души: 2 тарелки кебапчета, 2 тарелки кюфтета, кърначе, 1 кг сурова наденица и 1,5 кг свински врат. Излиза ${evro(KUTIYA)}.` },
  { koi: "klient", t: "Добре. Сложете и една луканка." },
  { koi: "ai", t: `Добавих луканка за 10,00 €. Общо ${evro(KUTIYA + 10)}. Как ще я вземете: с куриер, от караваната в София или от Благово?` },
  { koi: "klient", t: "От караваната в София, в петък." },
  { koi: "ai", t: "Записах я за петък в караваната в София, отворено е 08:00–20:00. Плащате на място. Наденицата и вратът се претеглят, точната сума ще ви дойде във Viber." },
  { koi: "klient", t: "Супер, благодаря!" },
  { koi: "ai", t: "Приятна скара! Потвърждението идва във Viber след минута." },
];

/** AI телефонът 24/7: балончетата идват едно по едно след „▶ Пусни разговора“. */
export function AiTelefon() {
  const [n, setN] = useState(0);
  const [pusnat, setPusnat] = useState(false);
  const [pishe, setPishe] = useState(false);
  const krai = n >= RAZGOVOR.length;
  const dolu = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!pusnat || krai) return;
    const t1 = setTimeout(() => setPishe(true), 300);
    const t2 = setTimeout(() => {
      setPishe(false);
      setN((x) => x + 1);
    }, 1100 + Math.min(1400, RAZGOVOR[n].t.length * 12));
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [pusnat, n, krai]);

  useEffect(() => {
    const el = dolu.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [n, pishe]);

  return (
    <section id="telefon" className={`${o.sekciya} ${st.telefonSek}`} aria-labelledby="tel-h">
      <div className={`${o.vatreshno} ${st.telefonRazp}`}>
        <div>
          <h2 id="tel-h" className={o.h2}>Поръчай по телефона, дори в 22:00</h2>
          <p className={o.vavod}>
            AI асистентът вдига, когато Мирослав не може: приема поръчката, предлага кутия и пита как да се получи. Първото, което казва, е че е AI. Сложното го прехвърля на човек.
          </p>
          <div className={o.vhodBtnove}>
            {!pusnat || krai ? (
              <button type="button" className={o.btn} onClick={() => { setN(0); setPusnat(true); }}>
                ▶ {krai ? "Пусни го пак" : "Пусни разговора"}
              </button>
            ) : (
              <button type="button" className={o.btn} onClick={() => { setPusnat(false); setPishe(false); }}>⏸ Пауза</button>
            )}
            {!krai && (
              <button type="button" className={`${o.btn} ${o.btnPrazen}`} onClick={() => { setPusnat(true); setN(RAZGOVOR.length); setPishe(false); }}>
                Покажи края
              </button>
            )}
          </div>
          <p className={o.primerno}>🤖 AI глас · симулация. Тук е само текстът на разговора.</p>
        </div>

        <div className={st.telefon}>
          <AiTochka etiket="AI телефон" tekst="Вдига 24/7 на номера на магазина, когато никой не може. Записва поръчката в системата и праща потвърждение във Viber." style={{ top: -16, left: 8 }} />
          <div className={st.telefonGore}>
            <b>Марков 1991</b>
            <small>{pusnat || n ? "разговор · 22:04" : "входящо обаждане"}</small>
          </div>
          <div ref={dolu} className={st.baloncheta} aria-live="polite">
            {n === 0 && !pishe && <p className={st.prazno}>Натисни „▶ Пусни разговора“.</p>}
            {RAZGOVOR.slice(0, n).map((r, i) => (
              <p key={i} className={r.koi === "ai" ? st.balonAi : st.balonKlient}>
                <span className={st.sr}>{r.koi === "ai" ? "AI асистентът: " : "Клиентът: "}</span>
                {r.t}
              </p>
            ))}
            {pishe && <p className={st.pishe} aria-label="пише">…</p>}
            {krai && <p className={st.gotovo}>✓ Поръчката е в системата · потвърждение във Viber</p>}
          </div>
        </div>
      </div>
    </section>
  );
}

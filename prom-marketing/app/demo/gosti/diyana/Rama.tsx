"use client";

import { useEffect, useRef } from "react";
import st from "./gosti.module.css";
import { GLAVI, STAPKI, type Sastoyanie } from "./danni";
import { Kotlon, Potok, Predava } from "./Ekrani1";
import { Otchet, Privetstvie, Znanie } from "./Ekrani2";
import { maloDvizhenie, type Deistvie } from "./obshti";

/* Рамката като истински софтуер: лента, меню с главите (за кого е всяка), водач стъпка по стъпка.
   Всяка стъпка рисува само своя екран, затова на телефон няма скрито съдържание. */
export function Rama({ s, d }: { s: Sastoyanie; d: (a: Deistvie) => void }) {
  const n = s.stapka;
  const stapka = STAPKI[n];
  const sledvashta = STAPKI[n + 1];
  const menuRef = useRef<HTMLElement>(null);

  // Активната глава се центрира в лентата на менюто. Само хоризонтално, без да мести страницата.
  useEffect(() => {
    const menu = menuRef.current;
    const akt = menu?.querySelector('[aria-current="step"]');
    if (!menu || !(akt instanceof HTMLElement)) return;
    const left = akt.offsetLeft - (menu.clientWidth - akt.offsetWidth) / 2;
    menu.scrollTo({ left, behavior: maloDvizhenie() ? "auto" : "smooth" });
  }, [stapka.glava]);

  return (
    <div className={st.rama} id="demo">
      <div className={st.ramaLenta}>
        <b>Апартаментите в Кабакум · Асистент за гостите</b>
        <span className={st.simulacia}>▶ Симулация на една нощ</span>
      </div>
      <nav className={st.menu} aria-label="Екраните на системата" ref={menuRef}>
        {GLAVI.map((g) => {
          const parva = STAPKI.findIndex((x) => x.glava === g.id);
          const akt = stapka.glava === g.id;
          const vidyana = STAPKI.some((x, i) => x.glava === g.id && s.vidyani.includes(i));
          return (
            <button key={g.id} type="button" className={st.menuBtn} aria-current={akt ? "step" : undefined} onClick={() => d({ t: "idi", n: parva })}>
              <b>
                {g.ime} {vidyana && !akt ? "✓" : ""}
              </b>
              <small>{g.zaKogo}</small>
            </button>
          );
        })}
      </nav>

      <div className={st.vodachGore}>
        <span className={st.broi}>
          Стъпка {n + 1} от {STAPKI.length}
        </span>
        <h3 className={st.stapkaZ}>{stapka.zaglavie}</h3>
        <p className={st.stapkaT}>{stapka.tekst}</p>
      </div>

      <div className={st.stsena}>
        {n === 0 && <Potok s={s} d={d} />}
        {n === 1 && <Kotlon s={s} d={d} />}
        {n === 2 && <Predava s={s} d={d} />}
        {n === 3 && <Privetstvie s={s} d={d} />}
        {n === 4 && <Znanie s={s} d={d} />}
        {n === 5 && <Otchet s={s} d={d} />}
      </div>

      <div className={st.vodachDolu}>
        <button type="button" className={`${st.btn} ${st.btnTih}`} onClick={() => d({ t: "idi", n: n - 1 })} disabled={n === 0}>
          ← Назад
        </button>
        {sledvashta ? (
          <button type="button" className={`${st.btn} ${st.btnGlaven}`} onClick={() => d({ t: "idi", n: n + 1 })}>
            Напред: {sledvashta.zaglavie}
          </button>
        ) : (
          <button type="button" className={`${st.btn} ${st.btnGlaven}`} onClick={() => d({ t: "otnachalo" })}>
            ⟲ Пусни отначало
          </button>
        )}
      </div>
      {n < STAPKI.length - 1 && (
        <button type="button" className={st.pokazhiKraya} onClick={() => d({ t: "idi", n: STAPKI.length - 1 })}>
          Покажи края: отчета в 8:00
        </button>
      )}
      <p className={st.belezhka}>Гостите, часовете и текстовете са примерни. В системата влизат твоите апартаменти и правила.</p>
    </div>
  );
}

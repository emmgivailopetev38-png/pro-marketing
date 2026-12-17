"use client";

import { useEffect, useRef } from "react";
import { KANAL_IME, RAZGOVOR, type KogaVika } from "./danni";
import { Broi } from "./obshti";
import { broyachi, type Red } from "./smetki";
import type { Xs } from "./useXs";
import e from "./ekrani.module.css";

/* „Отговаря вместо Вас“: въпросите идват един по един от Messenger, Instagram и коментарите.
   Видимо: какво предава на Вас, една хваната грешка (паркингът) и настройката „Кога да Ви вика“. */

const KOGA: { id: KogaVika; ime: string }[] = [
  { id: "personalni", ime: "Само за персонални и непознати въпроси" },
  { id: "cena", ime: "И за всичко с цена" },
];

export function KogaIzbor({ d }: { d: Xs }) {
  return (
    <div className={e.chipove} role="radiogroup" aria-label="Кога асистентът Ви вика">
      {KOGA.map((k) => (
        <button key={k.id} type="button" role="radio" aria-checked={d.koga === k.id} className={`${e.chipBtn} ${d.koga === k.id ? e.chipAkt : ""}`} onClick={() => d.setKoga(k.id)}>
          {k.ime}
        </button>
      ))}
    </div>
  );
}

function Balon({ x, d, posleden }: { x: Red; d: Xs; posleden: boolean }) {
  if (x.koi === "klient") return <p className={e.bKlient}>{x.t}</p>;
  if (x.koi === "vie")
    return (
      <div className={e.kamVas}>
        <p className={e.kamVasZ}>📲 На Вашия телефон: „{x.t}“</p>
        {d.nauchi ? (
          <p className={e.nauchi}>✓ Вече знае. Следващия път отговаря сам, с Вашите думи.</p>
        ) : (
          <>
            <p className={e.dreben}>Асистентът не знае отговора и не измисля. Отговорете веднъж:</p>
            <label className={e.pole}>
              Вашият отговор <small>(примерен, сменете го)</small>
              <input value={d.otgovor} onChange={(ev) => d.setOtgovor(ev.target.value)} maxLength={140} />
            </label>
            <button type="button" className={`${e.btnGlavenMal} ${posleden ? e.svetva : ""}`} onClick={d.otgovori}>
              Изпратете и научете
            </button>
          </>
        )}
      </div>
    );
  return (
    <div className={e.bAi}>
      <span className={e.bAiZ}>🤖 AI асистентът на XS GYM</span>
      <p>{x.t}</p>
      {x.predadeno ? <span className={`${e.st} ${e.st_predadeno}`}>→ предадено на Вас</span> : null}
    </div>
  );
}

export function EkranAsistent({ d }: { d: Xs }) {
  const b = broyachi(d.otgovoreni, d.koga);
  const lentaRef = useRef<HTMLDivElement>(null);
  const vidimi = d.redove.slice(0, d.pokazaniRedove);

  /* Новото съобщение е отдолу: лентата се плъзга до него. */
  useEffect(() => {
    const l = lentaRef.current;
    if (l) l.scrollTo({ top: l.scrollHeight, behavior: d.malkoDvizhenie ? "auto" : "smooth" });
  }, [d.pokazaniRedove, d.nauchi, d.malkoDvizhenie]);

  const grupi = RAZGOVOR.map((c, i) => ({ c, redove: vidimi.filter((x) => x.conv === i) })).filter((g) => g.redove.length);

  return (
    <div className={e.dvaStalba}>
      <div className={e.asistent}>
        <dl className={e.broyachi}>
          <div>
            <dt>отговори сам</dt>
            <dd>
              <Broi n={b.sam} />
            </dd>
          </div>
          <div>
            <dt>предаде на Вас</dt>
            <dd>
              <Broi n={b.predadeni} />
            </dd>
          </div>
          <div>
            <dt>записани за пробна</dt>
            <dd>
              <Broi n={b.proba} />
            </dd>
          </div>
        </dl>

        <div className={e.kontroli}>
          {!d.aGotovo && !d.chakaVas ? (
            <button type="button" className={e.btnMal} onClick={() => d.setAPauza(!d.aPauza)}>
              {d.aPauza ? "▶ Продължете" : "⏸ Пауза"}
            </button>
          ) : null}
          {!d.aGotovo ? (
            <button type="button" className={e.btnMal} onClick={d.pokajiKrayaAsistent}>
              Покажете края
            </button>
          ) : (
            <span className={e.gotovoMal}>Всеки въпрос получи отговор ✓</span>
          )}
        </div>

        <div ref={lentaRef} className={e.lenta} aria-live="polite" tabIndex={0} aria-label="Входящите съобщения">
          {grupi.map(({ c, redove }) => (
            <article key={c.id} className={e.razgovor}>
              <p className={e.razgovorZ}>
                <span className={`${e.kanal} ${e[`k_${c.kanal}`]}`}>{KANAL_IME[c.kanal]}</span> {c.chas}
                {c.posleNauchi ? <span className={`${e.st} ${e.st_odobren}`}>вече знае</span> : null}
              </p>
              {redove.map((x, i) => (
                <Balon key={`${c.id}-${i}`} x={x} d={d} posleden={d.chakaVas} />
              ))}
              {c.tema === "proba" && redove.length === c.repliki.length ? <span className={`${e.st} ${e.st_odobren}`}>✓ записан за пробна тренировка, утре 18:00</span> : null}
            </article>
          ))}
          {!grupi.length ? <p className={e.prazno}>Първият въпрос идва…</p> : null}
        </div>
      </div>

      <aside className={e.panel}>
        <h3 className={e.panelZ}>Кога да Ви вика</h3>
        <KogaIzbor d={d} />
        <p className={e.dreben}>
          {d.koga === "cena"
            ? "Сега въпросът за месечната карта отива при Вас, без цена в отговора."
            : "Сега асистентът казва цената на картата сам. Изберете „И за всичко с цена“ и вижте разликата в разговора."}
        </p>
        <p className={e.dreben}>Цената в отговора е примерна. В системата влизат Вашите цени и карти.</p>
      </aside>
    </div>
  );
}

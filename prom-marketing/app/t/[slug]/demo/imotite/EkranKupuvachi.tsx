"use client";

import { KANAL_IME, obyava } from "./danni";
import { Broi } from "./obshti";
import type { Im } from "./useImoti";
import e from "./ekrani.module.css";

/* Купувачите пишат от сайта, Messenger и Instagram, и в 23:00. Асистентът отговаря сам,
   предава цената на брокера и пита Вас, когато не знае. Научава от отговора Ви. */

export function EkranKupuvachi({ d }: { d: Im }) {
  const vidimi = d.redove.slice(0, d.pokazaniRedove);
  const predadeni = vidimi.filter((x) => x.koi === "predadeno").length + (d.nauchi && vidimi.some((x) => x.koi === "vie") ? 1 : 0);

  return (
    <div className={e.kupuvachi}>
      <dl className={e.broyachi}>
        <div>
          <dt>Запитвания</dt>
          <dd>
            <Broi n={d.zapochnati} />
          </dd>
        </div>
        <div>
          <dt>Предадени на брокера</dt>
          <dd>
            <Broi n={predadeni} />
          </dd>
        </div>
        <div>
          <dt>Нов отговор научен</dt>
          <dd>{d.nauchi ? "✓" : "–"}</dd>
        </div>
      </dl>

      <div className={e.kontroli}>
        {!d.aGotovo ? (
          <button type="button" className={e.btnMal} onClick={() => d.setAPauza(!d.aPauza)}>
            {d.aPauza ? "▶ Продължете" : "⏸ Пауза"}
          </button>
        ) : null}
        {!d.aGotovo ? (
          <button type="button" className={e.btnMal} onClick={d.pokajiKrayaKupuvachi}>
            Покажете края
          </button>
        ) : (
          <span className={e.gotovoMal}>Готово за вечерта ✓</span>
        )}
      </div>

      <div className={e.lenta} aria-live="polite">
        {vidimi.map((x, i) => {
          const glava = i === 0 || x.conv !== vidimi[i - 1].conv;
          return (
            <div key={`${x.conv}-${i}`} className={e.razgovor}>
              {glava ? (
                <p className={e.razgovorZ}>
                  <span className={`${e.kanal} ${e[`k_${x.kanal}`]}`}>{KANAL_IME[x.kanal]}</span>
                  {x.chas} · {obyava(x.obyava).zaglavie}
                </p>
              ) : null}
              {x.koi === "klient" ? <p className={e.bKlient}>{x.t}</p> : null}
              {x.koi === "ai" ? (
                <p className={e.bAi}>
                  <span className={e.bAiZ}>🤖 AI асистент</span>
                  {x.t}
                </p>
              ) : null}
              {x.koi === "predadeno" ? <p className={e.predadeno}>📲 {x.t}</p> : null}
              {x.koi === "vie" ? (
                <div className={e.kamVas}>
                  <p className={e.kamVasZ}>📲 До Вас, 23:16: „{x.t}“</p>
                  {d.nauchi ? (
                    <p className={e.nauchi}>✓ Отговорихте. Асистентът вече знае това.</p>
                  ) : (
                    <>
                      <label className={e.pole}>
                        Вашият отговор <small>пишете каквото искате, асистентът ще го каже</small>
                        <input value={d.otgovor} onChange={(ev) => d.setOtgovor(ev.target.value)} maxLength={140} />
                      </label>
                      <button type="button" className={`${e.btnGlavenMal} ${e.svetva}`} onClick={d.otgovori}>
                        Изпратете отговора
                      </button>
                    </>
                  )}
                </div>
              ) : null}
            </div>
          );
        })}
        {!vidimi.length ? <p className={e.prazno}>Запитванията идват едно по едно…</p> : null}
      </div>
      <p className={e.dreben}>Разговорите са примерни. Асистентът знае само Вашите обяви и каквото сте му казали.</p>
    </div>
  );
}

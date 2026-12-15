"use client";

import { evro, faza as fazaDanni } from "./danni";
import { HVANATA, HVANATA_PRICHINA, REKLAMI, kakvoStana, type Reklama } from "./danniReklami";
import type { Mashina } from "./useMashina";
import e from "./ekrani.module.css";

/* Агентът за рекламите: преглед на всеки 3 дни, слабите спират, бюджетът отива към работещите.
   Целта е действие: регистриран обект (хотелите) или резервация (пътниците). */

function status(r: Reklama, m: Mashina) {
  if (m.pauzirani.includes(r.id)) return { t: "На пауза от теб", c: e.stPauza, mozhe: "pusni" as const };
  if (r.status === "spryana" && !m.pusnati.includes(r.id)) return { t: "Спряна от агента", c: e.stSpryana, mozhe: "pusni" as const };
  if (r.status === "uchi") return { t: "Нова · учи се, 2 дни", c: e.stUchi, mozhe: "pauza" as const };
  if (r.nai) return { t: m.budjetSam || m.budjetOdobren ? "Активна · +20 % бюджет" : "Активна · най-добра", c: e.stNai, mozhe: "pauza" as const };
  return { t: "Активна", c: e.stAktivna, mozhe: "pauza" as const };
}

export function EkranReklami({ m }: { m: Mashina }) {
  const f = fazaDanni(m.faza);
  const reklami = REKLAMI[m.faza];
  const maks = Math.max(...reklami.map((r) => r.evro ?? 0));
  const h = HVANATA[m.faza];
  const lenta = kakvoStana(m.faza, m.budjetSam, m.budjetOdobren);

  return (
    <div className={e.reklami}>
      <p className={e.ekranUvod}>
        Цел на всяка реклама: <b>{f.cel}</b>. Преглед на всеки 3 дни. Числата са примерни.
      </p>

      <ul className={e.reklamiSpisak} aria-label="Рекламите">
        {reklami.map((r) => {
          const s = status(r, m);
          return (
            <li key={r.id} className={`${e.reklama} ${r.nai ? e.reklamaNai : ""}`}>
              <div className={e.reklamaGlava}>
                <b>{r.ime}</b>
                <span className={`${e.st} ${s.c}`}>{s.t}</span>
              </div>
              <p className={e.reklamaMeta}>
                {r.vid} · {r.auditoria} · {r.rezultat} {m.faza === "b2b" ? (r.rezultat === 1 ? "обект" : "обекта") : r.rezultat === 1 ? "резервация" : "резервации"}
              </p>
              <div className={e.stalb} aria-label={r.evro === null ? "още няма достатъчно данни" : `${evro(r.evro)} за ${f.cel}`}>
                <span className={e.stalbLenta} aria-hidden="true">
                  <i style={{ width: r.evro === null ? "0%" : `${Math.max(6, (r.evro / maks) * 100)}%` }} />
                </span>
                <span className={e.stalbChislo}>
                  {r.evro === null ? "още учи" : `${evro(r.evro)} за ${f.cel}`}
                  <small> · примерно</small>
                </span>
              </div>
              {r.status === "spryana" && !m.pusnati.includes(r.id) && !m.pauzirani.includes(r.id) ? (
                <p className={e.prichina}>✦ Агентът: {r.prichina}.</p>
              ) : null}
              <button
                type="button"
                className={e.btnTihMalak}
                onClick={() => (s.mozhe === "pusni" ? m.pusniOtnovo(r.id, r.ime) : m.pauzirai(r.id, r.ime))}
              >
                {s.mozhe === "pusni" ? "▶ Пусни отново" : "⏸ Пауза"}
              </button>
            </li>
          );
        })}
      </ul>

      <div className={e.reklamiDolu}>
        <section className={e.hvanato} aria-labelledby="hvanato-z">
          <p id="hvanato-z" className={e.hvanatoZ}>
            ⛔ Спряна преди пускане
          </p>
          <p>
            <s>{h.staro}</s>
          </p>
          <p className={e.dreben}>{HVANATA_PRICHINA}</p>
          <p className={e.hvanatoNovo}>
            <small>Агентът я пренаписа:</small> {h.novo}
          </p>
          {m.hvanataOk ? (
            <p className={e.statusOk}>Одобрено ✓ · пусната</p>
          ) : (
            <button type="button" className={e.btnMalak} onClick={m.odobriHvanata}>
              ✓ Одобри новия текст
            </button>
          )}
        </section>

        <section className={e.nastroika} aria-labelledby="budjet-z">
          <p id="budjet-z" className={e.hvanatoZ}>
            Колко може да мести бюджета сам
          </p>
          <div className={e.prevkl} role="group" aria-label="Колко може да мести бюджета сам">
            <button type="button" className={`${e.prevklBtn} ${m.budjetSam ? e.prevklAkt : ""}`} aria-pressed={m.budjetSam} onClick={() => m.smeniBudjet(true)}>
              до 20 % между рекламите
            </button>
            <button type="button" className={`${e.prevklBtn} ${!m.budjetSam ? e.prevklAkt : ""}`} aria-pressed={!m.budjetSam} onClick={() => m.smeniBudjet(false)}>
              само след твоето „Одобри“
            </button>
          </div>
          <p className={e.dreben}>Общият бюджет го решаваш ти. Агентът само мести между рекламите.</p>
        </section>
      </div>

      <section className={e.kakvoStana} aria-labelledby="stana-z">
        <p id="stana-z" className={e.hvanatoZ}>
          Какво стана
        </p>
        <ol aria-live="polite">
          {lenta.map((s) => (
            <li key={s.chas + s.tekst} className={s.chaka ? e.redChaka : undefined}>
              <span className={e.znakAgent}>✦ AI агент</span>
              <span className={e.chas}>{s.chas}</span>
              <span className={e.redTekst}>
                {s.tekst}
                {s.chaka ? (
                  <span className={e.redBtn}>
                    <span className={e.chaka}>чака твоето „Одобри“</span>
                    <button type="button" className={e.btnMalak} onClick={m.odobriBudjet}>
                      ✓ Одобри
                    </button>
                  </span>
                ) : null}
              </span>
            </li>
          ))}
          {m.tiRedove.map((t, i) => (
            <li key={`ti-${i}`} className={e.redTi}>
              <span className={e.znakTi}>Ти</span>
              <span className={e.chas}>{t.chas}</span>
              <span className={e.redTekst}>{t.tekst}</span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

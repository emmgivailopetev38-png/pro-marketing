"use client";

import { useEffect, useState, type ReactNode } from "react";
import { BIZNESI, evro, otchet, type Biznes } from "./danni";
import type { Mashina } from "./useMashina";
import st from "./ekrani.module.css";

/* Краят на демото: отчетът в понеделник, 8:00, като чат на телефона, за двата
   бизнеса. Числата се смятат от същия масив като в другите екрани (примерни). */

const broi = (n: number, edno: string, mnogo: string) => `${n} ${n === 1 ? edno : mnogo}`;

function Izvori({ redove }: { redove: { ime: string; n: number }[] }) {
  const maks = Math.max(1, ...redove.map((r) => r.n));
  return (
    <div className={st.izvori}>
      <p className={st.izvoriZ}>Откъде дойдоха запитванията</p>
      <ul>
        {redove.map((r) => (
          <li key={r.ime}>
            <span className={st.izvorIme}>{r.ime}</span>
            <span className={st.izvorLenta} aria-hidden="true">
              <i style={{ width: `${(r.n / maks) * 100}%` }} />
            </span>
            <b>{r.n}</b>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function EkranOtchet({ m }: { m: Mashina }) {
  const red: Biznes[] = m.biznes === "remonti" ? ["remonti", "agencia"] : ["agencia", "remonti"];
  const baloni: { k: string; s: ReactNode; glava?: boolean }[] = [];
  for (const b of red) {
    const o = otchet(b, m.izborZa(b));
    const info = BIZNESI.find((x) => x.id === b);
    const nai = o.izvori[0];
    baloni.push(
      { k: `${b}-z`, s: `${info?.ikona} ${info?.ime}`, glava: true },
      {
        k: `${b}-p`,
        s: `📣 Излязоха: ${broi(o.postove, "пост", "поста")} и ${broi(o.storita, "стори", "сторита")}${o.chakat > 0 ? ` · чакат теб: ${o.chakat}` : ""}`,
      },
      {
        k: `${b}-s`,
        s: `💬 Съобщения: ${o.sOtgovor} с отговор · ${o.predadeni} предадено на теб${o.chernovi > 0 ? ` · ${broi(o.chernovi, "отговор чака", "отговора чакат")} теб` : ""}`,
      },
      { k: `${b}-q`, s: `📩 Запитвания: ${o.zapitvania} (${o.otSaobshtenia} от съобщения${o.reklamaOk ? `, ${o.otReklamata} от рекламата` : ""}) · най-много от ${nai ? `${nai.ime.charAt(0).toLowerCase()}${nai.ime.slice(1)} (${nai.n})` : "никъде"}` },
      {
        k: `${b}-r`,
        s: o.reklamaOk
          ? `💶 Реклама: похарчени ${evro(o.pohartcheno)} · ${o.klikove} клика · ${broi(o.otReklamata, "запитване", "запитвания")}`
          : "💶 Реклама: чака твоето „Одобри“, още не е тръгнала.",
      },
      { k: `${b}-g`, s: <Izvori redove={o.izvori} /> },
    );
  }
  const vsichki = baloni.length;
  const [n, setN] = useState(m.malkoDvizhenie ? vsichki : 0);

  useEffect(() => {
    if (m.malkoDvizhenie) return;
    const t = window.setInterval(() => {
      setN((x) => {
        if (x >= vsichki) {
          window.clearInterval(t);
          return x;
        }
        return x + 1;
      });
    }, 420);
    return () => window.clearInterval(t);
  }, [m.malkoDvizhenie, vsichki]);

  const pokazani = m.malkoDvizhenie ? vsichki : n;

  return (
    <div className={st.otchetMrezha}>
      <div>
        <p className={st.ekranUvod}>Понеделник, 21.12, 8:00. Това идва на телефона ти.</p>
        <p className={st.dreben}>
          Числата са примерни и се смятат от същата седмица: постовете, съобщенията и рекламата. Одобри пост в „Кажи му“ и ще го видиш и тук.
        </p>
      </div>
      <div className={st.telefon} aria-label="Отчетът в понеделник на телефона (примерен)">
        <div className={st.telGlava}>
          <span className={st.fbAvatar} aria-hidden="true">
            М
          </span>
          <span>
            <b>Маркетинг асистент</b>
            <small>отчетът за седмицата 16–20.12</small>
          </span>
        </div>
        <div className={st.chat}>
          <ul className={st.chatRedove}>
            {baloni.slice(0, pokazani).map((x) => (
              <li key={x.k} className={x.glava ? st.chatGlava : undefined}>
                {x.s}
              </li>
            ))}
          </ul>
          {pokazani < vsichki ? (
            <p className={st.chatPishe} aria-hidden="true">
              пише…
            </p>
          ) : (
            <p className={st.gotovo}>Готово за седмицата ✓ Следващата чака снимките ти.</p>
          )}
        </div>
        {pokazani < vsichki ? (
          <button type="button" className={st.btnTelefon} onClick={() => setN(vsichki)}>
            Покажи целия отчет
          </button>
        ) : null}
      </div>
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import { KOMENTARI, fmt, pub, sborove } from "./danni";
import type { Mashina } from "./useMashina";
import st from "./ekrani.module.css";

/* Краят на демото: отчетът в неделя вечер като чат на телефона.
   Числата идват от същите дни като в „Седмицата“ (примерни). */

export function EkranOtchet({ m }: { m: Mashina }) {
  const s = sborove(m.broi);
  const otgovoreni = KOMENTARI.filter((k) => m.kom[k.id] === "publikuvan").length;
  const redove = [
    `📝 Публикации: ${s.publikacii}`,
    `👁 Показвания: ${fmt(s.pokazvania)}`,
    `👍 Реакции: ${fmt(s.reakcii)}`,
    `💬 Коментари: ${fmt(s.komentari)} (отговорени с твое одобрение: ${otgovoreni})`,
    `➕ Нови последователи: ${fmt(s.posledovateli)}`,
    `⭐ Най-далеч стигна: „${pub(s.naiSilna.pubId).kuka}“ (${s.naiSilna.den.toLowerCase()}, ${fmt(s.naiSilna.pokazvania)} показвания)`,
    "📩 Запитвания от коментари: 1, при теб е",
  ];
  const [n, setN] = useState(m.malkoDvizhenie ? redove.length : 0);

  useEffect(() => {
    if (m.malkoDvizhenie) return;
    const t = window.setInterval(() => {
      setN((x) => {
        if (x >= redove.length) {
          window.clearInterval(t);
          return x;
        }
        return x + 1;
      });
    }, 450);
    return () => window.clearInterval(t);
  }, [m.malkoDvizhenie, redove.length]);

  const vsichko = m.malkoDvizhenie ? redove.length : n;

  return (
    <div className={st.otchetMrezha}>
      <div>
        <p className={st.ekranUvod}>Неделя, 20.12, 19:00. Това идва на телефона ти.</p>
        <p className={st.dreben}>
          Числата са примерни и се смятат от дните в „Седмицата“. Смени там „Публикации на седмица“ и виж как се сменят и тук.
        </p>
      </div>
      <div className={st.telefon} aria-label="Седмичният отчет на телефона (примерен)">
        <div className={st.telGlava}>
          <span className={st.liAvatar} aria-hidden="true">
            Л
          </span>
          <span>
            <b>LinkedIn машината</b>
            <small>отчетът за седмицата</small>
          </span>
        </div>
        <div className={st.chat}>
          <p className={st.chatZaglavie}>Левен · седмицата 14–20.12</p>
          <ul className={st.chatRedove}>
            {redove.slice(0, vsichko).map((r) => (
              <li key={r.slice(0, 6)}>{r}</li>
            ))}
          </ul>
          {vsichko < redove.length ? (
            <p className={st.chatPishe} aria-hidden="true">
              пише…
            </p>
          ) : (
            <p className={st.gotovo}>Готово за седмицата ✓ Следващата е наредена, чака бележките ти.</p>
          )}
        </div>
        {vsichko < redove.length ? (
          <button type="button" className={st.btnTih} onClick={() => setN(redove.length)}>
            Покажи целия отчет
          </button>
        ) : null}
      </div>
    </div>
  );
}

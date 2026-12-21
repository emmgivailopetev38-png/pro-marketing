"use client";

import { useEffect, useState } from "react";
import { NESHTA, evro, kluch } from "./danni";
import { REKLAMI, otchet } from "./danniReklami";
import type { Mashina } from "./useMashina";
import e from "./ekrani.module.css";

/* Краят на демото: отчетът в понеделник 8:00, като съобщение в чат на телефона.
   Редовете зависят от фазата и от това, което той е пипнал в демото. */

function redove(m: Mashina): { t: string; glava?: boolean }[] {
  const o = otchet(m.faza);
  const r = REKLAMI[m.faza];
  const nai = o.nai;
  const spryana = r.find((x) => x.status === "spryana");
  const odobreni = NESHTA.filter((_, i) => m.odobreni.includes(kluch(m.faza, i))).length;
  const edinica = m.faza === "b2b" ? "обект" : "резервация";
  const budjet = m.budjetSam
    ? `20 % от бюджета към „${nai?.ime}“.`
    : m.budjetOdobren
      ? `20 % от бюджета към „${nai?.ime}“, след твоето „Одобри“.`
      : `Предложих 20 % към „${nai?.ime}“. Чака твоето „Одобри“.`;
  const spryaTi = m.pauzirani.length > 0 ? ` Ти спря ${m.pauzirani.length === 1 ? "1 реклама" : `${m.pauzirani.length} реклами`}.` : "";
  const pusnaTi = r
    .filter((x) => m.pusnati.includes(x.id))
    .map((x) => ` Ти пусна отново „${x.ime}“.`)
    .join("");
  const spryanaTekst = spryana && m.pusnati.includes(spryana.id) ? "" : `„${spryana?.ime}“ на пауза. `;
  const otTeb = spryaTi + pusnaTi;
  return [
    { t: "Твоята платформа · седмицата", glava: true },
    { t: `${m.faza === "b2b" ? "🏨" : "🧳"} ${o.glavno}: ${o.broi} · примерно` },
    { t: `📍 ${o.gradove.map((g) => `${g.grad} ${g.n}`).join(" · ")}` },
    { t: `🎬 Най-силен пост: ${o.post}` },
    { t: `📊 От рекламите: ${o.otReklami} · без реклама: ${o.organichno}` },
    { t: `📣 Най-добра реклама: „${nai?.ime}“ · ${evro(nai?.evro ?? 0)} за ${edinica}` },
    { t: `🔧 Смених: ${spryanaTekst}${budjet}${otTeb}` },
    { t: `✅ Одобрени от теб: ${odobreni} от ${NESHTA.length} · 💬 2 коментара чакаха теб` },
    { t: `➡ Следващата седмица: ${o.sledvashta}` },
  ];
}

export function EkranOtchet({ m }: { m: Mashina }) {
  const vsichki = redove(m);
  const [pokazani, setPokazani] = useState(m.malkoDvizhenie ? vsichki.length : 0);
  const o = otchet(m.faza);
  const maks = Math.max(...o.gradove.map((g) => g.n));
  const gotovo = pokazani >= vsichki.length;

  useEffect(() => {
    if (pokazani >= vsichki.length) return;
    const t = window.setTimeout(() => setPokazani((n) => n + 1), pokazani === 0 ? 500 : 900);
    return () => window.clearTimeout(t);
  }, [pokazani, vsichki.length]);

  return (
    <div className={e.otchetMrezha}>
      <div className={e.telefon}>
        <div className={e.telGlava}>
          <span className={e.logo} aria-hidden="true">
            ✦
          </span>
          <span>
            <b>Маркетинг агенти</b>
            <small>Понеделник, 08:00</small>
          </span>
        </div>
        <div className={e.chat}>
          <ol className={e.chatRedove} aria-live="polite">
            {vsichki.slice(0, pokazani).map((r) => (
              <li key={r.t} className={r.glava ? e.chatGlava : undefined}>
                {r.t}
              </li>
            ))}
          </ol>
          {gotovo ? (
            <p className={e.gotovo}>Готово за седмицата ✓</p>
          ) : (
            <p className={e.chatPishe}>агентът пише…</p>
          )}
        </div>
        {!gotovo ? (
          <button type="button" className={e.btnTelefon} onClick={() => setPokazani(vsichki.length)}>
            Покажи целия отчет
          </button>
        ) : null}
      </div>

      <figure className={e.gradove}>
        <figcaption className={e.hvanatoZ}>
          {o.glavno} по градове · примерно
        </figcaption>
        <ul>
          {o.gradove.map((g) => (
            <li key={g.grad}>
              <span className={e.gradIme}>{g.grad}</span>
              <span className={e.izvorLenta} aria-hidden="true">
                <i style={{ width: `${(g.n / maks) * 100}%` }} />
              </span>
              <b>{g.n}</b>
            </li>
          ))}
        </ul>
        <p className={e.dreben}>Общо {o.broi}. Отчетът идва всеки понеделник в 8:00, на телефона ти.</p>
      </figure>
    </div>
  );
}

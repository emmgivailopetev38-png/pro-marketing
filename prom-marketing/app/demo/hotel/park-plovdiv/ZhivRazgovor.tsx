"use client";

import { useState } from "react";
import st from "./park.module.css";
import { PODSKAZKI, TAVAN_SEK } from "./danni";
import { Primer } from "./Primer";
import { mmss, type Razgovor } from "./useRazgovor";

/* Уау-то: голям бутон → жив разговор с AI рецепцията. Ако не тръгне: човешко
   съобщение и веднага примерният разговор на същото място. */

const GRESHKI = {
  vgraden: "Отворете страницата в Chrome или Safari, за да говорите с асистента.",
  mikrofon: "Разговорът на живо иска микрофона. Разрешете го в браузъра и натиснете пак.",
  drugo: "Разговорът на живо не тръгна в момента.",
} as const;

export function ZhivRazgovor({ r }: { r: Razgovor }) {
  const [podskazka, setPodskazka] = useState<number | null>(null);
  const [primer, setPrimer] = useState(0);
  const aktiven = r.faza === "svarzva" || r.faza === "govori" || r.faza === "slusha";

  if (primer > 0) {
    return (
      <div className={st.panel}>
        <Primer key={primer} avtomatichno />
        <button type="button" className={`${st.btn} ${st.btnMesing} ${st.btnShirok}`} onClick={() => { setPrimer(0); r.start(); }}>
          🎙 Говорете с AI рецепцията
        </button>
      </div>
    );
  }

  if (aktiven) {
    return (
      <div className={st.panel}>
        <div className={st.prozorecLenta}>
          <span>AI рецепция · Парк Хотел Пловдив</span>
          <span className={st.znachkaAi}>🤖 AI глас</span>
        </div>
        <div className={st.status} role="status">
          <span className={r.faza === "govori" ? st.tochkaGovori : st.tochkaSlusha} aria-hidden="true" />
          <span>
            {r.faza === "svarzva" ? "Свързване… Позволете микрофона, ако браузърът попита." : r.faza === "govori" ? "Говори асистентът…" : "Слуша Ви…"}
          </span>
          <span className={st.chasovnik}>
            {mmss(r.sek)} / {mmss(TAVAN_SEK)}
          </span>
        </div>
        <ol className={st.balonche} aria-live="polite">
          {r.repliki.length === 0 && r.faza !== "svarzva" && <li className={st.balPrazno}>Асистентът започва след секунда.</li>}
          {r.repliki.map((x) => (
            <li key={x.id} className={x.ot === "ai" ? st.balAi : st.balGost}>
              <span className={st.balKoi}>{x.ot === "ai" ? "🤖 Асистентът" : "Вие"}</span>
              {x.tekst}
            </li>
          ))}
        </ol>
        <button type="button" className={`${st.btn} ${st.btnKrai} ${st.btnShirok}`} onClick={r.kraj}>
          ■ Край на разговора
        </button>
      </div>
    );
  }

  return (
    <div className={st.panel}>
      {r.faza === "krai" && r.kraen && <KartaSled r={r} />}

      {r.faza === "greshka" && r.greshka && (
        <div className={st.greshka} role="alert">
          <p>{GRESHKI[r.greshka]}</p>
          <button type="button" className={`${st.btn} ${st.btnTamen} ${st.btnShirok}`} onClick={() => setPrimer((n) => n + 1)}>
            ▶ Вижте примерен разговор
          </button>
        </div>
      )}

      <button type="button" className={`${st.btn} ${st.btnMesing} ${st.btnGolyam}`} onClick={r.start}>
        {r.faza === "krai" ? "🎙 Говорете пак" : "🎙 Говорете с AI рецепцията"}
      </button>
      <p className={st.podButona}>
        <span className={st.znachkaAi}>🤖 AI глас</span> Разговорът се записва за демото. Не казвайте данни на карта.
      </p>

      {r.faza !== "krai" && (
        <>
          <p className={st.podskazkiNad}>Кажете например:</p>
          <ul className={st.podskazki}>
            {PODSKAZKI.map((p, i) => (
              <li key={p}>
                <button
                  type="button"
                  aria-pressed={podskazka === i}
                  className={podskazka === i ? st.podskazkaIzbrana : st.podskazka}
                  onClick={() => setPodskazka(podskazka === i ? null : i)}
                >
                  „{p}“
                </button>
              </li>
            ))}
          </ul>
          {podskazka !== null && <p className={st.podskazkaBel}>Натиснете бутона и го кажете на глас.</p>}
          <p className={st.ezici}>🌍 Говорете на английски, немски или руски. Асистентът минава на Вашия език.</p>
        </>
      )}
    </div>
  );
}

function KartaSled({ r }: { r: Razgovor }) {
  const k = r.kraen;
  if (!k) return null;
  return (
    <div className={st.karta}>
      <p className={st.kartaNad}>Това получава рецепцията след всяко обаждане</p>
      <div className={st.kartaTyalo}>
        <p className={st.kartaZagl}>
          📩 Ново обаждане · {k.chas} · {mmss(k.sek)}
        </p>
        {r.repliki.length > 0 ? (
          <ol className={st.stenograma}>
            {r.repliki.map((x) => (
              <li key={x.id}>
                <b>{x.ot === "ai" ? "Асистент:" : "Гост:"}</b> {x.tekst}
              </li>
            ))}
          </ol>
        ) : (
          <p className={st.kartaPrazno}>Разговорът свърши, преди някой да каже нещо.</p>
        )}
      </div>
      <p className={st.kartaBelezhka}>
        В истинската система тук идва и кратко резюме: име, дати, стая, брой гости, телефон. Във Viber или имейл, до 10 секунди.
      </p>
    </div>
  );
}

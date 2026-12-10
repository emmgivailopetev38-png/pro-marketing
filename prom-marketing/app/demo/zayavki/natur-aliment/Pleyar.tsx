"use client";

import { useEffect, useRef, type ChangeEvent, type CSSProperties } from "react";
import { mmss } from "./danni";
import { Balon, PLAY, ZelenaTochka } from "./obshti";
import { REPLIKI } from "./razgovor";
import type { Razgovor } from "./useRazgovor";
import st from "./zayavki.module.css";

/** Плейърът със записа на първото обаждане и балончетата, които вървят със звука (от v1). */
export function Pleyar({
  razgovor,
  namaleno,
}: {
  razgovor: Razgovor;
  namaleno: boolean;
}) {
  const { t, sviri, tih, greshka, pusnato, dalzhina } = razgovor;
  const chatRef = useRef<HTMLDivElement>(null);

  const vidimi = REPLIKI.filter((r) => r.t0 <= t).length;
  const aktivna = REPLIKI.findIndex((r) => r.t0 <= t && t < r.t1);
  const predi = vidimi === 0 && !sviri;
  const procent = dalzhina > 0 ? Math.min(100, (t / dalzhina) * 100) : 0;

  // Новото балонче: скролва само рамката на разговора, не цялата страница.
  useEffect(() => {
    const el = chatRef.current;
    if (!el) return;
    el.scrollTo({
      top: el.scrollHeight,
      behavior: namaleno ? "auto" : "smooth",
    });
  }, [vidimi, namaleno]);

  const lenta = (e: ChangeEvent<HTMLInputElement>) =>
    razgovor.prevarti(Number(e.target.value));

  return (
    <div className={st.pleyarObvivka}>
      <div className={st.tel2}>
        <div className={st.pleyar}>
          <div className={st.pleyarGore}>
            <span className={st.obazhdane}>
              <ZelenaTochka pulsira={sviri} />
              <span>Записът на разговора</span>
            </span>
            <span className={st.aiGlas}>🤖 AI глас</span>
          </div>
          <button
            type="button"
            className={st.pusniBtn}
            onClick={sviri ? razgovor.pauza : razgovor.pusni}
            data-sviri={sviri ? "1" : undefined}
          >
            <span className={st.pusniIkona} aria-hidden="true">
              {sviri ? (
                <svg viewBox="0 0 20 20" width="18" height="18">
                  <rect
                    x="4.5"
                    y="3.5"
                    width="4"
                    height="13"
                    rx="1.2"
                    fill="currentColor"
                  />
                  <rect
                    x="11.5"
                    y="3.5"
                    width="4"
                    height="13"
                    rx="1.2"
                    fill="currentColor"
                  />
                </svg>
              ) : (
                <svg viewBox="0 0 20 20" width="18" height="18">
                  <path
                    d="M6 3.8v12.4a.8.8 0 0 0 1.2.7l10-6.2a.8.8 0 0 0 0-1.4l-10-6.2a.8.8 0 0 0-1.2.7z"
                    fill="currentColor"
                  />
                </svg>
              )}
            </span>
            {sviri ? "Пауза" : "Чуй разговора"}
          </button>
          <div className={st.pleyarLenta}>
            <input
              type="range"
              className={st.lenta}
              min={0}
              max={dalzhina}
              step={0.1}
              value={Math.min(t, dalzhina)}
              onChange={lenta}
              aria-label="Превъртане на разговора"
              aria-valuetext={`${mmss(t)} от ${mmss(dalzhina)}`}
              style={{ "--p": `${procent}%` } as CSSProperties}
            />
            <span className={st.vreme} aria-hidden="true">
              {mmss(t)} / {mmss(dalzhina)}
            </span>
          </div>
          <div className={st.pleyarDolu}>
            <button
              type="button"
              className={st.pleyarBtn}
              aria-pressed={tih}
              disabled={greshka}
              onClick={razgovor.smeniTih}
            >
              Без звук
            </button>
            <button
              type="button"
              className={st.pleyarBtn}
              onClick={razgovor.otnachalo}
            >
              ↺ Отначало
            </button>
          </div>
          <p className={st.zvukNe} role="status">
            {greshka && pusnato
              ? "Звукът не тръгна, показваме разговора с текст."
              : ""}
          </p>
        </div>

        {/* tabIndex: рамката се скролва, затова трябва да може да се стигне и с клавиатурата. */}
        <div
          ref={chatRef}
          className={st.chat}
          role="log"
          aria-label="Разговорът"
          tabIndex={0}
        >
          {predi ? (
            <>
              <Balon
                koi={REPLIKI[0].koi}
                tekst={REPLIKI[0].tekst}
                priglusheno
              />
              <p className={st.chatPodskazka}>
                Натисни {PLAY}, за да чуеш разговора
              </p>
            </>
          ) : (
            REPLIKI.slice(0, vidimi).map((r, i) => (
              <Balon
                key={i}
                koi={r.koi}
                tekst={r.tekst}
                aktivna={i === aktivna && sviri}
              />
            ))
          )}
        </div>
      </div>
      <p className={st.aiRed}>
        🤖 Гласовете на агента и на клиента в записа са генерирани с AI.
        Клиентът е примерен.
      </p>
    </div>
  );
}

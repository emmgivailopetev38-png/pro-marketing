"use client";

import { useEffect, useState } from "react";
import { POST } from "./danni";
import { IlEzero, Otmetka } from "./obshti";
import st from "./svilen.module.css";

/* Постът от снимката: натискаш снимката → AI-ят пише поста → „Да“ го пуска, „Поправи“ го прави по гласовото ти. */

type Faza = "chaka" | "pishe" | "gotov" | "publikuvan";

export function PostSekcia({ namaleno }: { namaleno: boolean }) {
  const [faza, setFaza] = useState<Faza>("chaka");
  const [variant, setVariant] = useState(0);

  useEffect(() => {
    if (faza !== "pishe") return;
    const t = window.setTimeout(() => setFaza("gotov"), 1100);
    return () => window.clearTimeout(t);
  }, [faza]);

  const snimka = () => {
    if (faza !== "chaka") return;
    setFaza(namaleno ? "gotov" : "pishe");
  };

  const otnachalo = () => {
    setFaza("chaka");
    setVariant(0);
  };

  const imaPost = faza === "gotov" || faza === "publikuvan";

  return (
    <section id="postove" className={`${st.sekcia} ${st.sekciaBjala}`} aria-labelledby="postove-z">
      <div className={`${st.obvivka} ${st.dveKoloni}`}>
        <div className={st.tekstKolona}>
          <h2 id="postove-z" className={st.h2}>
            Постовете от снимките на обектите
          </h2>
          <p className={st.pod}>
            Пращаш снимка от готовия обект. AI-ят пише поста и го пуска във Facebook и Instagram, щом кажеш „да“.
          </p>
          <p className={st.podsetka}>Натисни снимката.</p>
        </div>

        <div className={st.postKolona}>
          <button
            type="button"
            className={st.snimkaBtn}
            onClick={snimka}
            disabled={faza !== "chaka"}
            aria-label="📷 Снимка от обекта: езеро с камъни и растения. Натисни, за да стане пост."
          >
            <IlEzero className={st.snimkaIl} />
            <span className={st.snimkaEtiket}>{faza === "chaka" ? "📷 Снимка от обекта · натисни" : "📷 Снимка от обекта"}</span>
          </button>

          <div aria-live="polite">
            {faza === "pishe" ? (
              <p className={st.pisheRed}>
                <span className={st.pishe} aria-hidden="true">
                  <span />
                  <span />
                  <span />
                </span>
                AI-ят пише поста…
              </p>
            ) : null}

            {imaPost ? (
              <article className={st.fbPost} aria-label="Готов пост за Facebook">
                <div className={st.fbGlava}>
                  <span className={st.fbAvatar} aria-hidden="true">
                    ЕГ
                  </span>
                  <div>
                    <b>Езера и градини – СЕД</b>
                    <span>{faza === "publikuvan" ? "Току-що · Facebook и Instagram" : "Чернова"}</span>
                  </div>
                </div>
                {variant === 1 ? <p className={st.popravka}>Поправено по гласовото ти: „{POST.popravka}“</p> : null}
                <p className={st.fbTekst} key={variant}>
                  {POST.varianti[variant]}
                </p>
                <IlEzero className={st.fbSnimka} />
              </article>
            ) : null}

            {faza === "gotov" ? (
              <div className={st.pitane}>
                <span className={st.aiEtiket}>🤖 AI асистент</span>
                <p>Пускам ли го?</p>
                <div className={st.pitaneButoni}>
                  <button type="button" className={`${st.btn} ${st.btnVoda}`} onClick={() => setFaza("publikuvan")}>
                    ✅ Да
                  </button>
                  <button type="button" className={`${st.btn} ${st.btnTih}`} onClick={() => setVariant(1)} disabled={variant === 1}>
                    ✏️ Поправи
                  </button>
                </div>
              </div>
            ) : null}

            {faza === "publikuvan" ? (
              <div className={st.publikuvano}>
                <p>
                  <Otmetka /> Публикувано във Facebook и Instagram
                </p>
                <button type="button" className={`${st.btn} ${st.btnTih} ${st.btnMalak}`} onClick={otnachalo}>
                  ⟲ Отначало
                </button>
              </div>
            ) : null}
          </div>

          <p className={st.belezhkaMalka}>Снимката е твоя, от обекта. Текстът е примерен, пише го AI-ят и минава през теб.</p>
        </div>
      </div>
    </section>
  );
}

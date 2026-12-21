"use client";

import { KLIPOVE, ZALA, klip } from "./danni";
import { KlipKadar } from "./obshti";
import type { Xs } from "./useXs";
import e from "./ekrani.module.css";

/* „Да Ви знаят в Русе“: Google профилът (часове, снимки от клиповете, отговор на отзив)
   и местната реклама, чиито съобщения отиват при асистента. */

export function EkranRuse({ d }: { d: Xs }) {
  return (
    <div className={e.dvaStalba}>
      <article className={e.google} aria-label="Google профилът на залата, пример">
        <p className={e.googleIzt}>Google · Карти и търсене</p>
        <h3 className={e.googleIme}>{ZALA.ime}</h3>
        <p className={e.dreben}>Фитнес зала · {ZALA.grad}</p>
        <ul className={e.googleInfo}>
          <li>📍 {ZALA.adres}, център</li>
          <li>
            🕒 <b className={e.otvoreno}>Отворено</b> · всеки ден 06:30–23:00
          </li>
          <li>💳 Приема MultiSport</li>
        </ul>
        <div className={e.snimki} aria-label="Снимки от клиповете Ви">
          {KLIPOVE.map((k) => (
            <KlipKadar key={k.id} k={k} mal gotovi={2} />
          ))}
        </div>
        <p className={e.dreben}>Снимките идват от клиповете, които пращате.</p>

        <div className={e.otziv}>
          <p className={e.otzivZ}>
            ★★★★★ <small>примерен отзив</small>
          </p>
          <p>„Чиста зала и нови уреди. Отворено до късно, което ми е много удобно.“</p>
          <div className={e.otgovorOtziv}>
            <p className={e.postGlava}>
              Отговор от {ZALA.ime} <span className={e.aiEt}>🤖 текст с AI</span>
            </p>
            <p>Благодарим Ви! Радваме се, че Ви е удобно. До скоро в залата!</p>
            {d.otzivOdobren ? (
              <span className={`${e.st} ${e.st_odobren}`}>Публикуван ✓</span>
            ) : (
              <button type="button" className={`${e.btnMal} ${e.svetva}`} onClick={d.odobriOtziv}>
                ✓ Одобрете отговора
              </button>
            )}
          </div>
        </div>
      </article>

      <article className={e.reklama} aria-label="Местната реклама, пример">
        <p className={e.reklamaIzt}>
          <b>{ZALA.ime}</b> · Спонсорирано
        </p>
        <p className={e.reklamaZ}>Нов фитнес на Николаевска 12</p>
        <KlipKadar k={klip("ured")} gotovi={2} />
        <p>Отворено всеки ден от 06:30 до 23:00. Работим с MultiSport. Елате на пробна тренировка.</p>
        {d.reklamaPitane ? (
          <div className={e.reklamaChat} aria-live="polite">
            <p className={e.bKlient}>Здравейте, искам пробна тренировка.</p>
            <div className={e.bAi}>
              <span className={e.bAiZ}>🤖 AI асистентът на XS GYM</span>
              <p>Здравейте! Аз съм AI асистентът на XS GYM. С удоволствие. Кога Ви е удобно: днес в 18:00 или утре в 07:00?</p>
            </div>
            <span className={`${e.st} ${e.st_odobren}`}>✓ Съобщенията от рекламата отиват при асистента</span>
          </div>
        ) : (
          <button type="button" className={`${e.btnGlavenMal} ${e.svetva}`} onClick={d.pitaiOtReklamata}>
            💬 Изпратете съобщение
          </button>
        )}
        <p className={e.dreben}>Рекламата се показва на хората, които живеят и работят около центъра на Русе. Текстът и клипът са примерни.</p>
      </article>
    </div>
  );
}

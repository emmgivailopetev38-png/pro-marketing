"use client";

import { POSTOVE, usluga } from "./danni";
import type { Den } from "./useDen";
import e from "./ekrani.module.css";

/* Facebook страницата: януари с 8 поста (2 на седмица). Всеки пост води към записването,
   а Вие само одобрявате. Визията е с CSS, без AI картинки и без снимки на хора. */

export function EkranFacebook({ d }: { d: Den }) {
  const odobreni = POSTOVE.filter((p) => d.fb[p.id] === "ok").length;
  return (
    <div className={e.fb}>
      <p className={e.fbGlava}>
        <b>Януари · 8 поста</b>, вторник и четвъртък · одобрени: {odobreni} от {POSTOVE.length}
      </p>
      <p className={e.aiRed}>🤖 Текстовете са подготвени с AI. Публикува се само одобреното от Вас.</p>
      <div className={e.postove}>
        {POSTOVE.map((p) => {
          const st = d.fb[p.id];
          return (
            <article key={p.id} className={e.post}>
              <header className={e.postGlava}>
                <span className={e.postAvatar} aria-hidden="true">
                  Н
                </span>
                <span>
                  <b>Център за детско здраве „Ниш“</b>
                  <small>{p.data} · 10:00 · 🌍</small>
                </span>
              </header>
              <p className={e.postTekst}>{p.tekst}</p>
              <div className={e.postKarta} style={{ background: p.fon }} aria-hidden="true">
                <span className={e.postIkona}>{p.ikona}</span>
                <span className={e.postZ}>{p.zaglavie}</span>
              </div>
              <button type="button" className={e.postBtn} onClick={() => d.zapishiOtPost(p.usluga)}>
                📅 Запишете час <small>· {usluga(p.usluga).kratko}</small>
              </button>
              <div className={e.postDeistvia}>
                <button type="button" className={`${e.btnMal} ${st === "ok" ? e.btnOk : ""}`} aria-pressed={st === "ok"} onClick={() => d.smeniFb(p.id, "ok")}>
                  {st === "ok" ? "✓ Одобрен" : "✓ Одобрявам"}
                </button>
                <button type="button" className={`${e.btnMal} ${st === "popravka" ? e.btnPopr : ""}`} aria-pressed={st === "popravka"} onClick={() => d.smeniFb(p.id, "popravka")}>
                  {st === "popravka" ? "✎ Пратено за поправка" : "✎ Поправете"}
                </button>
              </div>
              <p className={e.postSt}>{st === "ok" ? "Ще излезе на " + p.data + " в 10:00." : st === "popravka" ? "Новият вариант идва тук, за одобрение." : "Чака Вашето „да“."}</p>
            </article>
          );
        })}
      </div>
    </div>
  );
}

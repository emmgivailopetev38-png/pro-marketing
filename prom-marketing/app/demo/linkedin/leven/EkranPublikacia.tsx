"use client";

import { useEffect, useRef } from "react";
import { POSOKI, PUBLIKACII, tekstNaPost, type Publikacia } from "./danni";
import type { Mashina } from "./useMashina";
import st from "./ekrani.module.css";

/* Уау-то: бележката от 2 изречения става публикация за LinkedIn пред очите му. */

const CHASTI: { k: keyof Publikacia; ime: string }[] = [
  { k: "kuka", ime: "Първият ред" },
  { k: "tyalo", ime: "Детайлът" },
  { k: "savet", ime: "Съветът" },
  { k: "vapros", ime: "Въпрос към хората" },
];

export function EkranPublikacia({ m }: { m: Mashina }) {
  const postRef = useRef<HTMLDivElement>(null);
  const spisak = PUBLIKACII.filter((p) => p.posoka === m.posoka);
  const svoi = m.moiRed.trim().length >= 8;

  useEffect(() => {
    if (m.pubNomer > 0 && postRef.current && window.innerWidth < 900) {
      postRef.current.scrollIntoView({ behavior: m.malkoDvizhenie ? "auto" : "smooth", block: "start" });
    }
  }, [m.pubNomer, m.malkoDvizhenie]);

  return (
    <div className={st.pubMrezha}>
      <div className={st.belezhka}>
        <p className={st.ekranUvod}>Какво направи днес? Избери бележка или напиши свой ред.</p>
        <div className={st.prevkl} role="group" aria-label="Тема">
          {POSOKI.map((p) => (
            <button
              key={p.id}
              type="button"
              className={`${st.prevklBtn} ${m.posoka === p.id ? st.prevklAkt : ""}`}
              aria-pressed={m.posoka === p.id}
              onClick={() => m.smeniPosoka(p.id)}
            >
              {p.ime}
            </button>
          ))}
        </div>
        <ul className={st.belezhki}>
          {spisak.map((p) => {
            const akt = !svoi && m.izbranaId === p.id;
            return (
              <li key={p.id}>
                <button
                  type="button"
                  className={`${st.belezhkaBtn} ${akt ? st.belezhkaAkt : ""}`}
                  aria-pressed={akt}
                  onClick={() => m.izberi(p.id)}
                >
                  <span className={st.belezhkaIme}>🎙 {p.kratko}</span>
                  <span className={st.belezhkaTekst}>„{p.belezhka}“</span>
                </button>
              </li>
            );
          })}
        </ul>
        <label className={st.svoiRedEtiket} htmlFor="moi-red">
          Или напиши свой ред (от поне няколко думи)
        </label>
        <input
          id="moi-red"
          className={st.svoiRed}
          value={m.moiRed}
          maxLength={160}
          placeholder="Напр. Днес измихме витрините на целия етаж"
          onChange={(e) => m.setMoiRed(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !m.pishe) m.napishi();
          }}
        />
        <button type="button" className={st.btnGlaven} onClick={m.napishi} disabled={m.pishe}>
          ✍ Напиши публикацията
        </button>
      </div>

      <div ref={postRef} className={st.postKolona} aria-live="polite">
        {m.post ? (
          <Post m={m} post={m.post} />
        ) : (
          <div className={st.postPrazen}>
            <p>Тук излиза публикацията.</p>
            <p className={st.dreben}>Избери бележка и натисни „Напиши публикацията“.</p>
          </div>
        )}
      </div>
    </div>
  );
}

function Post({ m, post }: { m: Mashina; post: Publikacia }) {
  const tekst = tekstNaPost(post);
  const gotovo = !m.pishe;
  return (
    <>
      <p className={st.sistemaRed}>
        <span className={st.ai}>🤖 AI текст от бележката ти</span>
        <span>{m.odobrena ? "одобрена ✓" : gotovo ? "чака твоето одобрение" : "пише…"}</span>
      </p>
      <article className={st.li} aria-label="Публикация за LinkedIn (примерна)">
        <header className={st.liGlava}>
          <span className={st.liAvatar} aria-hidden="true">Л</span>
          <span>
            <b>Левен Димитров</b>
            <small>Почистване и подредба на офиси и кухни · 🌐</small>
          </span>
        </header>
        {m.mislene ? (
          <p className={st.liMisli}>
            <span className={st.tochki} aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            Чете бележката ти…
          </p>
        ) : gotovo ? (
          <div className={st.liTekst}>
            {CHASTI.map((c) => (
              <div key={c.k} className={st.liChast}>
                <span className={st.liChastIme}>{c.ime}</span>
                {String(post[c.k])
                  .split("\n\n")
                  .map((abz, i) => (
                    <p key={i}>{abz}</p>
                  ))}
              </div>
            ))}
            <p className={st.liTagove}>{post.tagove}</p>
          </div>
        ) : (
          <div className={st.liTekst}>
            <p className={st.liPishe}>{tekst.slice(0, m.pokazani)}</p>
          </div>
        )}
        <footer className={st.liDolu}>
          <span>👍 Харесва ми</span>
          <span>💬 Коментар</span>
          <span>↗ Сподели</span>
        </footer>
      </article>
      {m.pishe && !m.mislene ? (
        <button type="button" className={st.btnTih} onClick={m.pokajiVednaga}>
          Покажи цялата публикация
        </button>
      ) : null}
      {gotovo && !m.odobrena ? (
        <div className={st.redBtn}>
          <button type="button" className={st.btnGlaven} onClick={m.odobri}>
            ✓ Одобри
          </button>
          <span className={st.dreben}>Нищо не излиза без това натискане.</span>
        </div>
      ) : null}
      {m.odobrena ? (
        <div className={st.izvestie} role="status">
          <b>Одобрена ✓</b> Излиза в сряда, 16.12, в 08:30, в профила ти в LinkedIn.
          <button type="button" className={st.btnVtori} onClick={() => m.otvori("sedmica")}>
            Виж седмицата
          </button>
        </div>
      ) : null}
    </>
  );
}

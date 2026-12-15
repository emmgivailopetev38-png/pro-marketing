"use client";

import { POMNI, imeNa, type Post } from "./danni";
import { Kadar } from "./Snimki";
import type { Mashina, Politika, Pravilo } from "./useMashina";
import st from "./ekrani.module.css";

/* Двата панела над седмицата: „Кажи му с едно изречение“ и
   „Какво минава само / какво чака теб“ с картата „Помни“. */

export function KajiPanel({ m }: { m: Mashina }) {
  const p = m.nov;
  const dalzhina = p ? p.kuka.length + p.tekst.length : 0;
  const pishe = m.mislene || (p !== null && m.pokazani < dalzhina);
  const kuka = p ? p.kuka.slice(0, m.pokazani) : "";
  const tekst = p ? p.tekst.slice(0, Math.max(0, m.pokazani - p.kuka.length)) : "";
  const odobren = p ? m.odobreni.includes(p.id) : false;
  const kratak = p ? m.kratki.includes(p.id) : false;

  return (
    <div className={st.kaji}>
      <div>
        <label className={st.etiketPole} htmlFor="kaji-pole">
          Кажи му с едно изречение ({imeNa(m.biznes).toLowerCase()})
        </label>
        <input
          id="kaji-pole"
          className={st.pole}
          value={m.izrechenie}
          maxLength={120}
          onChange={(ev) => m.setIzrechenie(ev.target.value)}
          onKeyDown={(ev) => {
            if (ev.key === "Enter") m.napishi();
          }}
        />
        <div className={st.redBtn}>
          <button type="button" className={st.btnGlaven} onClick={m.napishi}>
            ✍ Напиши поста
          </button>
          <span className={st.dreben}>Смени изречението и пробвай пак.</span>
        </div>
      </div>

      {p ? (
        <article className={st.fb} aria-live="polite">
          <header className={st.fbGlava}>
            <span className={st.fbAvatar} aria-hidden="true">
              {m.biznes === "remonti" ? "Р" : "А"}
            </span>
            <span>
              <b>Страницата на {m.biznes === "remonti" ? "ремонтите" : "агенцията"}</b>
              <small>{odobren ? `Насрочен: ${p.den}, ${p.chas}` : "Чернова · 🤖 AI текст"}</small>
            </span>
          </header>
          {m.mislene ? (
            <p className={st.misli}>
              <span className={st.tochki} aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
              Избира снимка и пише…
            </p>
          ) : (
            <>
              <p className={st.fbKuka}>{kratak ? p.kuka : kuka}</p>
              <p className={`${st.fbTekst} ${pishe ? st.kursor : ""}`}>{kratak ? p.kratko : tekst}</p>
              <div className={st.fbKadar}>
                <Kadar scena={p.scena} biznes={p.biznes} nadpis={p.nadpis} etiket="примерна" />
              </div>
              <p className={st.dreben}>
                {m.biznes === "remonti" ? "Примерна снимка от обекта, в твоя дизайн." : "Примерна снимка от студиото. Асистентът не рисува, взима готовата."}
              </p>
              {p.usluga ? <p className={st.usluga}>Води към: {p.usluga}</p> : null}
            </>
          )}
          {!pishe ? (
            odobren ? (
              <p className={st.izvestie}>
                <b>Добавен в седмицата ✓</b> Излиза {p.den}, {p.chas}. Виж го най-долу.
              </p>
            ) : m.popravyane === p.id ? (
              <div className={st.redBtn}>
                <button type="button" className={st.btnMalak} onClick={() => m.napraviKratko(p.id, p.biznes)}>
                  По-кратко
                </button>
                <button type="button" className={st.btnTihMalak} onClick={() => m.setPopravyane(null)}>
                  Остави го така
                </button>
              </div>
            ) : (
              <div className={st.redBtn}>
                <button type="button" className={st.btnMalak} onClick={m.odobriNov}>
                  Одобри
                </button>
                <button type="button" className={st.btnTihMalak} onClick={() => m.setPopravyane(p.id)}>
                  Поправи
                </button>
              </div>
            )
          ) : null}
        </article>
      ) : (
        <div className={st.prazno}>
          <b>Тук излиза постът.</b>
          <span>Натисни „Напиши поста“.</span>
        </div>
      )}
    </div>
  );
}

const REDOVE: { k: keyof Politika; ime: string }[] = [
  { k: "storie", ime: "Сторита" },
  { k: "post", ime: "Постове" },
  { k: "otgovor", ime: "Отговори на съобщения" },
];

const DUMI: Record<Pravilo, string> = { samo: "Минават сами", chaka: "Чакат теб" };

export function PravilaPanel({ m, sloti }: { m: Mashina; sloti: Post[] }) {
  const chakat = sloti.filter((p) => m.chakaTeb(p.tip) && !m.odobreni.includes(p.id)).length;
  const sami = sloti.filter((p) => !m.chakaTeb(p.tip)).length;
  const odobreniBroi = sloti.filter((p) => m.chakaTeb(p.tip) && m.odobreni.includes(p.id)).length;
  const pomni = [...POMNI[m.biznes]];
  return (
    <div className={st.pravila}>
      <div>
        <ul className={st.praviloSpisak}>
          {REDOVE.map((r) => (
            <li key={r.k} className={st.praviloRed}>
              <span id={`pr-${r.k}`}>{r.ime}</span>
              <div className={st.prevkl} role="group" aria-labelledby={`pr-${r.k}`}>
                {(["samo", "chaka"] as Pravilo[]).map((v) => (
                  <button
                    key={v}
                    type="button"
                    className={`${st.prevklBtn} ${m.politika[r.k] === v ? st.prevklAkt : ""}`}
                    aria-pressed={m.politika[r.k] === v}
                    onClick={() => m.smeniPravilo(r.k, v)}
                  >
                    {DUMI[v]}
                  </button>
                ))}
              </div>
            </li>
          ))}
          <li className={st.praviloRed}>
            <span>Реклами</span>
            <span className={st.zakluchen}>🔒 Винаги чакат теб</span>
          </li>
        </ul>
        <p className={st.efekt} role="status">
          В седмицата: <b>{sami} минават сами</b>
          {odobreniBroi > 0 ? (
            <>
              {" "}
              · <b>одобрени от теб: {odobreniBroi}</b>
            </>
          ) : null}{" "}
          · <b>{chakat} чакат теб</b>
        </p>
      </div>

      <aside className={st.pomni} aria-label="Какво помни асистентът">
        <p className={st.pomniZ}>🧠 Помни</p>
        <p className={st.dreben}>Казваш го веднъж. Ако нещо се смени, казваш му го и той го запомня.</p>
        <ul>
          {pomni.map((r) => (
            <li key={r}>{r}</li>
          ))}
          {m.pomniNovo.map((r) => (
            <li key={r} className={st.pomniNov}>
              {r} <small>ново, от твоята поправка</small>
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
}

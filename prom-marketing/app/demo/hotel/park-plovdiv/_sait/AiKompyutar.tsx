"use client";

import { useEffect, useRef, useState } from "react";
import pk from "../park.module.css";
import { maloDvizhenie } from "../obshti";
import st from "./ai.module.css";
import { OBUCHENIE, ZADACHI, type ZadachaId } from "./ai-zadachi";
import { AiRezultat } from "./AiRezultati";

/* „Какво ще върши AI при Вас“: карти със задачи по роли → прозорец „AI асистент (Claude)“:
   служителят пише задачата, AI показва стъпките, после готовият резултат като истински екран.
   „Покажи готовото“ и ⏸ от първата секунда; prefers-reduced-motion → веднага готово. */

type Hod = { znaci: number; stapki: number; gotovo: boolean };

const NULA: Hod = { znaci: 0, stapki: 0, gotovo: false };

export function AiKompyutar() {
  const [id, setId] = useState<ZadachaId>("sait");
  const [hod, setHod] = useState<Hod>(NULA);
  const [tece, setTece] = useState(false);
  const [pauza, setPauza] = useState(false);
  const prozorec = useRef<HTMLDivElement>(null);
  const sekcia = useRef<HTMLElement>(null);
  const z = ZADACHI.find((x) => x.id === id) ?? ZADACHI[0];

  function gotovoVednaga(): Hod {
    return { znaci: z.zayavka.length, stapki: z.stapki.length, gotovo: true };
  }

  // Първата задача тръгва сама веднъж, когато секцията се покаже.
  useEffect(() => {
    const el = sekcia.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const nabl = new IntersectionObserver(
      (x) => {
        if (!x.some((y) => y.isIntersecting)) return;
        nabl.disconnect();
        if (maloDvizhenie()) setHod({ znaci: ZADACHI[0].zayavka.length, stapki: ZADACHI[0].stapki.length, gotovo: true });
        else setTece(true);
      },
      { threshold: 0.25 },
    );
    nabl.observe(el);
    return () => nabl.disconnect();
  }, []);

  useEffect(() => {
    if (!tece || pauza || hod.gotovo) return;
    const t = setTimeout(
      () => {
        setHod((h) => {
          if (h.znaci < z.zayavka.length) return { ...h, znaci: Math.min(z.zayavka.length, h.znaci + 2) };
          if (h.stapki < z.stapki.length) return { ...h, stapki: h.stapki + 1 };
          return { ...h, gotovo: true };
        });
      },
      hod.znaci < z.zayavka.length ? 28 : hod.znaci === z.zayavka.length && hod.stapki === 0 ? 500 : 750,
    );
    return () => clearTimeout(t);
  }, [tece, pauza, hod, z]);

  function izberi(novo: ZadachaId) {
    setId(novo);
    setPauza(false);
    if (maloDvizhenie()) {
      const nz = ZADACHI.find((x) => x.id === novo) ?? ZADACHI[0];
      setHod({ znaci: nz.zayavka.length, stapki: nz.stapki.length, gotovo: true });
    } else {
      setHod(NULA);
      setTece(true);
    }
    if (window.matchMedia("(max-width: 899px)").matches) {
      requestAnimationFrame(() => prozorec.current?.scrollIntoView({ block: "start", behavior: maloDvizhenie() ? "auto" : "smooth" }));
    }
  }

  const piseSe = !hod.gotovo && hod.znaci < z.zayavka.length;

  return (
    <section id="ai" ref={sekcia} className={st.ai} aria-labelledby="ai-z">
      <div className={st.obvivka}>
        <h2 id="ai-z" className={st.zagl}>
          Какво ще върши AI на компютрите на екипа
        </h2>
        <p className={st.uvod}>
          Claude, свързан с имейла, календара, документите и сайта на хотела. Служителят пише задачата с думи, AI я свършва, а
          човек проверява готовото. Изберете задача.
        </p>

        <div className={st.mrezha}>
          <ul className={st.karti} aria-label="Задачи">
            {ZADACHI.map((x) => (
              <li key={x.id}>
                <button type="button" aria-pressed={id === x.id} className={id === x.id ? st.kartaIzbrana : st.karta} onClick={() => izberi(x.id)}>
                  <span className={st.kartaIkona} aria-hidden="true">
                    {x.ikona}
                  </span>
                  <span className={st.kartaRolya}>{x.rolya}</span>
                  <span className={st.kartaIme}>{x.kratko}</span>
                </button>
              </li>
            ))}
          </ul>

          <div className={st.prozorec} ref={prozorec}>
            <div className={st.prozorecLenta}>
              <span className={st.tochki} aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
              <span className={st.prozorecIme}>AI асистент (Claude)</span>
              <span className={st.simulacia}>▶ Симулация</span>
            </div>
            <div className={st.chat}>
              <div className={st.zayavka}>
                <span className={st.koi}>{z.rolya}</span>
                <p>
                  {z.zayavka.slice(0, hod.gotovo ? z.zayavka.length : hod.znaci)}
                  {piseSe && <span className={st.kursor} aria-hidden="true" />}
                </p>
              </div>
              {(hod.stapki > 0 || hod.gotovo) && (
                <ol className={st.stapki} aria-live="polite">
                  {z.stapki.slice(0, hod.gotovo ? z.stapki.length : hod.stapki).map((s) => (
                    <li key={s}>✓ {s}</li>
                  ))}
                </ol>
              )}
              {!hod.gotovo && (
                <div className={st.kontroli}>
                  <button type="button" className={`${pk.btn} ${pk.btnMalak}`} onClick={() => setPauza((p) => !p)} disabled={!tece}>
                    {pauza ? "▶ Продължи" : "⏸ Пауза"}
                  </button>
                  <button type="button" className={`${pk.btn} ${pk.btnMalak}`} onClick={() => setHod(gotovoVednaga())}>
                    Покажи готовото
                  </button>
                </div>
              )}
              {hod.gotovo && (
                <div className={st.rezultat}>
                  <AiRezultat id={z.id} />
                  <p className={st.vreme}>
                    Ръчно: ~{z.rachno} мин · С AI: ~{z.sAi} мин + Вашата проверка <span className={pk.primerno}>примерно</span>
                  </p>
                  <button type="button" className={`${pk.btn} ${pk.btnMalak}`} onClick={() => izberi(z.id)}>
                    ⟲ Пусни отначало
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className={st.obuchenie}>
          <h3 className={st.obZagl}>Какво научава екипът за 2 месеца (16 срещи с Ивайло и IT екипа)</h3>
          <dl className={st.obSpisak}>
            {OBUCHENIE.map((o) => (
              <div key={o.rolya}>
                <dt>{o.rolya}</dt>
                <dd>{o.uchi}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}

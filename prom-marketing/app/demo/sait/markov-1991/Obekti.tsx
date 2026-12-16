"use client";

import dynamic from "next/dynamic";
import { useSyncExternalStore } from "react";
import o from "./osnova.module.css";
import st from "./sekcii.module.css";
import { GOOGLE, OBEKTI, type Obekt } from "./danni";
import { Lenivo3D } from "./Lenivo3D";
import { KartaSvg } from "./Karta";

const Karta3D = dynamic(() => import("./Karta3D"), { ssr: false, loading: () => <KartaSvg /> });

/** Часът в София (часове и минути като дробно число), обновява се всяка минута. */
function useChasSofia() {
  return useSyncExternalStore(
    (f) => {
      const t = setInterval(f, 60_000);
      return () => clearInterval(t);
    },
    () => {
      const ch = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Sofia", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date());
      const [h, m] = ch.split(":").map(Number);
      return h + m / 60;
    },
    () => null,
  );
}

export function sastoyanie(o: Obekt, ch: number | null) {
  if (!o.chasove || ch === null) return null;
  const [ot, do_] = o.chasove;
  if (ch >= ot && ch < do_) return { otvoreno: true, tekst: `Отворено сега · до ${do_}:00` };
  return { otvoreno: false, tekst: `Затворено · отваря в ${ot}:00` };
}

/** Къде да ни намериш: карта (3D или SVG) и четирите обекта с живо „Отворено сега“ по часа в София. */
export function Obekti() {
  const ch = useChasSofia();
  return (
    <section id="obekti" className={o.sekciya} aria-labelledby="obekti-h">
      <div className={o.vatreshno}>
        <h2 id="obekti-h" className={o.h2}>Къде да ни намериш</h2>
        <p className={o.vavod}>На пътя Видин – София. Магазинът и скарата са в Студено буче, а караваните чакат в Благово и в София.</p>
        <div className={st.obektiRazp}>
          <Lenivo3D className={st.kartaMyasto} rezerva={<KartaSvg />}>
            <Karta3D />
          </Lenivo3D>
          <ul className={st.obektiSpisak}>
            {OBEKTI.map((x) => {
              const s = sastoyanie(x, ch);
              return (
                <li key={x.id} className={st.obekt}>
                  <p className={st.obektKade}>{x.kade}</p>
                  <h3>{x.ime}</h3>
                  <p className={st.tih}>{x.opis}</p>
                  {x.chasove ? (
                    <p className={st.chasove}>
                      Всеки ден {x.chasove[0]}:00–{x.chasove[1]}:00
                      {s && <span className={s.otvoreno ? st.otvoreno : st.zatvoreno}>{s.tekst}</span>}
                    </p>
                  ) : (
                    <p className={st.chasove}>
                      Работното време е в{" "}
                      <a href={GOOGLE.skara} target="_blank" rel="noopener noreferrer">Google</a>
                    </p>
                  )}
                  <div className={st.btnRed}>
                    <a className={o.btn} href={x.uput} target="_blank" rel="noopener noreferrer">Упътване</a>
                    <a className={`${o.btn} ${o.btnPrazen}`} href={x.tel.href}>{x.tel.tekst}</a>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
        <p className={st.belezhkaMalka}>По празници работното време може да се промени. Обади се, преди да тръгнеш.</p>
      </div>
    </section>
  );
}

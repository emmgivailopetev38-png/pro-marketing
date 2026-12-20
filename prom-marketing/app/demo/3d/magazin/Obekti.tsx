"use client";

import dynamic from "next/dynamic";
import { useSyncExternalStore } from "react";
import { OBEKTI, type Obekt } from "./danni";
import { Lenivo3D } from "./Lenivo3D";
import st from "./stil.module.css";

/** Резервата без WebGL: плоска SVG карта със същите три точки. */
function KartaSvg() {
  return (
    <svg className={st.kartaSvg} viewBox="-6 -6 12 12" role="img" aria-label="Примерна карта с трите обекта">
      <circle r="5.6" fill="#1d121e" />
      <path d="M-5.2 0.4 C -2 -0.1, 1 -0.3, 5.2 1.2" stroke="#1f4d6b" strokeWidth="0.4" fill="none" />
      {OBEKTI.map((o) => (
        <g key={o.id}>
          <circle cx={o.x} cy={o.z} r="0.25" fill="#ff4d4f" />
          <text x={o.x + 0.35} y={o.z + 0.15} fontSize="0.5" fill="#fff3dc">
            {o.ime}
          </text>
        </g>
      ))}
    </svg>
  );
}

const Karta3D = dynamic(() => import("./Karta3D"), { ssr: false, loading: () => <KartaSvg /> });

function useChas() {
  return useSyncExternalStore(
    (f) => {
      const t = setInterval(f, 60_000);
      return () => clearInterval(t);
    },
    () => {
      const d = new Date();
      return d.getHours() + d.getMinutes() / 60;
    },
    () => null,
  );
}

function sastoyanie(o: Obekt, ch: number | null) {
  if (ch === null) return null;
  const [ot, do_] = o.chasove;
  if (ch >= ot && ch < do_) return { otvoreno: true, tekst: `Отворено сега · до ${do_}:00` };
  return { otvoreno: false, tekst: `Затворено · отваря в ${ot}:00` };
}

/** Къде сме: 3D карта на примерен град и трите обекта с „Отворено сега“ по часа на устройството. */
export function Obekti() {
  const ch = useChas();
  return (
    <section id="obekti" className={st.sekciya} aria-labelledby="obekti-h">
      <div className={st.vatreshno}>
        <p className={st.znak}>Картата в 3D</p>
        <h2 id="obekti-h" className={st.h2}>Къде да ни намериш</h2>
        <p className={st.vavod}>Магазинът, щандът и цехът на една карта. Жълтата линия е маршрутът на доставката. Градът и обектите са примерни.</p>
        <div className={st.dveKoloni}>
          <Lenivo3D className={st.kartaMyasto} rezerva={<KartaSvg />}>
            <Karta3D />
          </Lenivo3D>
          <ul className={st.obektiSpisak}>
            {OBEKTI.map((o) => {
              const s = sastoyanie(o, ch);
              return (
                <li key={o.id} className={st.karta}>
                  <p className={st.znak}>{o.ime}</p>
                  <h3>{o.kakvo}</h3>
                  <p className={st.tih}>{o.opis}</p>
                  <p className={st.chasove}>
                    Всеки ден {o.chasove[0]}:00–{o.chasove[1]}:00 (примерно)
                    {s && <span className={s.otvoreno ? st.otvoreno : st.zatvoreno}>{s.tekst}</span>}
                  </p>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}

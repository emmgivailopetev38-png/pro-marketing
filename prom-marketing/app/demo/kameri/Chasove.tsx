import { CHASOVE, type Obekt } from "./danni";
import { broi } from "./smetki";
import st from "./ekrani.module.css";

/** Хората по часове. Стълбчето е и бутон: камерата отива в този час. */
export function Chasove({ obekt, vreme, kraj, izberi }: { obekt: Obekt; vreme: number; kraj: boolean; izberi: (h: number) => void }) {
  const max = Math.max(...obekt.chasove.map((c) => c.minali));
  return (
    <figure className={st.chasove}>
      <figcaption>Минали по часове. Натисни час и камерата отива там.</figcaption>
      <div className={st.stalbove}>
        {CHASOVE.map((h, i) => {
          const n = obekt.chasove[i].minali;
          const sega = !kraj && Math.floor(vreme) === h;
          return (
            <button
              key={h}
              type="button"
              className={`${st.stalb} ${sega ? st.stalbSega : ""} ${kraj || h < vreme ? st.stalbMinal : ""}`}
              aria-label={`${h}:00, ${broi(n)} минали`}
              aria-pressed={sega}
              onClick={() => izberi(h)}
            >
              <span className={st.stalbChislo}>{n}</span>
              <span className={st.stalbche} style={{ height: `${Math.max(4, Math.round((n / max) * 46))}px` }} />
              <span className={st.stalbChas}>{h}</span>
            </button>
          );
        })}
      </div>
    </figure>
  );
}

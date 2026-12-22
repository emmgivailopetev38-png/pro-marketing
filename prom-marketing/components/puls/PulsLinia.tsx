import type { PulsSabitie } from "@/lib/puls/types";
import { LINIA_CHASA, pulsLinia } from "./spisak";
import { broiSabitia, chasOt } from "./vreme";

const W = 480;
const H = 100;

/** Подписът на приложението: кардиограма, в която всеки удар е нещо случило се. */
export function PulsLinia({ sabitia, sega }: { sabitia: PulsSabitie[]; sega: string }) {
  const { pat, udari, broi } = pulsLinia(sabitia, sega, W, H);
  return (
    <figure className="puls-linia">
      <div className="puls-linia-ekran" aria-hidden="true">
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none">
          <defs>
            <linearGradient id="puls-prelivane" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={W} y2="0">
              <stop offset="0" stopColor="#22d3ee" stopOpacity="0.35" /><stop offset="0.7" stopColor="#22d3ee" />
            </linearGradient>
          </defs>
          <path d={pat} fill="none" stroke="url(#puls-prelivane)" strokeWidth="2.25" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        </svg>
        {udari.filter((u) => u.vazhno).map((u) => <i key={u.x} className="puls-linia-vazhno" style={{ left: `${(u.x / W) * 100}%` }} />)}
        <i className="puls-linia-sega" />
      </div>
      <figcaption><span>{broi === 0 ? "Нищо ново" : broiSabitia(broi)} за {LINIA_CHASA} часа</span><span>обновено {chasOt(sega)}</span></figcaption>
    </figure>
  );
}

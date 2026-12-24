import "./reka.css";

import { useId, type JSX } from "react";

import { chislo, evro } from "@/lib/viz/format";
import { lachi, smetkaCel } from "@/lib/viz/reka";

const R = 98, ORBITA = 136, POLE = 172;
/** Дъгата тръгва отляво и се качва нагоре, като изгрев. */
const NACHALO = Math.PI;

const naKrag = (r: number, a: number): string => `${(r * Math.cos(a)).toFixed(1)} ${(r * Math.sin(a)).toFixed(1)}`;

/**
 * Целта като слънчево затъмнение: тъмен диск, който свети само по извървяната част,
 * и места по орбитата за клиентите. Чист SVG, без състояние.
 */
export function Zatamnenie(props: {
  stoinost: number;
  cel: number;
  /** след целта: „на месец“ */
  period?: string;
  /** колко места има по орбитата; 0 ги маха */
  mesta?: number;
  /** колко от тях са заети */
  zaeti?: number;
  /** „клиента на месечна такса“ */
  mestaIme?: string;
  /** най-голяма ширина в px; под нея следва контейнера */
  razmer?: number;
  /** как се пишат стойностите; без него са в евро */
  format?: (n: number) => string;
  className?: string;
}): JSX.Element {
  const { stoinost, cel, period = "на месец", mesta = 10, zaeti = 0, mestaIme = "клиента", razmer = 320, format = evro, className } = props;
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const s = smetkaCel(stoinost, cel);
  const dalga = s.izvarvyano * Math.PI * 2;
  const n = Math.max(0, Math.min(40, Math.round(mesta) || 0)), k = Math.max(0, Math.round(zaeti) || 0);
  const golyamo = format(Number.isFinite(stoinost) ? stoinost : 0);
  const kegel = Math.min(58, 400 / Math.max(golyamo.length, 1));
  const ostatak = !s.imaCel ? null : s.minata ? (s.razlika > 0 ? `с ${format(s.razlika)} над нея` : "точно до евро") : `остават ${format(s.razlika)}`;
  const hora = n === 0 ? null : k > n ? { b: chislo(k), t: `${mestaIme}, целта е ${n}` } : { b: `${k} от ${n}`, t: mestaIme };
  const etiket = [
    s.imaCel ? `${golyamo} от ${format(cel)} ${period}` : `${golyamo} ${period}`,
    s.minata ? "целта е мината" : null,
    ostatak,
    hora ? `${hora.b} ${hora.t}` : null,
  ].filter(Boolean).join(", ");

  return (
    <div className={`zatam ${className ?? ""}`} style={{ maxWidth: razmer }} role="img" aria-label={etiket}>
      <svg viewBox={`${-POLE} ${-POLE} ${POLE * 2} ${POLE * 2}`} aria-hidden="true">
        <defs>
          <radialGradient id={`${id}l`} gradientUnits="userSpaceOnUse" cx="0" cy="0" r={R + 74}>
            <stop offset={R / (R + 74)} className="zatam-s1" />
            <stop offset={(R + 22) / (R + 74)} className="zatam-s2" />
            <stop offset="1" className="zatam-s3" />
          </radialGradient>
          <radialGradient id={`${id}d`}>
            <stop offset="0" stopColor="#041319" />
            <stop offset=".8" stopColor="#061a21" />
            <stop offset="1" stopColor="#0d2f3a" />
          </radialGradient>
          <filter id={`${id}b`} x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="11" />
          </filter>
        </defs>
        {n > 0 ? <circle r={ORBITA} className="zatam-orbita" /> : null}
        {dalga > 0 ? (
          <g>
            <path
              className="zatam-oreol"
              filter={`url(#${id}b)`}
              d={s.izvarvyano >= 1 ? `M${-R} 0a${R} ${R} 0 1 1 ${R * 2} 0a${R} ${R} 0 1 1 ${-R * 2} 0Z` : `M${naKrag(R, NACHALO)}A${R} ${R} 0 ${dalga > Math.PI ? 1 : 0} 1 ${naKrag(R, NACHALO + dalga)}`}
            />
            {[1, 2, 3].map((sl) => (
              <path key={sl} className="zatam-lachi" fill={`url(#${id}l)`} d={lachi(NACHALO, dalga, R, [70, 50, 34][sl - 1], sl)} />
            ))}
          </g>
        ) : null}
        <circle r={R} fill={`url(#${id}d)`} />
        <circle r={R} className="zatam-rab" />
        {dalga > 0 ? (
          <circle r={R} className="zatam-daga" pathLength={100} strokeDasharray={s.izvarvyano >= 1 ? undefined : `${Math.max(s.izvarvyano * 100, 0.8)} 100`} transform="rotate(180)" />
        ) : null}
        {Array.from({ length: n }, (_, i) => {
          const a = NACHALO + ((i + 0.5) / n) * Math.PI * 2;
          const sveti = i < k;
          return <circle key={i} cx={(ORBITA * Math.cos(a)).toFixed(1)} cy={(ORBITA * Math.sin(a)).toFixed(1)} r={sveti ? 8.5 : 6} className={sveti ? "zatam-myasto sveti" : "zatam-myasto"} />;
        })}
        <text y="4" textAnchor="middle" className="zatam-chislo" style={{ fontSize: kegel }}>
          {golyamo}
        </text>
        <text y="31" textAnchor="middle" className="zatam-ot">
          {s.imaCel ? `от ${format(cel)}` : period}
        </text>
        {s.imaCel ? (
          <text y="53" textAnchor="middle" className="zatam-ot">
            {period}
          </text>
        ) : null}
      </svg>
      <div className="zatam-dolu">
        {hora ? (
          <p>
            <b>{hora.b}</b> {hora.t}
          </p>
        ) : null}
        {s.minata ? (
          <p className="zatam-minata">целта е мината, {ostatak}</p>
        ) : ostatak ? (
          <p className="zatam-ostavat">{ostatak}</p>
        ) : null}
      </div>
    </div>
  );
}

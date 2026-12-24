import "./viz.css";

import type { CSSProperties, JSX } from "react";

import { chasti, patLiniya, patPlosht } from "@/lib/viz/pat";
import { lineyna } from "@/lib/viz/skala";

/** Малка тенденция без оси за плочка или ред от таблица. Не започва от нулата: показва посока, не размер. */
export function Iskra(props: {
  izvod: string;
  stoinosti: (number | null)[];
  cvyat?: string;
  plosht?: boolean;
  /** Ширината; по подразбиране цялото място. */
  shirina?: number | string;
  visochina?: number;
  /** Скалата да включва нулата (за броеве, където размерът има значение). */
  otNula?: boolean;
}): JSX.Element {
  const { izvod, stoinosti, cvyat = "var(--viz-voda, #22b5b0)", plosht = true, shirina = "100%", visochina = 36, otNula } = props;
  const redici = chasti(stoinosti);
  const vs = redici.flat().map((t) => t.v);
  const min = Math.min(...vs, ...(otNula ? [0] : []));
  const max = Math.max(...vs, ...(otNula ? [0] : []));
  const ravno = vs.length > 0 && min === max;
  const Y = ravno ? () => (min === 0 ? visochina - 5 : visochina / 2) : lineyna(min, max, visochina - 5, 5);
  const n = stoinosti.length;
  const X = (i: number) => (n <= 1 ? 50 : (i / (n - 1)) * 100);
  const posledna = redici.at(-1)?.at(-1);
  return (
    <span className="viz-iskra" role="img" aria-label={izvod} style={{ "--c": cvyat, width: shirina, height: visochina } as CSSProperties}>
      {vs.length ? (
        <svg viewBox={`0 0 1000 ${visochina}`} preserveAspectRatio="none" aria-hidden>
          {redici.map((c) => {
            const ts = c.map((t) => [X(t.i) * 10, Y(t.v)] as const);
            return (
              <g key={c[0].i}>
                {plosht ? <path d={patPlosht(ts, visochina)} className="viz-plosht" /> : null}
                <path d={patLiniya(ts)} className="viz-liniya" />
              </g>
            );
          })}
        </svg>
      ) : (
        <i className="viz-iskra-nyama" />
      )}
      {posledna ? <i className="viz-vazel" style={{ left: `${X(posledna.i)}%`, top: Y(posledna.v) }} /> : null}
    </span>
  );
}

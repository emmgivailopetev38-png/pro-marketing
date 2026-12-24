import "./viz.css";

import Link from "next/link";
import type { CSSProperties, JSX } from "react";

import { formatirai, type VizFormat } from "@/lib/viz/format";
import { chisto, golemina } from "@/lib/viz/skala";

export type Lenta = {
  ime: string;
  /** Дребен ред под името. */
  pod?: string;
  stoinost: number;
  /** Втора стойност след първата, вече форматирана: „21 500 €“ или „38 %“. */
  vtora?: string;
  href?: string;
  cvyat?: string;
  /** Цел за реда: черта върху лентата. */
  tsel?: number;
};

/** Подредени хоризонтални ленти: класация или сравнение по име. Редът е този на подадените данни. */
export function Lenti(props: {
  izvod: string;
  lenti: Lenta[];
  cvyat?: string;
  format?: VizFormat;
  /** Общата мярка за дължината; по подразбиране най-голямата стойност или цел. */
  maks?: number;
  /** Колко реда да се покажат; останалите са зад „още N“. */
  pokazhi?: number;
  prazno?: string;
}): JSX.Element {
  const { izvod, lenti, cvyat = "var(--viz-voda, #22b5b0)", format, pokazhi, prazno = "Още няма данни за периода" } = props;
  if (!lenti.length) return <p className="viz-prazno">{prazno}</p>;
  const vs = lenti.flatMap((l) => [chisto(l.stoinost), chisto(l.tsel)]);
  const min = Math.min(0, ...vs);
  const maks = Math.max(0, props.maks ?? 0, ...vs);
  const o = maks - min;
  const nula = o > 0 ? (-min / o) * 100 : 0;
  const imaVtora = lenti.some((l) => l.vtora);

  const red = (l: Lenta, i: number) => {
    const v = chisto(l.stoinost);
    const w = golemina(v, o, 100, 0);
    const minus = v < 0;
    const tekst = formatirai(format, l.stoinost);
    const telo = (
      <>
        <span className="viz-lenta-ime" title={l.ime}>
          <b>{l.ime}</b>
          {l.pod ? <small>{l.pod}</small> : null}
        </span>
        <span className="viz-lenta-pat" aria-hidden>
          {v !== 0 ? (
            <i
              className="viz-telo"
              data-minus={minus || undefined}
              style={{ "--c": l.cvyat ?? cvyat, width: `max(3px, ${w}%)`, left: minus ? `${nula - w}%` : `${nula}%` } as CSSProperties}
            />
          ) : (
            <i className="viz-lenta-nula" style={{ left: `${nula}%` }} />
          )}
          {l.tsel && o > 0 ? <i className="viz-tsel" style={{ left: `${nula + (chisto(l.tsel) / o) * 100}%` }} /> : null}
        </span>
        <span className="viz-lenta-stoinost" data-nula={v === 0 || undefined}>
          {tekst}
          {l.tsel ? <span className="sr-only"> от {formatirai(format, l.tsel)}</span> : null}
        </span>
        {imaVtora ? <span className="viz-lenta-vtora">{l.vtora ?? ""}</span> : null}
      </>
    );
    return (
      <li key={i}>
        {l.href ? (
          <Link prefetch={false} className="viz-lenta viz-vrazka" href={l.href}>
            {telo}
          </Link>
        ) : (
          <span className="viz-lenta">{telo}</span>
        )}
      </li>
    );
  };

  const parvi = pokazhi && lenti.length > pokazhi + 1 ? lenti.slice(0, pokazhi) : lenti;
  const ostanali = lenti.slice(parvi.length);
  return (
    <div className="viz-pole" role="group" aria-label={izvod}>
      <ul className="viz-lenti" data-vtora={imaVtora || undefined}>
        {parvi.map(red)}
      </ul>
      {ostanali.length ? (
        <details className="viz-chisla viz-oshte">
          <summary>Още {ostanali.length}</summary>
          <ul className="viz-lenti" data-vtora={imaVtora || undefined}>
            {ostanali.map((l, i) => red(l, i + parvi.length))}
          </ul>
        </details>
      ) : null}
    </div>
  );
}

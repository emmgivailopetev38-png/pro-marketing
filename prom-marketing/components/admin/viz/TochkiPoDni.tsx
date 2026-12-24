import "./viz.css";

import type { CSSProperties, JSX } from "react";

import { broi, preDni } from "@/lib/viz/format";
import { chisto } from "@/lib/viz/skala";

/** Точки по дни: по една на нещо (обаждане, фактура), вляво най-старото. За редовете в „Първо направи“. */
export function TochkiPoDni(props: {
  izvod: string;
  /** Преди колко дни е всяко нещо: [9, 7, 5, 5, 1]. */
  dni: number[];
  cvyat?: string;
  /** Под толкова дни точката е куха (още не е страшно). Без него всички са плътни. */
  platniOt?: number;
  /** Най-много точки една върху друга; при повече редицата става на малки колони. */
  maksRedove?: number;
  levo?: string;
  dyasno?: string;
  prazno?: string;
}): JSX.Element {
  const { izvod, cvyat = "var(--viz-trevoga, #ff7f6b)", platniOt, maksRedove = 4, prazno = "Няма нищо закъсняло" } = props;
  const ds = props.dni.filter((d) => Number.isFinite(d)).map((d) => Math.round(chisto(d)));
  if (!ds.length) return <p className="viz-prazno viz-prazno-mal">{prazno}</p>;
  const naj = Math.max(...ds);
  const nay = Math.min(...ds);
  const span = naj - nay;
  /* До 14 места: в тесен ред точките не се застъпват. При по-дълъг период място = няколко дни. */
  const mesta = Math.min(14, span + 1);
  const grupi = Array.from({ length: mesta }, () => [] as number[]);
  for (const d of ds) grupi[span === 0 ? 0 : Math.round(((naj - d) / span) * (mesta - 1))].push(d);
  const naymnogo = Math.max(...grupi.map((g) => g.length));
  const visok = Math.min(maksRedove, naymnogo);
  const kolonki = naymnogo > maksRedove;
  return (
    <span className="viz-tochki" role="img" aria-label={izvod} style={{ "--c": cvyat } as CSSProperties}>
      <span className="viz-tochki-pole" style={{ height: visok * 13 + 5 }}>
        {grupi.map((g, i) =>
          g.length ? (
            <span
              key={i}
              style={{ left: `${mesta === 1 ? 50 : (i / (mesta - 1)) * 100}%` }}
              title={`${Math.min(...g) === Math.max(...g) ? preDni(g[0]) : `${preDni(Math.max(...g))} до ${preDni(Math.min(...g))}`}: ${broi(g.length, "брой", "броя")}`}
            >
              {kolonki ? (
                <i data-kolonka style={{ height: Math.max(5, Math.round((g.length / naymnogo) * visok * 13)) }} />
              ) : (
                [...g].sort((a, b) => a - b).map((d, j) => <i key={j} data-kuha={(platniOt !== undefined && d < platniOt) || undefined} />)
              )}
            </span>
          ) : null,
        )}
      </span>
      <span className="viz-tochki-os" data-edno={span === 0 || undefined}>
        {span === 0 ? (
          <span>{props.levo ?? preDni(naj)}</span>
        ) : (
          <>
            <span>{props.levo ?? preDni(naj)}</span>
            <span>{props.dyasno ?? preDni(nay)}</span>
          </>
        )}
      </span>
    </span>
  );
}

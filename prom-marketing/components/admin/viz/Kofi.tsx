import "./viz.css";

import Link from "next/link";
import type { CSSProperties, JSX } from "react";

import { formatirai, type VizFormat } from "@/lib/viz/format";
import { chisto } from "@/lib/viz/skala";

export type Kofa = {
  /** „до 7 дни“ */
  ime: string;
  stoinost: number;
  /** Дребен ред под сумата: „3 фактури“. */
  pod?: string;
  href?: string;
};

/** Кофи по давност: една лента на части, под нея всяка кофа с име и сума. Подават се от прясно към старо. */
export function Kofi(props: {
  izvod: string;
  kofi: Kofa[];
  /** Последната кофа е проблем: излиза в корал (само ако в нея има нещо). */
  losho?: boolean;
  cvyat?: string;
  format?: VizFormat;
  prazno?: string;
}): JSX.Element {
  const { izvod, kofi, losho = true, cvyat = "var(--viz-neutral, #86a4aa)", format = "evro", prazno = "Няма нищо чакащо" } = props;
  const sbor = kofi.reduce((a, k) => a + Math.max(0, chisto(k.stoinost)), 0);
  if (!kofi.length || sbor <= 0) return <p className="viz-prazno">{prazno}</p>;
  const n = kofi.length;
  const c = (i: number): string => {
    if (losho && i === n - 1) return "var(--viz-trevoga, #ff7f6b)";
    const sila = n <= 2 ? 100 : Math.round(62 + (38 * i) / Math.max(1, n - (losho ? 2 : 1)));
    return `color-mix(in srgb, ${cvyat} ${sila}%, var(--viz-fon, #0c2b35))`;
  };
  return (
    <div className="viz-pole" role={kofi.some((k) => k.href) ? "group" : "img"} aria-label={izvod}>
      <div className="viz-kofi-lenta" aria-hidden>
        {kofi.map((k, i) =>
          chisto(k.stoinost) > 0 ? (
            <i key={i} className="viz-telo" title={`${k.ime}: ${formatirai(format, k.stoinost)}`} style={{ "--c": c(i), flexGrow: k.stoinost / sbor } as CSSProperties} />
          ) : null,
        )}
      </div>
      <ul className="viz-kofi" style={{ "--n": n } as CSSProperties}>
        {kofi.map((k, i) => {
          const ima = chisto(k.stoinost) > 0;
          const telo = (
            <>
              <span className="viz-kofa-ime">
                <i className="viz-znak" style={{ "--c": c(i) } as CSSProperties} aria-hidden />
                {k.ime}
              </span>
              <b className="viz-cifra">{formatirai(format, k.stoinost)}</b>
              {k.pod ? <small>{k.pod}</small> : null}
            </>
          );
          return (
            <li key={i} data-losho={(losho && i === n - 1 && ima) || undefined} data-nula={!ima || undefined}>
              {k.href && ima ? (
                <Link prefetch={false} className="viz-kofa viz-vrazka" href={k.href}>
                  {telo}
                </Link>
              ) : (
                <span className="viz-kofa">{telo}</span>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

import "./viz.css";

import type { CSSProperties, JSX } from "react";

import { formatirai, type VizFormat } from "@/lib/viz/format";
import { chisto, podredbaNadpisi, stepen } from "@/lib/viz/skala";

/** Топлинна карта: редове × колони, един тон в 6 степени. Нулата е най-бледата клетка. */
export function Toplinna(props: {
  izvod: string;
  redove: string[];
  kolony: string[];
  /** Пълни имена за подсказката, ако надписите са съкратени. */
  redovePalni?: string[];
  kolonyPalni?: string[];
  /** stoinosti[ред][колона] */
  stoinosti: number[][];
  format?: VizFormat;
  /** Рамка около клетката „сега“ (номера от 0). */
  sega?: { red: number; kolona: number } | null;
  /** Числото вътре в клетката, когато има място (за малко колони, напр. категория × месец). */
  chisla?: boolean;
  /** Височина на реда в пиксели. */
  red?: number;
  legenda?: { malko: string; mnogo: string };
  prazno?: string;
}): JSX.Element {
  const {
    izvod, redove, kolony, stoinosti, format, sega, chisla, red = 32,
    legenda = { malko: "по-малко", mnogo: "повече" }, prazno = "Още няма данни за периода",
  } = props;
  const v = (r: number, k: number) => chisto(stoinosti[r]?.[k]);
  const max = Math.max(0, ...redove.flatMap((_, r) => kolony.map((__, k) => v(r, k))));
  if (!redove.length || !kolony.length || max <= 0) return <p className="viz-prazno">{prazno}</p>;
  const klas = podredbaNadpisi(kolony, 13, 8);
  const imaSega = sega && sega.red in redove && sega.kolona in kolony;

  return (
    <div className="viz-pole" role="img" aria-label={izvod}>
      <div className="viz-toplo" style={{ "--n": kolony.length, "--red": `${red}px` } as CSSProperties}>
        {redove.map((ime, r) => (
          <div key={r} className="viz-toplo-red">
            <span className="viz-toplo-ime" title={ime} data-silen={(imaSega && sega.red === r) || undefined}>
              {ime}
            </span>
            {kolony.map((k, i) => {
              const x = v(r, i);
              const tekst = formatirai(format, x);
              const palno = `${props.redovePalni?.[r] ?? ime}, ${props.kolonyPalni?.[i] ?? k}`;
              return (
                <span
                  key={i}
                  className="viz-kletka"
                  data-st={stepen(x, max)}
                  data-sega={(imaSega && sega.red === r && sega.kolona === i) || undefined}
                  title={`${palno}: ${tekst}`}
                >
                  {chisla && x !== 0 ? <b>{tekst}</b> : null}
                </span>
              );
            })}
          </div>
        ))}
        <div className="viz-toplo-red viz-toplo-os">
          <span />
          {kolony.map((k, i) => (
            <span key={i} data-silen={(imaSega && sega.kolona === i) || undefined}>
              <span className={klas[i]}>{k}</span>
            </span>
          ))}
        </div>
      </div>
      <div className="viz-toplo-legenda">
        <span>
          {legenda.malko}
          {[0, 1, 2, 3, 4, 5].map((s) => (
            <i key={s} className="viz-kletka" data-st={s} />
          ))}
          {legenda.mnogo}
        </span>
        {imaSega ? (
          <span>
            <i className="viz-kletka" data-st="0" data-sega /> сега
          </span>
        ) : null}
      </div>
    </div>
  );
}

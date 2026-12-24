import "./viz.css";

import type { CSSProperties, JSX, ReactNode } from "react";

import { chislo } from "@/lib/viz/format";

export type VizTablica = { kolony: string[]; redove: (string | number)[][] };

export type VizLegenda = { ime: string; cvyat: string; forma?: "liniya" | "kvadrat" | "tochka" };

const chisloviden = (v: string | number | undefined) =>
  v === undefined || v === "" || typeof v === "number" || /^[−+-]?\d[\d\s.,\u202f\u00a0]*(€|%|$)/.test(v);

/** Колона, в която всичко е число, стои вдясно. Първата винаги е името. */
function chislovi(t: VizTablica): boolean[] {
  return t.kolony.map((_, i) => i > 0 && t.redove.length > 0 && t.redove.every((r) => chisloviden(r[i])));
}

/**
 * Общата рамка на всяка графика в /admin: заглавие с извод, пояснение, легенда и
 * бутон „Числата“ със същите данни в таблица. Не е панел: слага се вътре в cc-panel.
 */
export function VizRamka(props: {
  zaglavie: string;
  pod?: string;
  legenda?: VizLegenda[];
  tablica?: VizTablica;
  prazno?: string | null;
  deistvie?: ReactNode;
  className?: string;
  children: ReactNode;
}): JSX.Element {
  const { zaglavie, pod, legenda, tablica, prazno, deistvie, className, children } = props;
  const dyasno = tablica ? chislovi(tablica) : [];
  return (
    <figure className={`viz-ramka ${className ?? ""}`}>
      <figcaption className="viz-glava">
        <div className="viz-glava-tekst">
          <h3 className="viz-zaglavie">{zaglavie}</h3>
          {pod ? <p className="viz-pod">{pod}</p> : null}
        </div>
        {deistvie ? <div className="viz-deistvie">{deistvie}</div> : null}
      </figcaption>
      {prazno ? (
        <p className="viz-prazno">{prazno}</p>
      ) : (
        <>
          {legenda?.length ? (
            <ul className="viz-legenda">
              {legenda.map((l) => (
                <li key={l.ime}>
                  <i className="viz-znak" data-forma={l.forma ?? "kvadrat"} style={{ "--c": l.cvyat } as CSSProperties} aria-hidden />
                  {l.ime}
                </li>
              ))}
            </ul>
          ) : null}
          <div className="viz-tyalo">{children}</div>
          {tablica ? (
            <details className="viz-chisla">
              <summary>
                Числата<span className="sr-only">: {zaglavie}</span>
              </summary>
              <div className="viz-chisla-skrol" tabIndex={0} role="region" aria-label={`Числата: ${zaglavie}`}>
                <table className="viz-tablica">
                  <thead>
                    <tr>
                      {tablica.kolony.map((k, i) => (
                        <th key={i} scope="col" data-chislo={dyasno[i] || undefined}>
                          {k}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {tablica.redove.map((r, ri) => (
                      <tr key={ri}>
                        {tablica.kolony.map((_, i) => {
                          const v = r[i] ?? "";
                          return (
                            <td key={i} data-chislo={dyasno[i] || undefined}>
                              {typeof v === "number" ? chislo(v, 2) : v}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
          ) : null}
        </>
      )}
    </figure>
  );
}

/**
 * Полето на графика с оси: деления вляво, мрежа, надписи отдолу. Ползват го Stalbove и
 * Liniya. Децата се разполагат в проценти по ширина и в пиксели (от горе) по височина.
 */
export function VizPole(props: {
  izvod: string;
  /** Има ли вътре линкове, ролята е group: role="img" би ги скрил от четеца. */
  sLinkove?: boolean;
  visochina: number;
  /** Деления: къде (px от горе) и какъв надпис. */
  deleniya: { y: number; tekst: string; nula?: boolean }[];
  nadpisi: { tekst: string; pod?: string; x: number; klas?: string; kray?: "nachalo" | "kraj"; silen?: boolean }[];
  children: ReactNode;
}): JSX.Element {
  const { izvod, sLinkove, visochina, deleniya, nadpisi, children } = props;
  return (
    <div className="viz-pole" role={sLinkove ? "group" : "img"} aria-label={izvod}>
      <div className="viz-karta">
        <div className="viz-os-y" style={{ height: visochina }} aria-hidden>
          {deleniya.map((d) => (
            <span key={d.y} style={{ top: d.y }}>
              {d.tekst}
            </span>
          ))}
        </div>
        <div className="viz-plat" style={{ height: visochina }}>
          {deleniya.map((d) => (
            <i key={d.y} className="viz-mrezha" data-nula={d.nula || undefined} style={{ top: d.y }} aria-hidden />
          ))}
          {children}
        </div>
        <div className="viz-os-x" data-dva={nadpisi.some((n) => n.pod) || undefined} aria-hidden>
          {nadpisi.map((n, i) => (
            <span key={i} className={n.klas} data-kray={n.kray} data-silen={n.silen || undefined} style={{ left: `${n.x}%` }}>
              {n.tekst}
              {n.pod ? <small>{n.pod}</small> : null}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

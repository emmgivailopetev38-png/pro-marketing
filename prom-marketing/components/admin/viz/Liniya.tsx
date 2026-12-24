import "./viz.css";

import type { CSSProperties, JSX } from "react";

import { formatirai, formatOs, type VizFormat } from "@/lib/viz/format";
import { chasti, patLiniya, patPlosht } from "@/lib/viz/pat";
import { myastoPrag } from "@/lib/viz/prag";
import { lineyna, obhvat, podredbaNadpisi, shirinaTekst } from "@/lib/viz/skala";

import { Podskazka } from "./Podskazka";
import { VizPole } from "./VizRamka";

export type LiniyaSeriya = { ime: string; cvyat: string; stoinosti: (number | null)[] };

export type LiniyaProps = {
  izvod: string;
  /** Надписите по времето; дължината им е броят на точките. */
  etiketi: string[];
  /** 1 до 3 серии в една и съща мярка. null = няма измерване (линията се къса). */
  serii: LiniyaSeriya[];
  /** Площ под линията; само при една серия. */
  plosht?: boolean;
  prag?: { stoinost: number; nadpis: string; losho?: boolean };
  /** Последната точка още тече: кухо кръгче и прекъсната отсечка. */
  nezavarshen?: boolean;
  /** Дребният надпис под нея; по подразбиране „дотук“. */
  nezavarshenNadpis?: string;
  format?: VizFormat;
  visochina?: number;
  prazno?: string;
};

export function Liniya(props: LiniyaProps): JSX.Element {
  const { izvod, etiketi, plosht, prag, nezavarshen, nezavarshenNadpis = "дотук", format, visochina = 200, prazno = "Още няма данни за периода" } = props;
  const serii = props.serii.slice(0, 3);
  const n = etiketi.length;
  const vsichki = serii.flatMap((s) => s.stoinosti.slice(0, n));
  if (!n || !vsichki.some((v) => typeof v === "number" && Number.isFinite(v))) return <p className="viz-prazno">{prazno}</p>;

  const os = obhvat([...vsichki, prag?.stoinost], 3);
  const Y = lineyna(os.min, os.max, visochina - (os.min < 0 ? 8 : 0), 28);
  const POLE = 2;
  const X = (i: number) => (n === 1 ? 50 : POLE + ((100 - 2 * POLE) * i) / (n - 1));
  const klas = podredbaNadpisi(etiketi, 13, 10, Math.max(shirinaTekst(etiketi[n - 1]), nezavarshen ? shirinaTekst(nezavarshenNadpis) : 0));
  const slot = 100 / n;
  /* Крайните стойности се пишат до точката; ако две серии свършват наблизо, по-долната слиза под своята. */
  const kraishta = serii
    .map((s, k) => {
      const c = chasti(s.stoinosti.slice(0, n)).at(-1)?.at(-1);
      return c ? { k, i: c.i, v: c.v, y: Y(c.v) } : null;
    })
    .filter((x) => x !== null)
    .sort((a, b) => a.y - b.y)
    .map((x, r, vs) => ({
      ...x,
      tekst: formatirai(format, x.v),
      vdyasno: n > 1 && X(x.i) > 80,
      pod: r > 0 && x.y - vs[r - 1].y < 26 && Math.abs(X(x.i) - X(vs[r - 1].i)) < 20,
    }));
  /* Надписът на прага стои до чертата там, където никоя линия не минава през него; иначе се качва най-горе, където линии няма. */
  const myasto = prag
    ? myastoPrag({
        y: Y(prag.stoinost),
        nadpis: prag.nadpis,
        visochina,
        chasti: serii.flatMap((s) => chasti(s.stoinosti.slice(0, n)).map((c) => c.map((t) => ({ x: X(t.i), y: Y(t.v) })))),
        zaeto: kraishta.map((k) => {
          const w = shirinaTekst(k.tekst, 14) + 6;
          return { x: X(k.i), ot: k.vdyasno ? 8 - w : -w / 2, do: k.vdyasno ? 8 : w / 2, gore: k.y + (k.pod ? 9 : -24), dolu: k.y + (k.pod ? 25 : -8) };
        }),
      })
    : null;

  return (
    <VizPole
      izvod={izvod}
      visochina={visochina}
      deleniya={os.deleniya.map((d) => ({ y: Math.round(Y(d)), tekst: formatOs(format, d), nula: d === 0 }))}
      nadpisi={etiketi.map((t, i) => ({
        tekst: t,
        pod: nezavarshen && i === n - 1 ? nezavarshenNadpis : undefined,
        x: n > 1 && i === n - 1 ? 100 : X(i),
        klas: klas[i],
        kray: n > 1 && i === n - 1 ? "kraj" : n > 1 && i === 0 ? "nachalo" : undefined,
        silen: nezavarshen && i === n - 1,
      }))}
    >
      {prag ? <span className="viz-prag" data-losho={prag.losho || undefined} style={{ top: Y(prag.stoinost) }} aria-hidden /> : null}
      <span className="viz-otgore" aria-hidden>
        <svg viewBox={`0 0 1000 ${visochina}`} preserveAspectRatio="none">
          {serii.map((s, k) => {
            const redica = s.stoinosti.slice(0, n);
            return chasti(redica).map((c) => {
              const ts = c.map((t) => [X(t.i) * 10, Y(t.v)] as const);
              const krasna = nezavarshen && c.at(-1)?.i === n - 1 && ts.length > 1;
              return (
                <g key={`${k}-${c[0].i}`} style={{ "--c": s.cvyat } as CSSProperties}>
                  {plosht && serii.length === 1 ? <path d={patPlosht(ts, Y(0))} className="viz-plosht" /> : null}
                  <path d={patLiniya(krasna ? ts.slice(0, -1) : ts)} className="viz-liniya" />
                  {krasna ? <path d={patLiniya(ts.slice(-2), false)} className="viz-liniya" data-teche /> : null}
                </g>
              );
            });
          })}
        </svg>
        {serii.map((s, k) =>
          chasti(s.stoinosti.slice(0, n)).flatMap((c) =>
            c
              .filter((t) => c.length === 1 || t.i === n - 1 || n <= 14)
              .map((t) => (
                <i
                  key={`${k}-${t.i}`}
                  className="viz-vazel"
                  data-kuh={(nezavarshen && t.i === n - 1) || undefined}
                  style={{ "--c": s.cvyat, left: `${X(t.i)}%`, top: Y(t.v) } as CSSProperties}
                />
              )),
          ),
        )}
        {prag && !myasto ? (
          <span className="viz-prag-klyuch" data-losho={prag.losho || undefined}>
            {prag.nadpis}
          </span>
        ) : null}
        {prag && myasto ? (
          <span className="viz-prag" data-samo-nadpis data-losho={prag.losho || undefined} data-pod={myasto.pod || undefined} style={{ top: Y(prag.stoinost) }}>
            <b style={{ left: `${myasto.x}%`, transform: myasto.x === 0 ? undefined : `translateX(-${myasto.x === 100 ? 100 : 50}%)` }}>{prag.nadpis}</b>
          </span>
        ) : null}
        {kraishta.map((x) => (
          <span key={x.k} className="viz-kraj" data-pod={x.pod || undefined} data-kray={x.vdyasno ? "d" : undefined} style={{ left: `${X(x.i)}%`, top: x.y }}>
            {x.tekst}
          </span>
        ))}
      </span>
      {etiketi.map((t, i) => (
        <span key={i} className="viz-zona" data-kosam style={{ left: `${Math.max(0, X(i) - slot / 2)}%`, width: `${Math.min(100, X(i) + slot / 2) - Math.max(0, X(i) - slot / 2)}%` }}>
          <Podskazka
            zaglavie={t}
            x={X(i)}
            redove={serii.map((s) => ({ ime: s.ime, cvyat: s.cvyat, stoinost: formatirai(format, s.stoinosti[i]) }))}
          />
        </span>
      ))}
    </VizPole>
  );
}

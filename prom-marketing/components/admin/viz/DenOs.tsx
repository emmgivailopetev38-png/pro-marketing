import "./viz.css";

import Link from "next/link";
import type { CSSProperties, JSX } from "react";

import { chislo } from "@/lib/viz/format";
import { lineyna, naRedove, ogranichi, podredbaNadpisi, SHIRINI, shirinaTekst, STEPENI, type Interval } from "@/lib/viz/skala";

export type DenSreshta = {
  /** Часът в София: „14:00“. */
  chas: string;
  ime: string;
  firma?: string;
  /** По подразбиране 60. */
  minuti?: number;
  href?: string;
};

/** „14:30“ → 14.5; невалидно → null. */
export function vChasove(s: string | null | undefined): number | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(s ?? "");
  if (!m || +m[1] > 24 || +m[2] > 59) return null;
  return +m[1] + +m[2] / 60;
}

/** Мястото, което иска текстът на една среща, в пиксели. */
const TEKST = 132;

/** Денят като права ос: срещите на часа си, черта „сега“, пропуснатите обаждания вляво от нея. */
export function DenOs(props: {
  izvod: string;
  sreshti: DenSreshta[];
  /** Часът в София: „13:20“. null = друг ден, без черта. */
  sega?: string | null;
  /** Чакащите обаждания. С `chasove` кръгчетата стоят на часа си, иначе се редят до чертата. */
  propusnati?: { broi: number; nadpis?: string; chasove?: string[]; href?: string };
  ot?: number;
  do?: number;
  /** Надпис, когато няма срещи. */
  bezSreshti?: string;
}): JSX.Element {
  const { izvod, propusnati, bezSreshti = "Няма срещи за деня" } = props;
  const sreshti = props.sreshti
    .flatMap((s) => {
      const h = vChasove(s.chas);
      return h === null ? [] : [{ ...s, h, k: h + Math.max(15, s.minuti ?? 60) / 60 }];
    })
    .sort((a, b) => a.h - b.h);
  /* Среща извън работния ден разширява оста, за да не изчезне. */
  const ot = Math.floor(Math.min(props.ot ?? 9, ...sreshti.map((s) => s.h)));
  const do_ = Math.ceil(Math.max(props.do ?? 20, ...sreshti.map((s) => Math.min(24, s.k))));
  const X0 = lineyna(ot, do_, 0, 100);
  const X = (h: number) => ogranichi(X0(h), 0, 100);
  const sega = vChasove(props.sega);
  const vidimSega = sega !== null && sega >= ot && sega <= do_;
  const chasove = Array.from({ length: do_ - ot + 1 }, (_, i) => ot + i);
  const klas = podredbaNadpisi(chasove.map(String), 13, 14);

  /* Текстът е по-широк от час, затова срещите, които се застъпват с него, слизат на нов ред. */
  const redove = (px: number) => {
    const w = (TEKST / px) * 100;
    const inter: Interval[] = sreshti.map((s) => (X(s.h) + w > 100 ? { ot: Math.max(0, X(s.k) - w), do: X(s.k) } : { ot: X(s.h), do: Math.max(X(s.k), X(s.h) + w) }));
    return naRedove(inter).map((r) => r ?? 0);
  };
  const rs = redove(SHIRINI.s + 60);
  const rsh = redove(SHIRINI.sh + 60);
  const broiRedove = { "--redove-s": Math.max(1, ...rs.map((r) => r + 1)), "--redove-sh": Math.max(1, ...rsh.map((r) => r + 1)) };
  const kr = propusnati && propusnati.broi > 0 ? propusnati : null;
  const krChasove = (kr?.chasove ?? []).map(vChasove).filter((h) => h !== null);
  const kragcheta = kr ? Math.min(kr.broi, 9) : 0;
  const nadpis = kr ? (
    <>
      <b>{chislo(kr.broi)}</b> {kr.nadpis ?? (kr.broi === 1 ? "чака обаждане" : "чакат обаждане")}
    </>
  ) : null;
  const imaLinkove = sreshti.some((s) => s.href) || !!kr?.href;
  const segaX = vidimSega ? X(sega) : 100;
  /* Обажданията стоят вляво от чертата. Няма ли място при тази ширина, минават вдясно от нея (d),
     а ако и там е тясно (само на телефон), слизат под часовете (c). */
  const nuzhni = kr ? Math.max(kragcheta * 19, shirinaTekst(`${kr.broi} ${kr.nadpis ?? "чакат обаждане"}`, 14)) + 14 : 0;
  const myasto = krChasove.length ? undefined : STEPENI.map((k) => {
    const w = SHIRINI[k] + 60;
    const l = (segaX / 100) * w;
    return l >= nuzhni ? "" : w - l >= nuzhni ? `d-${k}` : `c-${k}`;
  })
    .filter(Boolean)
    .join(" ") || undefined;

  return (
    <div className="viz-pole" role={imaLinkove ? "group" : "img"} aria-label={izvod}>
      <div className="viz-den" data-propusnati={kr ? true : undefined} data-myasto={myasto} style={broiRedove as CSSProperties}>
        <div className="viz-den-mrezha" aria-hidden>
          {chasove.map((h, i) => (
            <span key={h} style={{ left: `${X(h)}%` }} data-kray={i === 0 ? "l" : i === chasove.length - 1 ? "d" : undefined}>
              <em className={klas[i]}>{h}</em>
            </span>
          ))}
          {vidimSega ? <i className="viz-den-minalo" style={{ width: `${segaX}%` }} /> : null}
        </div>
        {sreshti.length === 0 ? <p className="viz-den-nyama" style={vidimSega ? (segaX > 50 ? { right: `${100 - segaX}%` } : { left: `${segaX}%` }) : undefined}>{bezSreshti}</p> : null}
        {sreshti.map((s, i) => {
          const obarnato = X(s.h) > 74;
          const minala = sega !== null && s.k <= sega;
          const stil = {
            ...(obarnato ? { right: `${100 - X(s.k)}%` } : { left: `${X(s.h)}%` }),
            "--red-s": rs[i],
            "--red-sh": rsh[i],
            "--w": `${X(s.k) - X(s.h)}cqw`,
          } as Record<string, string | number> as CSSProperties;
          const telo = (
            <>
              <i className="viz-den-blok" aria-hidden />
              <b>{s.chas}</b>
              <span>{s.ime}</span>
              {s.firma ? <small>{s.firma}</small> : null}
            </>
          );
          const obshto = { "data-obarnato": obarnato || undefined, "data-minala": minala || undefined, style: stil, title: [s.chas, s.ime, s.firma].filter(Boolean).join(", ") };
          return s.href ? (
            <Link key={i} prefetch={false} href={s.href} className="viz-den-sreshta viz-vrazka" {...obshto}>
              {telo}
            </Link>
          ) : (
            <span key={i} className="viz-den-sreshta" {...obshto}>
              {telo}
            </span>
          );
        })}
        {kr ? (
          <div className="viz-den-propusnati" data-myasto={myasto} data-na-chas={krChasove.length > 0 || undefined} style={{ "--sega": `${segaX}%` } as CSSProperties}>
            {kr.href ? (
              <Link prefetch={false} href={kr.href} className="viz-vrazka">
                {nadpis}
              </Link>
            ) : (
              <span>{nadpis}</span>
            )}
            {krChasove.length ? (
              krChasove.map((h, i) => <i key={i} className="viz-kragche" style={{ left: `${X(h)}%` }} aria-hidden />)
            ) : (
              <span className="viz-den-redichka" aria-hidden>
                {Array.from({ length: kragcheta }, (_, i) => (
                  <i key={i} className="viz-kragche" />
                ))}
              </span>
            )}
          </div>
        ) : null}
        {vidimSega ? (
          <span className="viz-den-sega" style={{ left: `${segaX}%` }} data-kray={segaX < 12 ? "l" : segaX > 88 ? "d" : undefined}>
            <b>сега {props.sega}</b>
          </span>
        ) : null}
      </div>
      {sreshti.length ? (
        <ul className="viz-den-spisak">
          {sreshti.map((s, i) => {
            const telo = (
              <>
                <b>{s.chas}</b>
                <span>
                  {s.ime}
                  {s.firma ? <small>{s.firma}</small> : null}
                </span>
              </>
            );
            return (
              <li key={i} data-minala={(sega !== null && s.k <= sega) || undefined}>
                {s.href ? (
                  <Link prefetch={false} href={s.href} className="viz-vrazka">
                    {telo}
                  </Link>
                ) : (
                  <span>{telo}</span>
                )}
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}

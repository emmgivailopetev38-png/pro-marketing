import "./viz.css";

import Link from "next/link";
import type { CSSProperties, JSX } from "react";

import { formatirai, formatOs, type VizFormat } from "@/lib/viz/format";
import { patLiniya, chasti } from "@/lib/viz/pat";
import { chisto, golemina, lentova, lineyna, obhvat, podredbaNadpisi, podredbaStoinosti, SHIRINI, shirinaTekst, STEPENI } from "@/lib/viz/skala";

import { Podskazka } from "./Podskazka";
import { VizPole } from "./VizRamka";

export type StalbSeriya = {
  ime: string;
  /** CSS стойност, напр. "var(--viz-zlato)". */
  cvyat: string;
  /** Само при vid="ogledalni": "dolu" се рисува под нулата (подава се с плюс). */
  posoka?: "gore" | "dolu";
};

export type Stalb = {
  /** Пълното име за подсказката: „декември 2026“. */
  ime: string;
  /** Късият надпис под оста: „дек“. Без него се ползва `ime`. */
  kratko?: string;
  /** По една стойност за всяка серия, в реда на `serii`. */
  stoinosti: number[];
  href?: string;
};

export type StalboveProps = {
  izvod: string;
  serii: StalbSeriya[];
  stalbove: Stalb[];
  vid?: "obiknoveni" | "natrupani" | "ogledalni";
  /** Линия отгоре в същата мярка (напр. печалба). null = дупка. */
  liniya?: { ime: string; stoinosti: (number | null)[]; cvyat?: string };
  /** Последният период още тече: шарка вместо плътен цвят. */
  nezavarshen?: boolean;
  /** Дребният надпис под името на незавършения период; по подразбиране „дотук“. */
  nezavarshenNadpis?: string;
  /** Числа над колоните: всички, ако се побират, иначе върхът и последната. */
  chisla?: boolean;
  /** Прекъсната хоризонтала с надпис, напр. средно или цел. */
  sredno?: { stoinost: number; nadpis: string };
  format?: VizFormat;
  visochina?: number;
  prazno?: string;
};

const GORE = 26;

export function Stalbove(props: StalboveProps): JSX.Element {
  const {
    izvod, serii, stalbove, vid = "obiknoveni", liniya, nezavarshen, nezavarshenNadpis = "дотук",
    chisla, sredno, format, visochina = 220, prazno = "Още няма данни за периода",
  } = props;
  if (!stalbove.length || !serii.length) return <p className="viz-prazno">{prazno}</p>;

  const n = stalbove.length;
  const v = (s: Stalb, k: number) => chisto(s.stoinosti[k]);
  const dolna = (k: number) => vid === "ogledalni" && serii[k].posoka === "dolu";
  const grupirani = vid === "obiknoveni" && serii.length > 1;
  const sbor = (s: Stalb, dolu: boolean) =>
    serii.reduce((a, _, k) => (dolna(k) === dolu ? a + (vid === "ogledalni" ? Math.abs(v(s, k)) : Math.max(0, v(s, k))) : a), 0);
  const gore = stalbove.map((s) => (vid === "obiknoveni" ? Math.max(...serii.map((_, k) => v(s, k))) : sbor(s, false)));
  const dolu = stalbove.map((s) => (vid === "obiknoveni" ? Math.min(0, ...serii.map((_, k) => v(s, k))) : vid === "ogledalni" ? -sbor(s, true) : 0));

  const os = obhvat([...gore, ...dolu, ...(liniya?.stoinosti ?? []), sredno?.stoinost], vid === "ogledalni" ? 4 : 3);
  const imaDolu = os.min < 0;
  const pad = chisla || sredno ? GORE : 10;
  const Y = lineyna(os.min, os.max, visochina - (imaDolu ? 8 : 0), pad);
  const y0 = Y(0);
  const naPx = (Y(0) - Y(1)) || 0;
  const vis = (x: number) => golemina(x, 1, Math.abs(x) * naPx, 3);
  const L = lentova(n, 100, n > 20 ? 0.68 : 0.58);
  const tekstove = gore.map((g) => formatirai(format, g));
  const klasStoinost = podredbaStoinosti(tekstove, gore);
  const klasNadpis = podredbaNadpisi(
    stalbove.map((s) => s.kratko ?? s.ime),
    13,
    10,
    Math.max(shirinaTekst(stalbove[n - 1].kratko ?? stalbove[n - 1].ime), nezavarshen ? shirinaTekst(nezavarshenNadpis) : 0) / (n > 5 ? 1 : 2),
  );
  const gast = n > 14;
  /* Където колоната е по-тясна от надписа си, последният се подравнява вдясно, за да не излезе от полето. */
  const vdyasno = STEPENI.filter((k) => SHIRINI[k] / n < 46).map((k) => `viz-kraj-${k}`).join(" ");

  return (
    <VizPole
      izvod={izvod}
      sLinkove={stalbove.some((s) => s.href)}
      visochina={visochina}
      deleniya={os.deleniya.map((d) => ({ y: Math.round(Y(d)), tekst: formatOs(format, vid === "ogledalni" ? Math.abs(d) : d), nula: d === 0 }))}
      nadpisi={stalbove.map((s, i) => ({
        tekst: s.kratko ?? s.ime,
        pod: nezavarshen && i === n - 1 ? nezavarshenNadpis : undefined,
        x: L.centar(i),
        klas: i === n - 1 ? `${klasNadpis[i]} ${vdyasno}` : klasNadpis[i],
        silen: i === n - 1 && nezavarshen,
      }))}
    >
      {stalbove.map((s, i) => {
        const teche = nezavarshen && i === n - 1;
        let nagore = 0;
        let nadolu = 0;
        const redove = [
          ...serii.map((r, k) => ({ ime: r.ime, stoinost: formatirai(format, v(s, k)), cvyat: r.cvyat })),
          ...(liniya && chisto(liniya.stoinosti[i]) === liniya.stoinosti[i]
            ? [{ ime: liniya.ime, stoinost: formatirai(format, liniya.stoinosti[i]), cvyat: liniya.cvyat ?? "var(--viz-ink, #eef7f5)" }]
            : []),
        ];
        const telo = (
          <>
            <span className="viz-stalb" data-gast={gast || undefined}>
              {serii.map((r, k) => {
                const x = v(s, k);
                const nadoluLi = dolna(k) || (vid === "obiknoveni" && x < 0);
                const h = x === 0 || (vid === "natrupani" && x < 0) ? 0 : vis(x);
                if (!h) return null;
                const otm = nadoluLi ? nadolu : nagore;
                if (!grupirani) {
                  if (nadoluLi) nadolu += h + 2;
                  else nagore += h + 2;
                }
                const otvoren = nadoluLi
                  ? !serii.some((_, q) => q > k && dolna(q) && v(s, q) !== 0)
                  : grupirani || !serii.some((_, q) => q > k && !dolna(q) && v(s, q) > 0);
                return (
                  <i
                    key={k}
                    className="viz-telo"
                    data-dolu={nadoluLi || undefined}
                    data-kraj={otvoren || undefined}
                    data-teche={teche || undefined}
                    style={
                      {
                        "--c": r.cvyat,
                        height: h,
                        top: nadoluLi ? y0 + (grupirani ? 0 : otm) : y0 - h - (grupirani ? 0 : otm),
                        ...(grupirani ? { left: `${(k * 100) / serii.length}%`, width: `calc(${100 / serii.length}% - 1px)` } : null),
                      } as CSSProperties
                    }
                  />
                );
              })}
            </span>
            {chisla ? (
              <span
                className={`viz-nad viz-nad-chislo ${teche ? "" : klasStoinost[i]}`}
                data-kray={gast && i === n - 1 ? "d" : undefined}
                style={{ top: Y(Math.max(0, gore[i])) - 4 }}
              >
                {tekstove[i]}
              </span>
            ) : null}
            <Podskazka zaglavie={teche ? `${s.ime}, ${nezavarshenNadpis}` : s.ime} redove={redove} x={L.centar(i)} />
          </>
        );
        const stil: CSSProperties = { left: `${L.slot * i}%`, width: `${L.slot}%` };
        return s.href ? (
          <Link prefetch={false} key={i} href={s.href} className="viz-zona viz-vrazka" style={stil} aria-label={`${s.ime}: ${redove.map((r) => `${r.ime} ${r.stoinost}`).join(", ")}`}>
            {telo}
          </Link>
        ) : (
          <span key={i} className="viz-zona" style={stil}>
            {telo}
          </span>
        );
      })}
      {sredno ? (
        <span className="viz-prag" style={{ top: Y(sredno.stoinost) }} aria-hidden>
          <b>{sredno.nadpis}</b>
        </span>
      ) : null}
      {liniya ? (
        <span className="viz-otgore" aria-hidden style={{ "--c": liniya.cvyat ?? "var(--viz-ink, #eef7f5)" } as CSSProperties}>
          <svg viewBox={`0 0 1000 ${visochina}`} preserveAspectRatio="none">
            {chasti(liniya.stoinosti.slice(0, n)).map((c) => (
              <path key={c[0].i} d={patLiniya(c.map((t) => [L.centar(t.i) * 10, Y(t.v)]))} className="viz-liniya" />
            ))}
          </svg>
          {liniya.stoinosti.slice(0, n).map((x, i) =>
            typeof x === "number" && Number.isFinite(x) ? (
              <i key={i} className="viz-vazel" data-gast={gast || undefined} data-kuh={(nezavarshen && i === n - 1) || undefined} style={{ left: `${L.centar(i)}%`, top: Y(x) }} />
            ) : null,
          )}
        </span>
      ) : null}
    </VizPole>
  );
}

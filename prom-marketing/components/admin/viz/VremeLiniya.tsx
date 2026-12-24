import "./viz.css";

import Link from "next/link";
import type { CSSProperties, JSX, ReactNode } from "react";

import { broi, dataKratka, denNomer, denOtNomer, dni, formatirai, MESECI_KRATKI, preDni, type VizFormat } from "@/lib/viz/format";
import { chisto, lineyna, narediVsichki, ogranichi, shirinaTekst, STEPENI } from "@/lib/viz/skala";

import { Podskazka } from "./Podskazka";

/** Дните се подават като „2026-12-24“ или като дата; часът се чете в Europe/Sofia. */
type Den = string | Date;

export type VremeTochka = { data: Den; ime: string; suma: number; href?: string; cvyat?: string; losho?: boolean };
export type VremeLenta = { ime: string; pod?: string; nachalo?: Den | null; srok?: Den | null; href?: string; gotovo?: boolean };

type Obshti = { izvod: string; dnes: Den; ot?: Den; do?: Den; prazno?: string };
export type VremeLiniyaProps =
  | (Obshti & { vid: "tochki"; tochki: VremeTochka[]; format?: VizFormat; cvyat?: string })
  | (Obshti & { vid: "lenti"; lenti: VremeLenta[] });

export function VremeLiniya(props: VremeLiniyaProps): JSX.Element {
  return props.vid === "tochki" ? <Tochki {...props} /> : <Lenti {...props} />;
}

const DNES = "днес";

/** Дати под оста: седмици при къс обхват, първо число на месеца при дълъг. „Днес“ е винаги там. */
function belezi(a: number, b: number, dnes: number): { den: number; tekst: string }[] {
  const out = dnes >= a && dnes <= b ? [{ den: dnes, tekst: DNES }] : [];
  if (b - a <= 50) {
    for (let d = dnes - Math.floor((dnes - a) / 7) * 7; d <= b; d += 7) if (d !== dnes && d >= a) out.push({ den: d, tekst: dataKratka(denOtNomer(d)) });
    return out;
  }
  for (let d = a; d <= b; d++) {
    const [g, m, den] = denOtNomer(d).split("-").map(Number);
    if (den === 1 && d !== dnes) out.push({ den: d, tekst: m === 1 ? `яну ${g}` : MESECI_KRATKI[m - 1] });
  }
  return out;
}

function Os(p: { a: number; b: number; dnes: number; X: (d: number) => number; izvan?: number }): JSX.Element {
  const bs = belezi(p.a, p.b, p.dnes);
  const m = narediVsichki(bs.map((b) => ({ x: p.X(b.den), w: shirinaTekst(b.tekst), vazhnost: b.tekst === DNES ? 2 : 1 })), 1, 12, p.izvan);
  return (
    <div className="viz-vreme-os" aria-hidden>
      {bs.map((b, i) => (
        <span key={b.den} className={m[i].klas} data-dnes={b.tekst === DNES || undefined} style={{ left: `${p.X(b.den)}%`, ...m[i].stil } as CSSProperties}>
          {b.tekst}
        </span>
      ))}
    </div>
  );
}

/* ---------- (а) кръгове по дата, площта е сумата ---------- */
function Tochki(p: Extract<VremeLiniyaProps, { vid: "tochki" }>): JSX.Element {
  const { izvod, format = "evro", cvyat = "var(--viz-neutral, #86a4aa)", prazno = "Няма плащания в този период" } = p;
  const dnes = denNomer(p.dnes) ?? 0;
  const vs = p.tochki.flatMap((t) => {
    const den = denNomer(t.data);
    return den === null ? [] : [{ ...t, den }];
  });
  const a = denNomer(p.ot) ?? Math.min(dnes, ...vs.map((v) => v.den));
  const b = Math.max(a + 7, denNomer(p.do) ?? Math.max(dnes + 7, ...vs.map((v) => v.den)));
  const grupi = new Map<number, typeof vs>();
  for (const v of vs) if (v.den >= a && v.den <= b) grupi.set(v.den, [...(grupi.get(v.den) ?? []), v]);
  const gs = [...grupi.entries()]
    .sort((x, y) => x[0] - y[0])
    .map(([den, t]) => ({ den, t: [...t].sort((x, y) => y.suma - x.suma), suma: t.reduce((s, x) => s + Math.abs(chisto(x.suma)), 0) }));
  if (!gs.length) return <p className="viz-prazno">{prazno}</p>;

  const X = lineyna(a, b, 0, 100);
  const max = Math.max(...gs.map((g) => g.suma));
  const D = (s: number) => Math.round(10 + 30 * Math.sqrt(max > 0 ? s / max : 0));
  const R = D(max) / 2;
  const ime = (g: (typeof gs)[number]) => (g.t.length > 1 ? `${g.t[0].ime} и още ${g.t.length - 1}` : g.t[0].ime);
  const m = narediVsichki(gs.map((g) => ({ x: X(g.den), w: Math.min(150, Math.max(shirinaTekst(ime(g)), shirinaTekst(formatirai(format, g.suma), 17))), vazhnost: g.suma })), 2, 8, R);
  /* Име, по-дълго от мястото си, на тясно е на два реда и етажите стават по-високи. */
  const dalgi = gs.some((g) => shirinaTekst(ime(g)) > 150);
  /* Вторият ред надписи заема място само там, където наистина се ползва. */
  const redove = Object.fromEntries(STEPENI.map((k) => [`--redove-${k}`, Math.max(1, ...m.map((x) => (x.klas.split(" ").includes(`viz-bez-${k}`) ? 0 : Number(x.stil[`--red-${k}`]) + 1)))]));

  return (
    <div className="viz-pole" role={vs.some((v) => v.href) ? "group" : "img"} aria-label={izvod}>
      <div className="viz-vreme-pole" style={{ "--r": `${R}px`, ...redove } as CSSProperties}>
        <div className="viz-vreme" data-dalgi={dalgi || undefined}>
        <i className="viz-vreme-linia" aria-hidden />
        {dnes >= a && dnes <= b ? <i className="viz-dnes" style={{ left: `${X(dnes)}%` }} aria-hidden /> : null}
        {gs.map((g, i) => {
          const losho = g.t.some((t) => t.losho);
          const kray = X(g.den);
          const telo: ReactNode = (
            <>
              <span className={`viz-vreme-etiket ${m[i].klas}`} style={m[i].stil as CSSProperties} data-losho={losho || undefined}>
                <b className="viz-cifra">{formatirai(format, g.suma)}</b>
                <span>{ime(g)}</span>
              </span>
              <i className={`viz-vreme-krak ${m[i].klas}`} style={m[i].stil as CSSProperties} />
              <i className="viz-vreme-krag" style={{ width: D(g.suma), height: D(g.suma), "--c": losho ? "var(--viz-trevoga, #ff7f6b)" : (g.t[0].cvyat ?? cvyat) } as CSSProperties} />
              <Podskazka
                x={kray}
                zaglavie={`${dataKratka(denOtNomer(g.den))}, ${preDni(dnes - g.den)}`}
                redove={g.t.map((t) => ({ ime: t.ime, stoinost: formatirai(format, t.suma) }))}
              />
            </>
          );
          const obshto = { className: "viz-vreme-tochka viz-zona", style: { left: `${kray}%` } };
          return g.t[0].href ? (
            <Link key={g.den} prefetch={false} href={g.t[0].href} {...obshto} className="viz-vreme-tochka viz-zona viz-vrazka" aria-label={`${dataKratka(denOtNomer(g.den))}: ${ime(g)}, ${formatirai(format, g.suma)}`}>
              {telo}
            </Link>
          ) : (
            <span key={g.den} {...obshto}>
              {telo}
            </span>
          );
        })}
        </div>
        <Os a={a} b={b} dnes={dnes} X={X} izvan={R} />
      </div>
    </div>
  );
}

/* ---------- (б) ленти начало–срок около „днес“ ---------- */
function Lenti(p: Extract<VremeLiniyaProps, { vid: "lenti" }>): JSX.Element {
  const { izvod, prazno = "Няма активни проекти" } = p;
  const dnes = denNomer(p.dnes) ?? 0;
  const vs = p.lenti
    .map((l) => ({ ...l, n: denNomer(l.nachalo), s: denNomer(l.srok) }))
    .sort((x, y) => Number(!!x.gotovo) - Number(!!y.gotovo) || (x.s ?? Infinity) - (y.s ?? Infinity) || x.ime.localeCompare(y.ime, "bg"));
  if (!vs.length) return <p className="viz-prazno">{prazno}</p>;
  /* Едно много старо начало или далечен срок да не смачка останалите: най-много 90 дни назад и 120 напред. */
  const krai = vs.flatMap((v) => [v.n, v.s]).filter((x) => x !== null);
  const a = denNomer(p.ot) ?? Math.max(dnes - 90, Math.min(dnes - 7, ...krai) - 2);
  const b = Math.max(a + 14, denNomer(p.do) ?? Math.min(dnes + 120, Math.max(dnes + 14, ...krai) + 3));
  const X0 = lineyna(a, b, 0, 100);
  const X = (d: number) => ogranichi(X0(d), 0, 100);
  const lenta = (ot: number, do_: number, vid: string) =>
    do_ > a && ot < b && do_ >= ot ? (
      <i className="viz-srok" data-vid={vid} data-otrqzano={ot < a || undefined} style={{ left: `${X(ot)}%`, width: `max(3px, ${X(do_) - X(ot)}%)` }} />
    ) : null;

  return (
    <div className="viz-pole" role={vs.some((v) => v.href) ? "group" : "img"} aria-label={izvod}>
      <ul className="viz-srokove">
        {vs.map((v, i) => {
          const ostavat = v.s === null ? null : v.s - dnes;
          const kasni = !v.gotovo && ostavat !== null && ostavat < 0;
          const status = v.gotovo ? "готов" : ostavat === null ? "без срок" : ostavat < 0 ? `закъснява ${dni(-ostavat)}` : ostavat === 0 ? "срокът е днес" : `${ostavat === 1 ? "остава" : "остават"} ${dni(ostavat)}`;
          const n = v.n ?? (v.s === null ? dnes : Math.min(v.s, dnes));
          const telo = (
            <>
              <span className="viz-lenta-ime" title={v.ime}>
                <b>{v.ime}</b>
                {v.pod ? <small>{v.pod}</small> : null}
              </span>
              <span className="viz-srok-pat" aria-hidden>
                <i className="viz-dnes" style={{ left: `${X(dnes)}%` }} />
                {v.gotovo ? (
                  lenta(n, v.s ?? dnes, "gotovo")
                ) : (
                  <>
                    {lenta(n, Math.min(dnes, v.s ?? dnes), "minalo")}
                    {kasni && v.s !== null ? lenta(v.s, dnes, "kasni") : null}
                    {v.s !== null && v.s > dnes ? lenta(Math.max(dnes, n), v.s, "ostava") : null}
                    {v.s !== null && v.s >= a && v.s <= b ? <i className="viz-srok-kraj" data-kasni={kasni || undefined} style={{ left: `${X(v.s)}%` }} /> : null}
                  </>
                )}
              </span>
              <span className="viz-srok-status" data-kasni={kasni || undefined} data-tih={v.gotovo || ostavat === null || undefined} title={v.s === null ? undefined : `Срок: ${dataKratka(denOtNomer(v.s), true)}`}>
                {status}
              </span>
            </>
          );
          return (
            <li key={i}>
              {v.href ? (
                <Link prefetch={false} href={v.href} className="viz-srok-red viz-vrazka">
                  {telo}
                </Link>
              ) : (
                <span className="viz-srok-red">{telo}</span>
              )}
            </li>
          );
        })}
      </ul>
      <div className="viz-srok-red viz-srok-dolu">
        <span />
        <Os a={a} b={b} dnes={dnes} X={X} />
      </div>
    </div>
  );
}

/** Готово изречение за заглавие или aria-label: „7 проекта, 2 закъсняват“. */
export function izvodSrokove(lenti: VremeLenta[], dnesDen: Den, edno = "проект", mnogo = "проекта"): string {
  const dnes = denNomer(dnesDen) ?? 0;
  const aktivni = lenti.filter((l) => !l.gotovo);
  const kasni = aktivni.filter((l) => (denNomer(l.srok) ?? Infinity) < dnes).length;
  const nachalo = broi(aktivni.length, edno, mnogo);
  if (!aktivni.length) return `Няма активни ${mnogo === "проекта" ? "проекти" : mnogo}`;
  return kasni === 0 ? `${nachalo}, ${aktivni.length === 1 ? "" : "всички "}в срок` : `${nachalo}, ${kasni} ${kasni === 1 ? "закъснява" : "закъсняват"}`;
}

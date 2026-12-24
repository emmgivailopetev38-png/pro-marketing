import { ArrowDown, ArrowRight, ArrowUp, Minus } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { chislo } from "@/lib/viz/format";

import { Sguvaemo } from "./Sguvaemo";

/** Секцията не се сметна (провалена заявка или грешка): казва се, вместо да стои нула. */
export const NESMETNATO = "Не можах да сметна това. Презареди страницата.";

export function Nesmetnato({ zaglavie, klas = "" }: { zaglavie: string; klas?: string }) {
  return (
    <section className={`cc-panel p-5 ${klas}`} role="status">
      <h3 className="tbl-h3">{zaglavie}</h3>
      <p className="tbl-prazno">{NESMETNATO}</p>
    </section>
  );
}

/** С `naTelefon` секцията под 720 px е сгъната до един ред с този извод. */
export function Sekcia(p: { id: string; ime: string; deistvie?: ReactNode; naTelefon?: { izvod: string; vnimanie?: string | null }; children: ReactNode }) {
  return (
    <section className="tbl-sekcia" aria-labelledby={`tbl-${p.id}`}>
      <div className="tbl-sekcia-glava">
        <h2 id={`tbl-${p.id}`} className="tbl-h2">{p.ime}</h2>
        {p.deistvie}
      </div>
      {p.naTelefon ? <Sguvaemo {...p.naTelefon}>{p.children}</Sguvaemo> : p.children}
    </section>
  );
}

export function Vrazka({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} prefetch={false} className="tbl-vrazka">
      {children} <ArrowRight size={15} aria-hidden />
    </Link>
  );
}

export type PromyanaVid = { vid: "broi" | "razlika" | "punktove"; stoinost: number | null; nagoreEDobre?: boolean };

/** Промяната спрямо преди: стрелка, знак и цвят. Без база за сравнение стои дума, не нула. */
export function Promyana({ vid, stoinost, nagoreEDobre = true }: PromyanaVid) {
  if (stoinost === null) return <span className="tbl-promyana">без сравнение</span>;
  const n = Math.round(stoinost);
  if (n === 0) return <span className="tbl-promyana"><Minus size={14} aria-hidden /> без промяна</span>;
  const dobre = n > 0 === nagoreEDobre;
  const I = n > 0 ? ArrowUp : ArrowDown;
  const m = vid === "broi" ? "\u00a0%" : vid === "punktove" ? "\u00a0пункта" : "";
  return (
    <span className="tbl-promyana" data-dobre={dobre ? "da" : "ne"}>
      <I size={14} aria-hidden /> {n > 0 ? "+" : ""}{chislo(n)}{m}
    </span>
  );
}

/** Малко число с име: редът под голямата графика. Числата са в тесния шрифт, парите в € са готов текст. */
export function Chislo(p: { ime: string; stoinost: string; pod?: ReactNode; href?: string; ton?: "zlato" | "trevoga"; promyana?: PromyanaVid; title?: string; children?: ReactNode }) {
  const telo = (
    <>
      <span className="tbl-chislo-ime">{p.ime}</span>
      <span className="tbl-chislo-red">
        <b className="viz-cifra" data-ton={p.ton}>{p.stoinost}</b>
        {p.promyana ? <Promyana {...p.promyana} /> : null}
      </span>
      {p.pod ? <small>{p.pod}</small> : null}
      {p.children}
    </>
  );
  return p.href ? <Link href={p.href} prefetch={false} title={p.title} className="tbl-chislo">{telo}</Link> : <div title={p.title} className="tbl-chislo">{telo}</div>;
}

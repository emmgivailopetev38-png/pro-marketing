import "./reka.css";

import Link from "next/link";
import { useId, type CSSProperties, type JSX, type ReactNode } from "react";

import { chislo, evro } from "@/lib/viz/format";
import { cvyat, cvyatNaStapka, narediLenta } from "@/lib/viz/reka";

export type LentaEtap = {
  kluch: string;
  ime: string;
  broi: number;
  /** сума в €; липсва ли, се показва `pod` */
  suma?: number | null;
  pod?: string;
  /** токен или CSS цвят; без него: от вода към златно по реда */
  cvyat?: string;
  href?: string;
};

const VIS = 132, VIS_REZ = 46;

/**
 * Лента по етапи: поток, който изтънява, и под него брой, име и сума. Всеки етап е линк
 * (`href`) или бутон (`naIzbor`, само от клиентски родител). На тясно потокът се пренася
 * на следващ ред като текст, затова нищо не се крие и страницата не се бута.
 */
export function RekaLenta(props: {
  etapi: LentaEtap[];
  /** kluch на избрания етап */
  aktiven?: string | null;
  naIzbor?: (kluch: string) => void;
  /** какво показва лентата, за четец: „Клиенти по етапи“ */
  etiket: string;
  prazno?: string;
  className?: string;
}): JSX.Element {
  const { etapi, aktiven, naIzbor, etiket, prazno = "Още няма нищо в етапите.", className } = props;
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const n = etapi.length;
  if (n === 0) return <p className="viz-prazno">{prazno}</p>;

  const broiki = etapi.map((e) => e.broi);
  const cyala = narediLenta(broiki, 84, VIS / 2), rez = narediLenta(broiki, 28, VIS_REZ / 2);
  const boi = etapi.map((e, i) => (e.cvyat ? cvyat(e.cvyat) : cvyatNaStapka(i, n)));
  const prelivane = (kl: string) => (
    <linearGradient id={`${id}${kl}`} gradientUnits="userSpaceOnUse" x1="0" x2={n * 100}>
      {boi.map((c, i) => (
        <stop key={i} offset={(i + 0.4) / n} style={{ stopColor: c }} />
      ))}
    </linearGradient>
  );
  const telo = (put: string, vis: number, kl: string, poyasi: number[]) => (
    <>
      <g strokeLinejoin="round" vectorEffect="non-scaling-stroke">
        {put ? poyasi.map((w, i) => <path key={w} d={put} vectorEffect="non-scaling-stroke" fill={`var(--dno-${i + 1})`} stroke={`var(--dno-${i + 1})`} strokeWidth={w} />) : null}
      </g>
      <line x1="0" x2={n * 100} y1={vis / 2} y2={vis / 2} vectorEffect="non-scaling-stroke" stroke="var(--viz-os)" strokeWidth="1.5" strokeDasharray="2 7" strokeLinecap="round" />
      {put ? <path d={put} fill={`url(#${id}${kl})`} /> : null}
    </>
  );

  return (
    <div className={`lenta ${className ?? ""}`}>
      <div className="lenta-vatre">
        <svg className="lenta-cyala" viewBox={`0 0 ${n * 100} ${VIS}`} preserveAspectRatio="none" aria-hidden="true" style={{ height: VIS }}>
          <defs>{prelivane("c")}</defs>
          {telo(cyala.put, VIS, "c", [96, 62, 34, 14])}
        </svg>
        <ul className="lenta-etapi" aria-label={etiket} style={{ "--n": n } as CSSProperties}>
          {etapi.map((e, i) => {
            const izbran = aktiven === e.kluch;
            const dolu = typeof e.suma === "number" && Number.isFinite(e.suma) ? evro(e.suma) : e.pod;
            const vatre: ReactNode = (
              <>
                <svg className="lenta-rez" viewBox={`${i * 100} 0 100 ${VIS_REZ}`} preserveAspectRatio="none" aria-hidden="true" style={{ height: VIS_REZ }}>
                  <defs>{prelivane(`r${i}`)}</defs>
                  {telo(rez.put, VIS_REZ, `r${i}`, [36, 24, 14, 6])}
                </svg>
                <span className="lenta-tekst">
                  <b>{chislo(e.broi)}</b>
                  <span>{e.ime}</span>
                  {dolu ? <small>{dolu}</small> : null}
                </span>
              </>
            );
            const obshto = { className: "lenta-etap", "data-nula": e.broi === 0 ? "" : undefined, style: { "--c": boi[i] } as CSSProperties };
            return (
              <li key={e.kluch}>
                {naIzbor ? (
                  <button type="button" {...obshto} aria-pressed={izbran} onClick={() => naIzbor(e.kluch)}>
                    {vatre}
                  </button>
                ) : e.href ? (
                  <Link {...obshto} href={e.href} prefetch={false} aria-current={izbran ? "true" : undefined}>
                    {vatre}
                  </Link>
                ) : (
                  <div {...obshto} aria-current={izbran ? "true" : undefined}>
                    {vatre}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

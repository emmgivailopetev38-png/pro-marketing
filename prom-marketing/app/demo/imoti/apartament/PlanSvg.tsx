import { useId, type ReactNode } from "react";
import type { Pravoagalnik, StaiaId } from "./danni";
import { kvm } from "./format";
import { cvyatOtVid } from "./obshti";
import { GRAFIT, KotaSvg, M, MebelSvg } from "./PlanChasti";
import type { Mebel, Proekt } from "./tipove";
import st from "./interior.module.css";

/* Планът в мащаб, начертан от същия Proekt, от който се строят 3D-то и сметката.
   Единицата в SVG е 1 см (100 на метър), за да са смислени дебелините. Линиите са
   с non-scaling-stroke, текстът е спрямо ширината на изгледа. */

const HARTIA = "#fbfaf7";
const AKCENT = "#275e4c";
// Тези не се виждат в плана: таванни, стенни или твърде малки.
const SKRITI = new Set<Mebel["vid"]>([
  "lampaVisyashta",
  "zakachalka",
  "polica",
  "ogledalo",
]);

type Props = {
  proekt: Proekt;
  zaglavie: string;
  izrez?: Pravoagalnik; // в метри; без него е целият апартамент
  razmeri?: boolean;
  grupaKoti?: "banya" | "vsichki";
  etiketi?: boolean; // „Врата 80 × 200 см“ и т.н. в банята
  nadpisi?: boolean; // имената и площите на стаите
  akcent?: StaiaId | null;
  dekorativno?: boolean;
  className?: string;
};

function granici(p: Proekt): Pravoagalnik {
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const s of p.steni) {
    x0 = Math.min(x0, s.r.x0);
    y0 = Math.min(y0, s.r.y0);
    x1 = Math.max(x1, s.r.x1);
    y1 = Math.max(y1, s.r.y1);
  }
  if (!Number.isFinite(x0)) return { x0: 0, y0: 0, x1: 9.4, y1: 7.4 };
  return { x0, y0, x1, y1 };
}


export function PlanSvg({
  proekt,
  zaglavie,
  izrez,
  razmeri = false,
  grupaKoti = "vsichki",
  etiketi = false,
  nadpisi = true,
  akcent = null,
  dekorativno = false,
  className,
}: Props) {
  const uid = `pl${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const g = granici(proekt);
  const zapas = razmeri && !izrez ? 0.55 : 0.12;
  const r = izrez ?? {
    x0: g.x0 - zapas,
    y0: g.y0 - zapas,
    x1: g.x1 + zapas,
    y1: g.y1 + zapas,
  };
  const vbW = (r.x1 - r.x0) * M;
  const vbH = (r.y1 - r.y0) * M;
  const fs = Math.max(vbW, vbH * 1.2) * 0.033;

  const podVid = proekt.materiali.pod?.vid;
  const banyaVid = proekt.materiali.podBanya?.vid;

  let patDarvo: ReactNode = null;
  if (podVid?.tip === "parket") {
    const dw = podVid.daskaD * M;
    const dh = podVid.daskaSh * M;
    patDarvo = (
      <pattern id={`${uid}d`} patternUnits="userSpaceOnUse" width={dw} height={dh * 2}>
        <rect width={dw} height={dh * 2} fill={podVid.osnova} />
        <rect y={dh} width={dw / 2} height={dh} fill={podVid.svetlo} opacity={0.55} />
        <path d={`M0 0H${dw}M0 ${dh}H${dw}M0 0V${dh}M${dw / 2} ${dh}V${dh * 2}`} stroke={podVid.tamno} strokeOpacity={0.45} strokeWidth={0.9} fill="none" />
      </pattern>
    );
  }
  let patPlochki: ReactNode = null;
  const banyaR = proekt.stai.find((s) => s.id === "banya")?.r;
  if (banyaVid?.tip === "plochka") {
    const pw = banyaVid.sh * M;
    const ph = banyaVid.v * M;
    patPlochki = (
      <pattern id={`${uid}p`} patternUnits="userSpaceOnUse" x={(banyaR?.x0 ?? 0) * M} y={(banyaR?.y0 ?? 0) * M} width={pw} height={ph}>
        <rect width={pw} height={ph} fill={banyaVid.cvyat} />
        <path d={`M0 0H${pw}M0 0V${ph}`} stroke={banyaVid.fuga} strokeWidth={1.6} fill="none" />
      </pattern>
    );
  }
  const podFill = patDarvo ? `url(#${uid}d)` : cvyatOtVid(podVid, "#d8c3a2");
  const banyaFill = patPlochki ? `url(#${uid}p)` : cvyatOtVid(banyaVid, "#d2cec7");

  const mebeli = [...proekt.mebeli]
    .filter((m) => !SKRITI.has(m.vid))
    .sort((a, b) => Number(b.vid === "kilim") - Number(a.vid === "kilim"));
  const koti = razmeri
    ? proekt.koti.filter((k) => grupaKoti === "vsichki" || k.grupa === "banya")
    : [];

  return (
    <svg
      className={`${st.plan} ${className ?? ""}`}
      viewBox={`${r.x0 * M} ${r.y0 * M} ${vbW} ${vbH}`}
      role={dekorativno ? undefined : "img"}
      aria-label={dekorativno ? undefined : zaglavie}
      aria-hidden={dekorativno ? true : undefined}
      preserveAspectRatio="xMidYMid meet"
    >
      <defs>
        {patDarvo}
        {patPlochki}
        <clipPath id={`${uid}c`}>
          <rect x={r.x0 * M} y={r.y0 * M} width={vbW} height={vbH} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${uid}c)`}>
        {proekt.stai.flatMap((s) =>
          s.chasti.map((c, i) => (
            <rect
              key={`${s.id}${i}`}
              x={c.x0 * M}
              y={c.y0 * M}
              width={(c.x1 - c.x0) * M}
              height={(c.y1 - c.y0) * M}
              fill={s.pod === "plochki" ? banyaFill : podFill}
            />
          )),
        )}

        {mebeli.map((m) => (
          <MebelSvg
            key={m.id}
            m={m}
            fill={cvyatOtVid(proekt.materiali[m.mat]?.vid, "#f1efea")}
          />
        ))}

        {proekt.steni.map((s) => (
          <rect key={s.id} x={s.r.x0 * M} y={s.r.y0 * M} width={(s.r.x1 - s.r.x0) * M} height={(s.r.y1 - s.r.y0) * M} fill={GRAFIT} />
        ))}

        {proekt.steni.flatMap((s) =>
          s.otvori.map((o) => {
            const hor = s.os === "h";
            const x = hor ? o.ot * M : s.r.x0 * M;
            const y = hor ? s.r.y0 * M : o.ot * M;
            const w = hor ? (o.do - o.ot) * M : (s.r.x1 - s.r.x0) * M;
            const h = hor ? (s.r.y1 - s.r.y0) * M : (o.do - o.ot) * M;
            return (
              <g key={`${s.id}-${o.id}`}>
                <rect x={x} y={y} width={w} height={h} fill={HARTIA} />
                {o.vid === "prozorec" ? (
                  <path
                    d={
                      hor
                        ? `M${x} ${y + h / 3}H${x + w}M${x} ${y + (2 * h) / 3}H${x + w}`
                        : `M${x + w / 3} ${y}V${y + h}M${x + (2 * w) / 3} ${y}V${y + h}`
                    }
                    stroke={GRAFIT}
                    strokeWidth={1}
                    vectorEffect="non-scaling-stroke"
                  />
                ) : null}
              </g>
            );
          }),
        )}

        {proekt.otvori
          .filter((o) => o.vid !== "prozorec" && o.kam)
          .map((o) => {
            const stena = proekt.steni.find((s) => s.otvori.some((x) => x.id === o.id));
            const staia = proekt.stai.find((s) => s.id === o.kam);
            if (!stena || !staia) return null;
            const hor = o.stena === "h";
            const centar = hor ? (staia.r.y0 + staia.r.y1) / 2 : (staia.r.x0 + staia.r.x1) / 2;
            const strana = centar < o.liniya ? -1 : 1;
            const lice = hor
              ? strana < 0 ? stena.r.y0 : stena.r.y1
              : strana < 0 ? stena.r.x0 : stena.r.x1;
            const panta = o.panta === "krai" ? o.c + o.sh / 2 : o.c - o.sh / 2;
            const drug = o.panta === "krai" ? o.c - o.sh / 2 : o.c + o.sh / 2;
            const P = (os: number, napr: number) =>
              hor ? [os * M, napr * M] : [napr * M, os * M];
            const [hx, hy] = P(panta, lice);
            const [lx, ly] = P(panta, lice + strana * o.sh);
            const [ex, ey] = P(drug, lice);
            const kr = (lx - hx) * (ey - hy) - (ly - hy) * (ex - hx);
            return (
              <path
                key={`vr-${o.id}`}
                d={`M${hx} ${hy}L${lx} ${ly}A${o.sh * M} ${o.sh * M} 0 0 ${kr > 0 ? 1 : 0} ${ex} ${ey}`}
                fill="none"
                stroke={GRAFIT}
                strokeWidth={1}
                strokeOpacity={0.75}
                vectorEffect="non-scaling-stroke"
              />
            );
          })}

        {akcent
          ? proekt.stai
              .filter((s) => s.id === akcent)
              .map((s) => (
                <rect key="akcent" x={s.r.x0 * M} y={s.r.y0 * M} width={(s.r.x1 - s.r.x0) * M} height={(s.r.y1 - s.r.y0) * M} fill="none" stroke={AKCENT} strokeWidth={3} vectorEffect="non-scaling-stroke" />
              ))
          : null}

        {nadpisi
          ? proekt.stai.map((s) => {
              const sh = (s.r.x1 - s.r.x0) * M;
              const f = Math.min(fs, (sh * 0.86) / Math.max(4, s.ime.length * 0.6));
              const cx = ((s.r.x0 + s.r.x1) / 2) * M;
              const cy = ((s.r.y0 + s.r.y1) / 2) * M;
              return (
                <text key={`n-${s.id}`} x={cx} y={cy} textAnchor="middle" className={st.planStaia} fontSize={f}>
                  <tspan x={cx} dy={-f * 0.15}>{s.ime}</tspan>
                  <tspan x={cx} dy={f * 1.15} fontSize={f * 0.82} className={st.planPlosht}>
                    {kvm(s.plosht)}
                  </tspan>
                </text>
              );
            })
          : null}

        {etiketi
          ? proekt.etiketi
              .filter((e) => e.grupa === "banya")
              .map((e) => (
                <text key={e.id} x={e.poz[0] * M} y={e.poz[1] * M} textAnchor="middle" dominantBaseline="central" fontSize={fs * 0.62} className={st.planEtiket}>
                  {e.tekst}
                </text>
              ))
          : null}

        {koti.map((k) => (
          <KotaSvg key={k.id} k={k} fs={fs} cvyat={k.grupa === "banya" ? AKCENT : GRAFIT} />
        ))}
      </g>
    </svg>
  );
}

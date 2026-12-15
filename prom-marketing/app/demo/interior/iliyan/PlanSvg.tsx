import { useId, type ReactNode } from "react";
import { NAVES, VERANDA, type Pravoagalnik, type StaiaId } from "./danni";

import { cvyatOtVid } from "./obshti";
import { GRAFIT, M, MebelSvg } from "./PlanChasti";
import { razpolozhi, type NadpisVid } from "./plan-nadpisi";
import type { Mebel, Proekt } from "./tipove";
import st from "./interior.module.css";

/* Планът в мащаб, начертан от същия Proekt, от който се строят 3D-то и сметката.
   Единицата в SVG е 1 см (100 на метър), за да са смислени дебелините. Линиите са
   с non-scaling-stroke, текстът е спрямо ширината на изгледа. */

const HARTIA = "#fbfaf7";
const KLAS: Record<NadpisVid, string> = {
  staia: st.planStaia,
  plosht: st.planPlosht,
  kota: st.planKota,
  kotaKashta: st.planKota,
  etiket: st.planEtiket,
  dvor: st.planPlosht,
};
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
  izrez?: Pravoagalnik; // в метри; без него е цялата къща с верандата
  razmeri?: boolean;
  grupaKoti?: "banya" | "vsichki";
  etiketi?: boolean; // „Врата 80 × 200 см“ и т.н. в банята
  nadpisi?: boolean; // имената и площите на стаите
  akcent?: StaiaId | null;
  dekorativno?: boolean;
  className?: string;
};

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
  const raz = razpolozhi(proekt, { izrez, razmeri, grupaKoti, etiketi, nadpisi });
  const { vb } = raz;
  const r = { x0: vb.x0 / M, y0: vb.y0 / M, x1: vb.x1 / M, y1: vb.y1 / M };
  const vbW = vb.x1 - vb.x0;
  const vbH = vb.y1 - vb.y0;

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
        <rect x={VERANDA.r.x0 * M} y={VERANDA.r.y0 * M} width={(VERANDA.r.x1 - VERANDA.r.x0) * M} height={(VERANDA.r.y1 - VERANDA.r.y0) * M} fill="#efe5d2" stroke={GRAFIT} strokeOpacity={0.5} strokeWidth={1} vectorEffect="non-scaling-stroke" />
        <rect x={NAVES.r.x0 * M} y={NAVES.r.y0 * M} width={(NAVES.r.x1 - NAVES.r.x0) * M} height={(NAVES.r.y1 - NAVES.r.y0) * M} fill="none" stroke={GRAFIT} strokeOpacity={0.45} strokeDasharray="6 5" strokeWidth={1} vectorEffect="non-scaling-stroke" />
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
                {o.vid === "prozorec" || o.vid === "balkonska" ? (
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
          .filter((o) => (o.vid === "vrata" || o.vid === "vhodna") && o.kam)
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
              .flatMap((s) => s.chasti)
              .map((c, i) => (
                <rect key={`akcent${i}`} x={c.x0 * M} y={c.y0 * M} width={(c.x1 - c.x0) * M} height={(c.y1 - c.y0) * M} fill="none" stroke={AKCENT} strokeWidth={3} vectorEffect="non-scaling-stroke" />
              ))
          : null}

        {raz.linii.map((l) => (
          <path
            key={`l-${l.id}`}
            d={`M${l.a[0]} ${l.a[1]}L${l.b[0]} ${l.b[1]}M${l.a[0] - l.t} ${l.a[1] + l.t}L${l.a[0] + l.t} ${l.a[1] - l.t}M${l.b[0] - l.t} ${l.b[1] + l.t}L${l.b[0] + l.t} ${l.b[1] - l.t}`}
            stroke={l.banya ? AKCENT : GRAFIT}
            strokeWidth={1.3}
            vectorEffect="non-scaling-stroke"
            fill="none"
          />
        ))}
        {raz.nadpisi.map((n) => (
          <text
            key={`t-${n.id}`}
            x={n.x}
            y={n.y}
            fontSize={n.fs}
            textAnchor="middle"
            dominantBaseline="central"
            transform={n.vertikalen ? `rotate(-90 ${n.x} ${n.y})` : undefined}
            fill={n.vid === "kota" || n.vid === "kotaKashta" ? (raz.linii.find((l) => l.id === n.id)?.banya ? AKCENT : GRAFIT) : undefined}
            className={KLAS[n.vid]}
          >
            {n.tekst}
          </text>
        ))}
      </g>
    </svg>
  );
}

import "./reka.css";

import { evro } from "@/lib/viz/format";
import { narediPari, type RekaPari } from "@/lib/viz/reka";

/** Парите за месеца: свой мащаб в евро, свое поле, без връзка с реката. */
export function RekaPariPole({ pari, id }: { pari: RekaPari; id: string }) {
  const p = narediPari(pari, 200, 112);
  const minus = p.sastoyanie === "na-minus";
  const boya = { ostavat: `url(#${id}os)`, razhodi: `url(#${id}rz)`, nedostig: `url(#${id}nd)`, polucheni: "var(--viz-zlato)" };
  const levi: [string, string] = minus ? [evro(p.razhodi), "разходи"] : [evro(p.ostavat), "разлика"];
  const desni: [string, string] = minus ? [evro(p.ostavat), "на минус"] : [evro(p.razhodi), "разходи"];
  return (
    <section className="reka-pari" aria-label={`Пари за ${pari.mesec}`} data-minus={minus || undefined}>
      <h4>Пари за {pari.mesec}</h4>
      <p className="reka-pari-golyamo">{evro(p.polucheni)}</p>
      <p className="reka-pari-nadpis">{pari.nadpis}</p>
      {p.sastoyanie === "prazno" ? (
        <p className="reka-pari-prazno">Още няма записани плащания.</p>
      ) : (
        <>
          <svg viewBox={`0 0 ${p.W} ${p.H}`} preserveAspectRatio="none" aria-hidden="true">
            <defs>
              <linearGradient id={`${id}os`} x1="0" y1="0" x2="0" y2="1">
                <stop offset=".3" style={{ stopColor: "var(--viz-zlato)" }} />
                <stop offset="1" style={{ stopColor: "var(--viz-zlato)", stopOpacity: 0.3 }} />
              </linearGradient>
              <linearGradient id={`${id}rz`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" style={{ stopColor: "var(--viz-zlato)" }} />
                <stop offset=".2" style={{ stopColor: "var(--viz-razhod)" }} />
                <stop offset=".55" style={{ stopColor: "var(--viz-razhod)" }} />
                <stop offset="1" style={{ stopColor: "var(--viz-razhod)", stopOpacity: 0.3 }} />
              </linearGradient>
              <pattern id={`${id}nd`} width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                <rect width="8" height="8" style={{ fill: "var(--viz-trevoga)", opacity: 0.28 }} />
                <rect width="3.5" height="8" style={{ fill: "var(--viz-trevoga)" }} />
              </pattern>
            </defs>
            {p.potoci.map((q) => (
              <path key={q.vid} d={q.put} fill={boya[q.vid]} />
            ))}
            {p.vhod.map((v) => (
              <rect key={v.vid} x={v.x} y="0" width={v.w} height={v.vid === "nedostig" ? 14 : 14.5} fill={boya[v.vid]} />
            ))}
          </svg>
          <div className="reka-pari-dolu">
            <p>
              <b>{levi[0]}</b> {levi[1]}
            </p>
            <p data-minus={minus || undefined}>
              <b>{desni[0]}</b> {desni[1]}
            </p>
          </div>
        </>
      )}
    </section>
  );
}

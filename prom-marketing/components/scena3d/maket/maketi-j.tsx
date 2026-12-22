/* =====================================================================
   Макетите за секциите, част Ж: подаръците, борсата, списъкът.
   ===================================================================== */
import type { Scena } from "../sceni-tip";
import { Cil, G, Kub, Panel, Pat, Pion, Plot, Sfera } from "./chasti";
import { Chovek, Kutiya } from "./hora";
import { Ik, L } from "./uredi";

/* подаръците: пет кутии на една маса, най-голямата се отваря първа */
export const podarak: Scena = {
  pw: 246, pd: 146,
  mk: {
    fw: 305, fh: 223, mx: 1, my: 28,
    sn: [[84, 24, 70, 58, 68], [22, 42, 50, 44, 46], [168, 40, 52, 46, 50], [58, 96, 40, 34, 32], [140, 98, 42, 34, 34]],
  },
  telo: (
    <>
      <Kutiya x={84} y={24} w={70} d={58} h={54} t="a" l="r" c="mk-u1" />
      <Kutiya x={22} y={42} w={50} d={44} h={34} t="n" l="a" c="mk-u2" />
      <Kutiya x={168} y={40} w={52} d={46} h={38} t="m" l="d" c="mk-u3" />
      <Kutiya x={58} y={96} w={40} d={34} h={22} t="d" l="r" c="mk-u4" />
      <Kutiya x={140} y={98} w={42} d={34} h={24} t="n" l="r" c="mk-u5" />
      <Pion x={28} y={122} t="a" /><Pion x={214} y={118} t="d" />
    </>
  ),
};

/* борсата: екранът със свещите, двата шкафа с ботовете работят за него */
const SVESHTI = [[30, 26, 0], [36, 20, 1], [30, 30, 1], [42, 18, 0], [38, 26, 1], [50, 22, 1], [56, 16, 0], [54, 30, 1], [70, 20, 1]] as const;
export const borsa: Scena = {
  pw: 256, pd: 146,
  mk: {
    fw: 314, fh: 227, mx: 1, my: 29,
    sn: [[18, 40, 150, 8, 108], [186, 28, 50, 40, 86], [186, 84, 50, 40, 60]],
  },
  telo: (
    <>
      <Pat x={150} y={92} w={38} d={4} pos="-x" /><Pat x={150} y={60} w={38} d={4} pos="-x" i={2} />
      <Plot x={62} y={36} w={64} d={34} h={5} r={9} t="s" />
      <Kub x={86} y={44} z={5} w={16} d={6} h={18} t="s" />
      <Panel x={94} y={54} z={18} w={156} h={92} g={7} r={7} nak={6} t="d" lice="mk-monitor">
        <span className="mk-ekran-sh mk-svecnik">
          {SVESHTI.map(([o, h, z], k) => <i key={k} className={z ? "mk-sv-z" : "mk-sv-r"} style={{ bottom: `${o - 18}%`, height: `${h}%`, ["--i" as string]: k }} />)}
        </span>
        <i className="mk-blyasak" />
      </Panel>
      {[[28, 84, "AI"], [84, 58, "AI"]].map(([y, h, t]) => (
        <Kub key={y} x={186} y={y as number} w={50} d={40} h={h as number} t="d" pred={<span className="mk-shkaf">{Array.from({ length: h === 84 ? 5 : 3 }, (_, k) => <i key={k}>{k === 0 ? <b>{t}</b> : <u className="mk-diod" style={{ ["--i" as string]: k }} />}</i>)}</span>} gore={<i className="mk-krachka" />} />
      ))}
      <Plot x={40} y={92} w={108} d={34} h={4} r={6} t="n" gore={<i className="mk-klaviatura mk-kl-m" />} />
      <Pion x={22} y={106} t="a" />
    </>
  ),
};

/* списъкът: клипборд с отметки и лупа, която ги минава */
export const spisak: Scena = {
  pw: 236, pd: 146,
  mk: {
    fw: 295, fh: 224, mx: 1, my: 30,
    sn: [[34, 46, 116, 6, 112], [164, 74, 44, 34, 10], [174, 82, 24, 20, 52]],
  },
  telo: (
    <>
      <Plot x={34} y={36} w={116} d={32} h={7} r={9} t="s" />
      <Panel x={92} y={56} z={7} w={108} h={108} g={5} r={7} nak={9} t="d" lice="mk-klipbord">
        <i className="mk-shtipka" />
        <span>
          {[1, 2, 3, 4].map((k) => <u key={k}><i className={`mk-f${k}`}><Ik v="cek" r={9} /></i><L d={76 - (k % 3) * 11} /></u>)}
        </span>
      </Panel>
      <Plot x={162} y={70} w={48} d={40} h={7} r={8} t="n" />
      <Chovek x={186} y={92} z={7} t="a" />
      <G x={74} y={112} c="mk-molivat"><Kub x={-34} y={-3} z={0} w={62} d={6} h={6} t="a" /><Kub x={28} y={-2} z={1} w={8} d={4} h={4} t="n" /></G>
      <Cil x={36} y={96} r={8} h={13} t="n" /><Sfera x={36} y={96} z={9} r={5.5} t="d" />
    </>
  ),
};

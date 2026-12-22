/* =====================================================================
   Макетите за секциите, част Е: срещата, наръчникът, камерите, сцената
   на водещия.
   ===================================================================== */
import type { Scena } from "../sceni-tip";
import { Cil, Et, Kub, Panel, Pat, Pion, Plot } from "./chasti";
import { Chovek, Kniga, Mikrofon, Ramka } from "./hora";
import { Ik, Kal, L, Laptop } from "./uredi";

/* срещата: избираш ден в календара, после се виждате на видео */
export const sreshta: Scena = {
  pw: 250, pd: 146,
  mk: {
    fw: 308, fh: 207, mx: 1, my: 20,
    sn: [[14, 44, 72, 28, 76], [96, 40, 142, 78, 6], [98, 42, 138, 6, 96]],
  },
  telo: (
    <>
      <Pat x={48} y={96} w={50} d={4} /><Pat x={46} y={74} w={4} d={26} pos="y" />
      <Kal x={50} y={66} w={70} h={72} c="mk-den-2" />
      <Laptop x={167} y={40} w={142} h={92}>
        <span className="mk-lenta"><i /><i /><i /></span>
        <span className="mk-obajdane">
          <i className="mk-silueta mk-sil-a" /><i className="mk-silueta mk-sil-b" />
        </span>
        <span className="mk-kopcheta mk-kop-red"><i className="mk-kop mk-kop-m"><Ik v="kamera" r={7} /></i><i className="mk-kop mk-kop-m mk-kop-ne"><Ik v="tel" r={7} /></i></span>
      </Laptop>
      <Pion x={24} y={98} t="a" /><Pion x={34} y={124} />
    </>
  ),
};

/* наръчникът: отворена книга със стъпки и цветни отметки */
export const narachnik: Scena = {
  pw: 246, pd: 146,
  mk: {
    fw: 304, fh: 151, mx: 1, my: -7,
    sn: [[22, 22, 152, 104, 12], [182, 40, 52, 40, 30]],
  },
  telo: (
    <>
      {[[36, "r"], [72, "a"], [136, "m"]].map(([x, t]) => (
        <Plot key={x} x={x as number} y={112} z={8} w={12} d={27} h={1.6} r={2} t={t as "a" | "r" | "m"} />
      ))}
      <Plot x={22} y={24} w={152} d={102} h={3} r={5} t="d" />
      <Kub x={26} y={27} z={3} w={71} d={95} h={8} t="n" pred={<i className="mk-listove" />} gore={<span className="mk-stranica"><b>1</b><L d={86} /><L d={70} /><i className="mk-snimka" /><L d={92} /><L d={60} /></span>} />
      <Kub x={99} y={27} z={3} w={71} d={95} h={8} t="n" pred={<i className="mk-listove" />} strana="mk-listove-s" gore={<span className="mk-stranica"><b>2</b>{[1, 2, 3, 4].map((k) => <u key={k} className={`mk-f${k}`}><Ik v="cek" r={8} /><L d={88 - k * 7} /></u>)}</span>} />
      <Kniga x={182} y={40} w={52} d={42} h={11} t="d" />
      <Kniga x={185} y={42} z={11} w={48} d={39} h={10} t="a" />
      <Kniga x={181} y={41} z={21} w={50} d={40} h={9} t="m" />
      <Pion x={198} y={108} t="a" /><Pion x={220} y={116} />
    </>
  ),
};

/* камерите: камерата гледа касата, AI отбелязва всеки човек */
export const kameri: Scena = {
  pw: 256, pd: 150,
  mk: {
    fw: 315, fh: 230, mx: 1, my: 29,
    sn: [[14, 16, 150, 22, 62], [190, 44, 52, 60, 28], [218, 22, 6, 6, 118], ...[0, 1, 2].map((k): [number, number, number, number, number] => [150 - k * 40, 92, 12, 10, 24])],
  },
  telo: (
    <>
      {/* рафтът със стоката */}
      <Kub x={14} y={16} w={150} d={20} h={62} t="n" pred={<span className="mk-raft">{Array.from({ length: 18 }, (_, k) => <i key={k} />)}</span>} strana="mk-fasada-s" />
      <Kub x={12} y={14} z={62} w={154} d={24} h={3} t="a" />
      {/* погледът на камерата по пода */}
      <i className="mk-pogled" style={{ left: 46, top: 46, width: 170, height: 92 }} />
      {/* касата */}
      <Kub x={190} y={44} w={52} d={60} h={26} t="n" pred={<i className="mk-fasada" />} />
      <Plot x={187} y={41} z={26} w={58} d={66} h={3} r={4} t="d" />
      <Kub x={204} y={56} z={29} w={26} d={24} h={6} t="s" gore={<i className="mk-klaviatura mk-kl-m" />} />
      <Panel x={217} y={56} z={35} w={30} h={21} g={3} r={2} nak={12} t="d" lice="mk-monitor"><span className="mk-ekran-sh mk-kasa"><L d={70} /><L d={46} /><L d={84} c="mk-l-a" /></span></Panel>
      <Pion x={232} y={48} t="a" />
      {/* опашката: рамка около всеки човек */}
      {[0, 1, 2].map((k) => (
        <i key={k} className="mk-g">
          <Pion x={156 - k * 40} y={98} t={k === 1 ? "a" : k ? "m" : "d"} />
          <Ramka x={156 - k * 40} y={102} c={`mk-f${k + 2}`} />
        </i>
      ))}
      {/* камерата на стойка */}
      <Cil x={221} y={25} r={8} h={3} t="d" />
      <Cil x={221} y={25} z={3} r={2.4} h={108} t="s" />
      <i className="mk-g mk-kam" style={{ left: 221, top: 25, transform: "translateZ(108px)" }}>
        <Plot x={-40} y={-9} w={54} d={20} h={18} r={6} t="n" />
        <Plot x={-46} y={-11} z={18} w={62} d={24} h={2.6} r={5} t="a" />
        <Panel x={-24} y={13} z={1} w={17} h={16} g={3} r={8} t="d" lice="mk-obektiv" />
      </i>
      <Et x={116} y={98} z={42} linia={14} t="ai" c="mk-f5">AI вижда</Et>
    </>
  ),
};

/* водещият: сцената с микрофона, екранът зад него и публиката */
export const lichnost: Scena = {
  pw: 246, pd: 150,
  mk: {
    fw: 306, fh: 232, mx: 1, my: 31,
    sn: [[40, 26, 166, 6, 112], [52, 46, 142, 54, 10], [84, 62, 24, 20, 56], [136, 76, 12, 12, 58]],
  },
  telo: (
    <>
      <Kub x={50} y={26} w={6} d={6} h={18} t="s" /><Kub x={190} y={26} w={6} d={6} h={18} t="s" />
      <Panel x={123} y={34} z={16} w={164} h={96} g={7} r={6} nak={3} t="d" lice="mk-monitor">
        <span className="mk-ekran-sh mk-prezent">
          <span><b>AI</b><L d={80} /><L d={58} /></span>
          <span className="mk-stalb-r">{[34, 52, 74, 96].map((h) => <i key={h} style={{ height: `${h}%` }} />)}</span>
        </span>
        <i className="mk-blyasak" />
      </Panel>
      <Plot x={48} y={44} w={150} d={56} h={5} r={12} t="s" />
      <Plot x={54} y={49} z={5} w={138} d={46} h={6} r={10} t="n" />
      <Chovek x={118} y={74} z={11} t="a" c="mk-chovek-g" />
      <Mikrofon x={150} y={82} z={11} h={42} />
      {[34, 62, 90, 118, 146, 174, 202].map((x, k) => <Pion key={x} x={x} y={k % 2 ? 132 : 122} t={(["n", "m", "a", "n", "d", "m", "n"] as const)[k]} />)}
    </>
  ),
};

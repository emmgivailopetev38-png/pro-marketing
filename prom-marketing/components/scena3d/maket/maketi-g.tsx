/* =====================================================================
   Макетите за секциите, част Г: отзивът, видеото, сметката, клиентите.
   ===================================================================== */
import type { Scena } from "../sceni-tip";
import { Kub, Panel, Pat, Pion, Plot } from "./chasti";
import { Chovek, Darvo, Moneti } from "./hora";
import { Ik, L, Lik } from "./uredi";

/* отзивът: човекът говори, думите му застават в балон до него */
export const otziv: Scena = {
  pw: 236, pd: 140,
  mk: {
    fw: 293, fh: 181, mx: 1, my: 10,
    sn: [[24, 62, 56, 44, 8], [40, 74, 24, 20, 52], [92, 66, 122, 6, 88], [172, 112, 56, 6, 38, "mk-s4"]],
  },
  telo: (
    <>
      <Plot x={24} y={62} w={56} d={44} h={8} r={9} t="n" />
      <Chovek x={52} y={86} z={8} t="a" />
      <Plot x={92} y={54} w={122} d={26} h={6} r={7} t="s" />
      <Panel x={153} y={70} z={6} w={118} h={84} g={8} r={12} nak={6} t="n" lice="mk-citat">
        <b>„</b>
        <span><L d={96} /><L d={88} /><L d={62} /></span>
        <small><Lik /><i>Клиент</i></small>
      </Panel>
      <Panel x={200} y={118} w={56} h={34} g={7} r={9} nak={8} t="a" lice="mk-citat-m" c="mk-u4"><L d={90} /><L d={64} /></Panel>
      <Pion x={104} y={118} t="m" /><Pion x={124} y={110} />
    </>
  ),
};

/* видеото: голям екран с плейър, под него лента с клипове */
export const video: Scena = {
  pw: 240, pd: 146,
  mk: {
    fw: 299, fh: 216, mx: 1, my: 25,
    sn: [[50, 38, 140, 8, 104], [18, 90, 204, 40, 8], ...[0, 1, 2, 3].map((k): [number, number, number, number, number] => [27 + k * 48, 108, 40, 5, 36])],
  },
  telo: (
    <>
      <Plot x={84} y={30} w={72} d={30} h={5} r={9} t="s" />
      <Kub x={112} y={38} z={5} w={16} d={6} h={16} t="s" />
      <Panel x={120} y={48} z={17} w={144} h={88} g={7} r={8} nak={5} t="d" lice="mk-monitor">
        <span className="mk-ekran-sh mk-video mk-kino">
          <i className="mk-silueta" />
          <i className="mk-pusni"><Ik v="play" r={13} /></i>
          <span><L d={46} /><i className="mk-napredak mk-napr-a" /></span>
        </span>
        <i className="mk-blyasak" />
      </Panel>
      <Plot x={18} y={90} w={204} d={40} h={8} r={9} t="n" />
      {[0, 1, 2, 3].map((k) => (
        <Panel key={k} x={47 + k * 48} y={112} z={8} w={40} h={29} g={4} r={4} nak={16} t={k === 1 ? "a" : "n"} lice="mk-klip" c={k === 1 ? "mk-klip-n" : undefined}>
          <span className={`mk-snimka mk-kadar-${k}`} /><i><Ik v="play" r={7} /></i>
        </Panel>
      ))}
    </>
  ),
};

/* сметката: калкулатор, лентата с числата и четири стълба с монети */
const KLAVISHI = ["7", "8", "9", "÷", "4", "5", "6", "×", "1", "2", "3", "−", "0", ",", "=", "+"];
export const smetka: Scena = {
  pw: 246, pd: 146,
  mk: {
    fw: 304, fh: 181, mx: 1, my: 8,
    sn: [[18, 20, 92, 112, 14], [126, 48, 104, 34, 8], ...[14, 28, 44, 62].map((h, k): [number, number, number, number, number, string] => [132 + k * 25, 56, 18, 18, h, `mk-s${k + 1}`]), [134, 104, 20, 20, 16], [164, 104, 20, 20, 30], [194, 104, 20, 20, 46]],
  },
  telo: (
    <>
      <Plot
        x={18} y={20} w={92} d={112} h={13} r={11} t="d"
        gore={
          <span className="mk-kalk">
            <span className="mk-kalk-e"><L d={34} /><b>=</b><L d={52} c="mk-l-a" /></span>
            {KLAVISHI.map((k) => <i key={k} className={k === "=" ? "mk-kl-r" : "÷×−+".includes(k) ? "mk-kl-z" : undefined}>{k}</i>)}
          </span>
        }
      />
      <Plot x={126} y={48} w={104} d={34} h={8} r={7} t="n" />
      {[14, 28, 44, 62].map((h, k) => (
        <Kub key={h} x={132 + k * 25} y={56} z={8} w={18} d={18} h={h} t={k === 3 ? "a" : k === 2 ? "a" : "m"} c={`mk-u${k + 1}`} pred={<i className="mk-stakla" />} />
      ))}
      <Moneti x={144} y={114} n={3} /><Moneti x={174} y={114} n={6} c="mk-u4" /><Moneti x={204} y={114} n={10} c="mk-u5" />
    </>
  ),
};

/* клиентите: една улица с четири различни фирми */
const Vitrina = ({ v }: { v: string }) => <span className="mk-vitrina"><b>{v}</b><i /></span>;
export const klienti: Scena = {
  pw: 330, pd: 150,
  mk: {
    fw: 384, fh: 225, mx: 1, my: 20,
    sn: [[18, 26, 66, 50, 46], [98, 20, 58, 56, 96], [170, 26, 72, 50, 44], [256, 24, 58, 52, 66], [60, 112, 34, 16, 13]],
  },
  telo: (
    <>
      <Plot x={8} y={14} w={314} d={76} h={3} r={6} t="s" />
      <i className="mk-platno" style={{ left: 0, top: 98, width: 330, height: 40 }} />
      {/* магазин с тента */}
      <Kub x={18} y={26} z={3} w={66} d={50} h={42} t="n" pred={<Vitrina v="Магазин" />} strana="mk-fasada-s" />
      <Kub x={16} y={24} z={45} w={70} d={54} h={4} t="a" />
      <Panel x={51} y={88} z={22} w={68} h={13} g={2} r={2} nak={58} t="a" lice="mk-tenta" />
      {/* хотел */}
      <Kub x={98} y={20} z={3} w={58} d={56} h={86} t="m" pred={<span className="mk-hotel"><b>Хотел</b><i /></span>} strana="mk-prozorci-s" />
      <Kub x={96} y={18} z={89} w={62} d={60} h={4} t="n" />
      <Kub x={106} y={28} z={93} w={18} d={16} h={9} t="s" />
      {/* сервиз с две врати */}
      <Kub x={170} y={26} z={3} w={72} d={50} h={38} t="n" pred={<span className="mk-serviz"><b>Сервиз</b><i /><i /></span>} strana="mk-fasada-s" />
      <Kub x={168} y={24} z={41} w={76} d={54} h={5} t="d" />
      {/* кабинет */}
      <Kub x={256} y={24} z={3} w={58} d={52} h={60} t="n" pred={<span className="mk-kabinet"><b>Кабинет</b><i /><i /><i /><u /></span>} strana="mk-prozorci-s" />
      <Kub x={254} y={22} z={63} w={62} d={56} h={4} t="a" />
      <Kub x={276} y={44} z={67} w={18} d={6} h={6} t="a" /><Kub x={282} y={44} z={67} w={6} d={6} h={18} t="a" />
      {/* колата по улицата */}
      <i className="mk-g mk-kola">
        <Plot x={60} y={110} z={3} w={36} d={17} h={7} r={5} t="r" /><Plot x={67} y={112} z={10} w={20} d={13} h={6} r={4} t="d" />
      </i>
      <Pat x={10} y={92} w={310} d={3} />
      <Darvo x={91} y={84} r={7} /><Darvo x={163} y={84} r={7} /><Darvo x={249} y={84} r={7} />
      <Pion x={128} y={86} z={3} t="a" /><Pion x={34} y={96} t="d" /><Pion x={222} y={94} t="m" /><Pion x={296} y={86} z={3} t="a" />
    </>
  ),
};

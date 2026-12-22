/* =====================================================================
   Макетите за секциите, част Д: мрежите, резултатът, обучението,
   ваучерът, партньорите.
   ===================================================================== */
import type { Scena } from "../sceni-tip";
import { Cil, Et, Kub, Panel, Pat, Pion, Plot } from "./chasti";
import { Chovek, Masa } from "./hora";
import { Ik, L, Lik, Telefon } from "./uredi";

/* мрежите: един профил, публикацията излиза в четири канала */
const KANALI = [
  { x: 38, y: 52, v: "kamera", k: "mk-kan-ig" },
  { x: 38, y: 112, v: "play", k: "mk-kan-yt" },
  { x: 208, y: 52, v: "chat", k: "mk-kan-msg" },
  { x: 208, y: 112, v: "globus", k: "mk-kan-web" },
] as const;
export const mrezhi: Scena = {
  pw: 246, pd: 146,
  mk: {
    fw: 304, fh: 235, mx: 1, my: 34,
    sn: [[92, 74, 62, 12, 142], ...KANALI.map((k): [number, number, number, number, number] => [k.x - 24, k.y - 22, 48, 32, 6]), ...KANALI.map((k, i): [number, number, number, number, number, string] => [k.x - 16, k.y - 6, 32, 6, 34, `mk-s${i + 2}`])],
  },
  telo: (
    <>
      {KANALI.map((k, i) => (
        <Pat key={k.v} x={i < 2 ? 62 : 146} y={k.y - 8} w={38} d={4} pos={i < 2 ? "-x" : "x"} i={i} />
      ))}
      {KANALI.map((k, i) => (
        <i key={k.v} className="mk-g">
          <Plot x={k.x - 24} y={k.y - 22} w={48} d={32} h={6} r={8} t="n" />
          <Panel x={k.x} y={k.y} z={6} w={32} h={32} g={8} r={8} nak={10} t="a" lice={k.k} c={`mk-u${i + 2}`}><Ik v={k.v} r={17} /></Panel>
        </i>
      ))}
      <Telefon x={123} y={86} w={78} h={142}>
        <span className="mk-glava"><Lik /><b>Профил</b></span>
        <span className="mk-feed">
          <span><i className="mk-snimka" /><i className="mk-post-r"><Ik v="sarce" r={9} /><Ik v="chat" r={9} /></i><L d={82} /></span>
          <span><i className="mk-snimka mk-kadar-1" /><i className="mk-post-r"><Ik v="sarce" r={9} /><Ik v="chat" r={9} /></i><L d={66} /></span>
        </span>
      </Telefon>
    </>
  ),
};

/* резултатът: таблото с кривата нагоре и купата на постамент */
export const uspeh: Scena = {
  pw: 246, pd: 146,
  mk: {
    fw: 304, fh: 214, mx: 1, my: 24,
    sn: [[24, 52, 142, 6, 104], [176, 70, 52, 48, 34], [190, 84, 26, 18, 84]],
  },
  telo: (
    <>
      <Plot x={22} y={40} w={146} d={30} h={7} r={9} t="s" />
      <Panel x={95} y={60} z={7} w={140} h={96} g={7} r={8} nak={6} t="n" lice="mk-grafika">
        <small>Резултат</small>
        <span>
          {[24, 34, 30, 48, 62, 84].map((h, k) => <i key={k} className="mk-rast" style={{ height: `${h}%`, ["--i" as string]: k }} />)}
          <svg viewBox="0 0 120 60" preserveAspectRatio="none"><path className="mk-tr-l mk-krivata" d="M4 48C22 44 30 40 42 41S64 30 76 25 98 12 116 5" /></svg>
        </span>
      </Panel>
      <Kub x={176} y={70} w={52} d={48} h={9} t="n" />
      <Kub x={182} y={75} z={9} w={40} d={38} h={26} t="d" pred={<i className="mk-tabelka" />} />
      <Cil x={202} y={95} z={35} r={11} h={4} t="d" />
      <Cil x={202} y={95} z={39} r={3} h={12} t="a" />
      <i className="mk-g mk-a" style={{ left: 202, top: 95, transform: "translateZ(50px)" }}><b className="mk-kupa"><i /></b></i>
      <Pion x={30} y={104} t="a" /><Pion x={50} y={114} /><Pion x={70} y={102} t="m" />
    </>
  ),
};

/* обучението: дъската с урока, водещият до нея, хората на чиновете */
export const obuchenie: Scena = {
  pw: 246, pd: 158,
  mk: {
    fw: 309, fh: 222, mx: 2, my: 24,
    sn: [[62, 30, 160, 6, 104], [28, 40, 24, 20, 52], ...[0, 1, 2].map((k): [number, number, number, number, number] => [58 + k * 60, 98, 48, 26, 22])],
  },
  telo: (
    <>
      <Plot x={62} y={22} w={160} d={26} h={6} r={7} t="s" />
      <Panel x={142} y={38} z={6} w={156} h={96} g={7} r={7} nak={5} t="d" lice="mk-daska">
        <span className="mk-daska-l"><b>Урок</b><i className="mk-f1"><Ik v="cek" r={9} /><L d={84} /></i><i className="mk-f2"><Ik v="cek" r={9} /><L d={68} /></i><i className="mk-f3"><Ik v="cek" r={9} /><L d={76} /></i></span>
        <span className="mk-snimka mk-daska-v"><i className="mk-pusni"><Ik v="play" r={11} /></i></span>
      </Panel>
      <Chovek x={38} y={52} t="a" />
      {[0, 1, 2].map((k) => (
        <i key={k} className="mk-g">
          <Masa x={58 + k * 60} y={98} w={48} d={26} h={22} />
          <Plot x={70 + k * 60} y={103} z={22} w={24} d={15} h={1.6} r={2} t="s" />
          <Panel x={82 + k * 60} y={104} z={23} w={24} h={16} g={2} r={2} nak={16} t="d" lice="mk-monitor"><i className="mk-ekr-grab" /></Panel>
          <Pion x={82 + k * 60} y={140} t={k === 1 ? "a" : k ? "m" : "n"} />
        </i>
      ))}
    </>
  ),
};

/* ваучерът: перфорираният талон отпред, сертификатът в рамка отзад */
export const vaucher: Scena = {
  pw: 246, pd: 146,
  mk: {
    fw: 304, fh: 199, mx: 1, my: 16,
    sn: [[110, 44, 118, 6, 100], [20, 86, 140, 6, 62]],
  },
  telo: (
    <>
      <Plot x={112} y={34} w={114} d={28} h={6} r={8} t="s" />
      <Panel x={169} y={52} z={6} w={118} h={92} g={7} r={5} nak={8} t="d" lice="mk-ramkata">
        <span className="mk-sert"><small>Сертификат</small><L d={70} /><L d={86} /><L d={54} /><i className="mk-pechat"><Ik v="cek" r={12} /></i></span>
      </Panel>
      <Plot x={18} y={78} w={146} d={30} h={6} r={8} t="n" />
      <Panel x={91} y={98} z={6} w={138} h={60} g={5} r={7} nak={12} t="a" lice="mk-talon" c="mk-u2">
        <span><b>Ваучер</b><small>за обучение</small></span><i /><u><L d={90} /><L d={70} /><L d={82} /></u>
      </Panel>
      <Pion x={186} y={112} t="a" /><Pion x={206} y={120} />
    </>
  ),
};

/* партньорите: двама на една маса, договорът е между тях */
export const partnyor: Scena = {
  pw: 246, pd: 140,
  mk: {
    fw: 302, fh: 164, mx: 1, my: 1,
    sn: [[50, 42, 146, 62, 30], [16, 62, 24, 20, 54], [206, 62, 24, 20, 54]],
  },
  telo: (
    <>
      <i className="mk-kilim" style={{ left: 34, top: 28, width: 178, height: 92 }} />
      <Chovek x={28} y={76} t="a" />
      <Masa x={50} y={42} w={146} d={62} h={30} />
      <Plot
        x={92} y={50} z={30} w={62} d={46} h={2} r={2} t="n"
        gore={<span className="mk-dogovor"><b>Договор</b><L d={92} /><L d={80} /><L d={88} /><i><svg viewBox="0 0 40 14"><path className="mk-podpis" d="M2 10c4-9 7-9 7-3s4 4 6-1 4-3 4 1 5 2 7-2 6 0 11-2" /></svg><svg viewBox="0 0 40 14"><path className="mk-podpis mk-podpis-2" d="M2 8c3-6 8-5 7 0s6 3 8-3 5 6 8 2 6-2 12-3" /></svg></i></span>}
      />
      <Kub x={156} y={60} z={30} w={22} d={2.6} h={2.6} t="d" c="mk-himikal" />
      <Cil x={72} y={62} z={30} r={5} h={8} t="n" /><Cil x={176} y={88} z={30} r={5} h={8} t="a" />
      <Chovek x={218} y={76} t="d" />
      <Et x={166} y={56} z={32} linia={26} t="ok" c="mk-f6"><Ik v="cek" r={9} />Договорено</Et>
    </>
  ),
};

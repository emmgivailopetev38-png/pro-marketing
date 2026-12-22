/* =====================================================================
   Макетите, част В: процесът, експертът, въпросите, обаждането, нивата.
   ===================================================================== */
import { Fragment } from "react";
import type { Scena } from "../sceni-tip";
import { Et, G, Kub, Panel, Pat, Pion, Plot, Sfera, Tabela } from "./chasti";
import { Ik, Kal, Kontakt, L, Lik, Telefon } from "./uredi";

/* процесът: запитване → AI агент → CRM → среща, четири спирки по един път */
const SPIRKI = [
  { x: 50, ime: "Запитване" },
  { x: 156, ime: "AI агент" },
  { x: 262, ime: "CRM" },
  { x: 368, ime: "Среща" },
];
export const protses: Scena = {
  pw: 420, pd: 118,
  mk: {
    fw: 457, fh: 223, mx: -1, my: 19,
    sn: [...SPIRKI.map((s): [number, number, number, number, number] => [s.x - 36, 18, 72, 50, 8]), [28, 40, 42, 8, 84], [138, 28, 36, 30, 44], [232, 42, 60, 5, 58], [336, 42, 62, 5, 62]],
  },
  telo: (
    <>
      <Pat x={50} y={82} w={320} d={5} />
      {SPIRKI.map((s, i) => (
        <Fragment key={s.ime}>
          <Pat x={s.x - 2} y={66} w={5} d={18} pos={i ? "-y" : "y"} i={i} />
          <Plot x={s.x - 36} y={18} w={72} d={50} h={8} r={9} t="n" />
          <Tabela x={s.x} y={106} w={66} t={i === 1 ? "a" : "n"}>{s.ime}</Tabela>
        </Fragment>
      ))}
      <Telefon x={50} y={52} z={8} w={46} h={78} dok={false}>
        <span className="mk-b mk-b-in mk-f1"><L d={90} /></span>
        <span className="mk-b mk-b-out mk-f2"><L d={90} /></span>
      </Telefon>
      <Plot x={136} y={26} z={8} w={40} d={34} h={6} r={6} t="s" gore={<i className="mk-krachka" />} />
      <Plot x={141} y={30} z={14} w={30} d={26} h={12} r={5} t="d" />
      <Sfera x={156} y={43} z={30} r={15} t="a" c="mk-dishi" />
      <Panel x={262} y={50} z={8} w={64} h={52} g={5} r={5} nak={8} t="n" lice="mk-minikrm">
        {[3, 2, 2].map((n, k) => <span key={k}>{Array.from({ length: n }, (_, j) => <i key={j} className={k === 2 && j === 0 ? "mk-f3" : undefined} />)}</span>)}
      </Panel>
      <Kal x={368} y={50} z={8} w={60} h={50} c="mk-den-5" />
      <G z={0} c="mk-paket"><Panel x={368} y={88} z={2} w={26} h={18} g={5} r={5} t="a" lice="mk-oblak"><Ik v="chat" r={11} /></Panel></G>
    </>
  ),
};

/* експертът: сградата се вдига етаж по етаж, AI агентите са най-горе */
const ETAJI = ["Маркетинг", "Реклами", "Имейли", "CRM", "AI агенти"];
const EV = 22;
export const ekspert: Scena = {
  pw: 228, pd: 156,
  mk: {
    fw: 291, fh: 223, mx: 2, my: 27,
    sn: [[24, 28, 104, 92, 56], [40, 40, 70, 60, 96]],
  },
  telo: (
    <>
      <Plot x={16} y={20} w={120} d={108} h={3} r={8} t="s" />
      {ETAJI.map((ime, i) => {
        const w = 104 - i * 13;
        const d = 92 - i * 12;
        const vrah = i === 4;
        return (
          <G key={ime} z={3 + i * EV} c={`mk-u${i + 1}`}>
            <Kub x={76 - w / 2} y={74 - d / 2} w={w} d={d} h={EV - 3} t={vrah ? "a" : i % 2 ? "n" : "m"} pred={<i className="mk-fasada" />} strana="mk-fasada-s" />
            <Kub x={76 - w / 2 - 2} y={74 - d / 2 - 2} z={EV - 3} w={w + 4} d={d + 4} h={3} t={vrah ? "d" : "n"} />
          </G>
        );
      })}
      {ETAJI.map((ime, i) => (
        <Fragment key={ime}>
          <b className={`mk-vodesht mk-f${i + 1}`} style={{ left: 126 - i * 6.5, top: 74, width: 44 + i * 6.5, transform: `translateZ(${12 + i * EV}px)` }} />
          <Et x={190} y={74} z={4 + i * EV} t={i === 4 ? "ai" : undefined} c={`mk-tesen mk-f${i + 1}`}>{ime}</Et>
        </Fragment>
      ))}
      <Pion x={22} y={140} /><Pion x={150} y={136} t="m" /><Pion x={166} y={144} t="a" />
      <Sfera x={76} y={74} z={3 + 5 * EV} r={9} t="a" c="mk-dishi" />
    </>
  ),
};

/* въпросите: въпросът стои изправен, отговорът излиза пред него */
export const vapros: Scena = {
  pw: 200, pd: 146,
  mk: {
    fw: 262, fh: 209, mx: 2, my: 26,
    sn: [[22, 34, 100, 36, 8], [28, 50, 88, 6, 96], [82, 88, 100, 34, 8], [88, 104, 88, 6, 54, "mk-s3"]],
  },
  telo: (
    <>
      <Plot x={22} y={34} w={100} d={36} h={8} r={8} t="n" />
      <Panel x={72} y={56} z={8} w={88} h={96} g={8} r={12} nak={8} t="n" lice="mk-vapros"><b>?</b><L d={84} /><L d={56} /></Panel>
      <Plot x={82} y={88} w={100} d={34} h={8} r={8} t="s" />
      <Panel x={132} y={110} z={8} w={88} h={54} g={8} r={10} nak={8} t="a" lice="mk-otgovor" c="mk-u3">
        <span><L d={92} /><L d={78} /><L d={60} /></span><i><Ik v="cek" r={16} /></i>
      </Panel>
      <Pion x={34} y={112} /><Pion x={56} y={122} t="m" />
    </>
  ),
};

/* формата: оставяш контакт → картонът лети → телефонът ти звъни */
export const obratno: Scena = {
  pw: 232, pd: 146,
  mk: {
    fw: 303, fh: 221, mx: 7, my: 29,
    sn: [[16, 36, 92, 34, 7], [22, 52, 80, 6, 108], [158, 66, 56, 10, 108]],
  },
  telo: (
    <>
      <Pat x={108} y={78} w={60} d={4} />
      <i className="mk-krag mk-krag-k" style={{ left: 184, top: 76 }} />
      <Plot x={16} y={36} w={92} d={34} h={7} r={8} t="n" />
      <Panel x={62} y={58} z={7} w={80} h={104} g={6} r={7} nak={8} t="n" lice="mk-formata">
        <small>Име</small><i className="mk-vhod mk-vh-1" /><small>Телефон</small><i className="mk-vhod mk-vh-2" /><i className="mk-buton">Обади ми се</i>
      </Panel>
      <G c="mk-leti mk-leti-k"><Panel x={150} y={92} z={34} w={48} h={25} g={4} r={5} t="n" lice="mk-kont-l"><Kontakt /></Panel></G>
      <Telefon x={184} y={80} w={66} h={122} c="mk-zvani mk-zvani-k">
        <span className="mk-razg"><Lik c="mk-lik-g" /><b>Звъним ти</b><span className="mk-kopcheta"><i className="mk-kop mk-kop-ne"><Ik v="tel" r={10} /></i><i className="mk-kop mk-kop-da"><Ik v="tel" r={10} /></i></span></span>
      </Telefon>
    </>
  ),
};

/* нивата: стълбище с три площадки; човекът се качва до готовата система */
export const niva: Scena = {
  pw: 236, pd: 138,
  mk: {
    fw: 292, fh: 179, mx: 1, my: 10,
    sn: [[12, 24, 60, 62, 14], [86, 24, 60, 62, 40], [160, 24, 64, 62, 66], [172, 32, 40, 34, 100]],
  },
  telo: (
    <>
      <Kub x={12} y={24} w={60} d={62} h={14} t="m" />
      <Kub x={86} y={24} w={60} d={62} h={40} t="n" pred={<i className="mk-fasada" />} />
      <Kub x={160} y={24} w={64} d={62} h={66} t="a" pred={<i className="mk-fasada" />} strana="mk-fasada-s" />
      {[0, 1, 2].map((k) => <Fragment key={k}>
        <Kub x={72 + k * 4.67} y={48} w={4.67} d={30} h={20.5 + k * 6.5} t="s" />
        <Kub x={146 + k * 4.67} y={48} w={4.67} d={30} h={46.5 + k * 6.5} t="s" />
      </Fragment>)}
      <Panel x={34} y={44} z={14} w={30} h={24} g={4} r={3} nak={10} t="n" lice="mk-kniga"><L d={84} /><L d={60} /><L d={74} /></Panel>
      <Pion x={104} y={40} z={40} t="d" /><Pion x={118} y={44} z={40} t="m" />
      <Kub x={178} y={30} z={66} w={36} d={26} h={22} t="n" pred={<i className="mk-vrata" />} /><Kub x={175} y={27} z={88} w={42} d={32} h={3} t="d" />
      <Pion x={186} y={74} z={66} t="r" c="mk-kachva" />
      <Tabela x={42} y={116} w={62}>Учиш се</Tabela>
      <Tabela x={116} y={116} w={62}>С ментор</Tabela>
      <Tabela x={192} y={116} w={68} t="a">Ние строим</Tabela>
    </>
  ),
};

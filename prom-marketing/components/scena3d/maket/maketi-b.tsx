/* =====================================================================
   Макетите, част Б: интеграции, квалификация, съдържание, маркетинг, сайт.
   ===================================================================== */
import type { Scena } from "../sceni-tip";
import { Cil, Et, G, Kub, Panel, Pat, Pion, Plot, Sfera, Tabela } from "./chasti";
import { Ik, Kontakt, L, Monitor, Plik } from "./uredi";

/* интеграции: четирите системи са вързани към AI чипа в средата */
export const integracii: Scena = {
  pw: 224, pd: 170,
  mk: {
    fw: 293, fh: 176, mx: 2, my: 1,
    sn: [[84, 58, 56, 48, 20], [10, 14, 58, 40, 8], [156, 14, 58, 40, 8], [10, 108, 58, 40, 8], [156, 108, 58, 40, 8], [18, 40, 42, 4, 40], [164, 40, 42, 4, 40], [20, 118, 36, 16, 34], [164, 118, 42, 16, 38]],
  },
  telo: (
    <>
      <Pat x={66} y={36} w={48} d={4} i={0} /><Pat x={110} y={36} w={4} d={24} pos="y" i={0} />
      <Pat x={122} y={36} w={36} d={4} pos="-x" i={1} /><Pat x={122} y={36} w={4} d={24} pos="y" i={1} />
      <Pat x={66} y={126} w={48} d={4} i={2} /><Pat x={110} y={104} w={4} d={24} pos="-y" i={2} />
      <Pat x={122} y={126} w={36} d={4} pos="-x" i={3} /><Pat x={122} y={104} w={4} d={24} pos="-y" i={3} />
      {/* CRM: мини табло */}
      <Plot x={10} y={14} w={58} d={40} h={6} r={6} t="n" />
      <Panel x={39} y={42} z={6} w={46} h={36} g={4} r={4} nak={8} t="n" lice="mk-minikrm">
        {[2, 3, 1].map((n, k) => <span key={k}>{Array.from({ length: n }, (_, j) => <i key={j} />)}</span>)}
      </Panel>
      {/* сайт: мини прозорец */}
      <Plot x={156} y={14} w={58} d={40} h={6} r={6} t="n" />
      <Panel x={185} y={42} z={6} w={48} h={36} g={4} r={4} nak={8} t="n" lice="mk-minisait">
        <span className="mk-lenta"><i /><i /><i /></span><i className="mk-ms-geroy" /><L d={70} /><L d={48} />
      </Panel>
      {/* AI чипът */}
      <Plot x={82} y={56} w={60} d={52} h={5} r={6} t="s" gore={<i className="mk-krachka" />} />
      <Plot x={88} y={62} z={5} w={48} d={40} h={14} r={6} t="d" gore={<b className="mk-gore-ai mk-gore-g">AI</b>} />
      {/* поща */}
      <Plot x={10} y={108} w={58} d={40} h={6} r={6} t="n" />
      <Panel x={39} y={132} z={6} w={42} h={29} g={5} r={3} nak={8} t="n" lice="mk-bezram"><Plik /></Panel>
      {/* склад: рафтове с кашони */}
      <Plot x={156} y={108} w={58} d={40} h={6} r={6} t="n" />
      <Kub x={164} y={116} z={6} w={42} d={18} h={3} t="s" />
      {[0, 14, 28].map((k) => <Kub key={k} x={165 + k} y={119} z={9} w={12} d={12} h={11} t={k === 14 ? "a" : "m"} />)}
      <Kub x={164} y={116} z={21} w={42} d={18} h={2.5} t="s" />
      <Kub x={167} y={119} z={23.5} w={12} d={12} h={11} t="a" /><Kub x={184} y={119} z={23.5} w={16} d={12} h={9} t="m" />
      <Tabela x={39} y={62} w={40}>CRM</Tabela>
      <Tabela x={185} y={62} w={40}>Сайт</Tabela>
      <Tabela x={39} y={157} w={44}>Поща</Tabela>
      <Tabela x={185} y={157} w={44}>Склад</Tabela>
    </>
  ),
};

/* квалификация: всички влизат в стъклената фуния, най-готовият е най-горе */
const FUNIYA = [5, 6, 8, 11, 15, 20, 26, 32, 37, 40];
export const filtar: Scena = {
  pw: 224, pd: 154,
  mk: {
    fw: 287, fh: 212, mx: 2, my: 23,
    sn: [[40, 50, 52, 52, 60], [48, 58, 36, 36, 20], [120, 62, 30, 44, 20], [150, 62, 32, 44, 44], [182, 62, 30, 44, 32]],
  },
  telo: (
    <>
      <Pat x={66} y={96} w={56} d={4} />
      <Plot x={42} y={52} w={48} d={48} h={6} r={24} t="s" />
      <Cil x={66} y={76} z={6} r={7} h={22} t="d" />
      {[[38, 48], [94, 48], [38, 104], [94, 104]].map(([a, b]) => <Kub key={`${a}${b}`} x={a - 1.5} y={b - 1.5} w={3} d={3} h={72} t="s" />)}
      <G x={66} y={76} z={28}>
        {FUNIYA.map((r, k) => (
          <b key={r} className={k === FUNIYA.length - 1 ? "mk-prasten mk-prasten-g" : "mk-prasten"} style={{ width: r * 2, height: r * 2, left: -r, top: -r, transform: `translateZ(${k * 5}px)` }} />
        ))}
      </G>
      {([["n", 0], ["m", 1], ["a", 2], ["n", 3]] as const).map(([t, k]) => (
        <Sfera key={k} x={66 + [-10, 8, 2, -4][k]} y={76 + [4, -6, 8, -8][k]} z={64} r={6} t={t} i={k} c="mk-pada" />
      ))}
      <Kub x={120} y={62} w={30} d={44} h={20} t="n" pred={<b className="mk-nomer">2</b>} />
      <Kub x={150} y={62} w={32} d={44} h={44} t="a" pred={<b className="mk-nomer">1</b>} />
      <Kub x={182} y={62} w={30} d={44} h={10} t="m" pred={<b className="mk-nomer mk-nomer-m">3</b>} />
      <Pion x={197} y={84} z={10} t="s" c="mk-u2" />
      <Pion x={135} y={84} z={20} t="m" c="mk-u3" />
      <Pion x={166} y={84} z={44} t="r" c="mk-u4" />
      <Et x={166} y={84} z={70} linia={14} t="red" c="mk-f5">
        <Ik v="ogan" r={13} />
        Готов да купи
      </Et>
    </>
  ),
};

/* съдържание: от един AI източник излизат пост, статия и видео */
export const sadarjanie: Scena = {
  pw: 236, pd: 158,
  mk: {
    fw: 299, fh: 217, mx: 2, my: 23,
    sn: [[14, 34, 60, 30, 8], [88, 34, 60, 30, 8], [162, 34, 60, 30, 8], [16, 50, 56, 5, 92], [90, 50, 56, 5, 92], [164, 50, 56, 5, 92], [98, 106, 40, 34, 22]],
  },
  telo: (
    <>
      <Pat x={116} y={70} w={4} d={38} pos="-y" i={1} />
      <Pat x={42} y={86} w={152} d={4} i={0} />
      <Pat x={42} y={70} w={4} d={18} pos="-y" i={2} />
      <Pat x={190} y={70} w={4} d={18} pos="-y" i={2} />
      {[14, 88, 162].map((x) => <Plot key={x} x={x} y={34} w={60} d={30} h={8} r={7} t="n" />)}
      <Panel x={44} y={54} z={8} w={56} h={86} g={5} r={7} nak={8} t="n" lice="mk-post" c="mk-u1">
        <i className="mk-snimka" /><span className="mk-post-r"><Ik v="sarce" r={9} /><Ik v="chat" r={8} /><L d={34} /></span><L d={90} /><L d={62} />
      </Panel>
      <Panel x={118} y={54} z={8} w={56} h={86} g={5} r={4} nak={8} t="n" lice="mk-statia" c="mk-u2">
        <b /><L d={96} /><L d={88} /><L d={93} /><L d={64} /><i className="mk-snimka mk-snimka-m" /><L d={90} /><L d={74} />
      </Panel>
      <Panel x={192} y={54} z={8} w={56} h={86} g={6} r={8} nak={8} t="d" lice="mk-video" c="mk-u3">
        <i className="mk-pusni"><Ik v="play" r={14} /></i><span><L d={70} /><i className="mk-napredak" /></span>
      </Panel>
      <Tabela x={44} y={76} w={48} c="mk-u1">Пост</Tabela>
      <Tabela x={118} y={76} w={48} c="mk-u2">Статия</Tabela>
      <Tabela x={192} y={76} w={48} c="mk-u3">Видео</Tabela>
      <Plot x={98} y={106} w={40} d={34} h={4} r={6} t="s" gore={<i className="mk-krachka" />} />
      <Plot x={103} y={110} z={4} w={30} d={26} h={16} r={5} t="d" gore={<b className="mk-gore-ai">AI</b>} />
    </>
  ),
};

/* маркетинг: билборд → хората минават по пътеката → клиентите растат */
const RAST = [18, 30, 44, 62, 84];
export const marketing: Scena = {
  pw: 236, pd: 150,
  mk: {
    fw: 312, fh: 213, mx: -6, my: 23,
    sn: [[24, 44, 5, 5, 46], [72, 44, 5, 5, 46], [8, 43, 86, 6, 96], ...RAST.map((h, i): [number, number, number, number, number, string] => [128 + i * 20, 54, 14, 18, h, "mk-s3"])],
  },
  telo: (
    <>
      <Pat x={50} y={98} w={170} d={5} />
      <Pat x={48} y={56} w={5} d={46} pos="y" />
      <Plot x={16} y={38} w={70} d={18} h={4} r={5} t="s" />
      <Kub x={26} y={44} z={4} w={5} d={5} h={42} t="s" /><Kub x={72} y={44} z={4} w={5} d={5} h={42} t="s" />
      <Panel x={51} y={51} z={38} w={88} h={58} g={6} r={5} nak={4} t="d" lice="mk-bilbord">
        <span className="mk-bb"><i className="mk-snimka" /><span><b>Твоята реклама</b><L d={90} /><i className="mk-cta">Виж</i></span></span>
      </Panel>
      <Plot x={122} y={48} w={106} d={30} h={4} r={6} t="n" />
      {RAST.map((h, i) => <Kub key={h} x={128 + i * 20} y={54} z={4} w={14} d={18} h={h} t={i === 4 ? "a" : "m"} i={i} c="mk-rast" pred={<i className="mk-stakla" />} />)}
      {[0, 1, 2, 3].map((i) => <Pion key={i} x={66} y={100} t={i % 2 ? "m" : "n"} i={i} c="mk-varvi" />)}
      <Tabela x={176} y={132} w={66} t="a">Клиенти</Tabela>
      <Tabela x={46} y={132} w={62}>Реклама</Tabela>
      <Et x={215} y={62} z={88} linia={12} t="ok" c="mk-f5"><Ik v="cek" r={12} />Нов клиент</Et>
    </>
  ),
};

/* сайт: формата на монитора се попълва → картонът лети в CRM шкафа */
export const sait: Scena = {
  pw: 236, pd: 150,
  mk: {
    fw: 339, fh: 230, mx: 14, my: 32,
    sn: [[54, 40, 54, 32, 6], [12, 60, 136, 6, 110], [180, 60, 44, 40, 50], [44, 104, 80, 22, 4], [136, 108, 14, 18, 5]],
  },
  telo: (
    <>
      <Pat x={90} y={134} w={114} d={4} />
      <Pat x={200} y={102} w={4} d={34} pos="-y" />
      <Monitor x={80} y={64} w={142} h={100}>
        <span className="mk-lenta"><i /><i /><i /><b>твоят-сайт.bg</b></span>
        <span className="mk-sait">
          <span className="mk-sait-l"><b>Твоят бизнес</b><L d={94} /><L d={70} /><i className="mk-snimka" /></span>
          <span className="mk-forma"><small>Име</small><i className="mk-vhod mk-vh-1" /><small>Телефон</small><i className="mk-vhod mk-vh-2" /><i className="mk-buton">Изпрати</i></span>
        </span>
      </Monitor>
      <Plot x={44} y={104} w={80} d={22} h={3} r={4} t="n" gore={<i className="mk-klaviatura mk-kl-m" />} />
      <Plot x={134} y={106} w={13} d={19} h={5} r={6} t="n" />
      <Kub x={180} y={60} w={44} d={40} h={52} t="d" pred={<span className="mk-shkaf"><i><b>CRM</b></i><i /><i /></span>} />
      <G x={0} y={0} z={0} c="mk-leti">
        <Panel x={202} y={84} z={60} w={48} h={25} g={4} r={5} t="n" lice="mk-kont-l"><Kontakt /></Panel>
      </G>
      <Et x={214} y={74} z={88} linia={8} t="ok" c="mk-f5"><Ik v="cek" r={12} />Запитване</Et>
    </>
  ),
};

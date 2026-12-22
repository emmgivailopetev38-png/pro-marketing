/* =====================================================================
   Макетите, част А: чат, глас, CRM, софтуер, имейл/SMS.
   Всеки разказва в един цикъл: нещо идва, AI го поема, резултат.
   ===================================================================== */
import { Fragment } from "react";
import type { Scena } from "../sceni-tip";
import { Cil, Et, G, Kub, Panel, Pat, Pion, Plot, Tabela } from "./chasti";
import { Ik, Kal, L, Laptop, Lik, Plik, Telefon } from "./uredi";

/* чат: писмо от всеки канал → телефонът с AI агента → отговорът излиза */
const KANALI = [
  { x: 26, k: "mk-kan-msg", v: "chat" },
  { x: 64, k: "mk-kan-vib", v: "tel" },
  { x: 102, k: "mk-kan-ig", v: "kamera" },
  { x: 140, k: "mk-kan-web", v: "globus" },
] as const;
export const chat: Scena = {
  pw: 224, pd: 160,
  mk: {
    fw: 289, fh: 256, mx: 2, my: 43,
    sn: [[72, 66, 86, 9, 130], [10, 124, 150, 26, 5], [18, 130, 16, 6, 24], [56, 130, 16, 6, 24], [94, 130, 16, 6, 24], [132, 130, 16, 6, 24], [176, 66, 34, 34, 26]],
  },
  telo: (
    <>
      {KANALI.map((k, i) => (
        <Pat key={k.k} x={k.x - 2} y={88} w={4} d={38} pos="-y" i={i} />
      ))}
      <Pat x={24} y={86} w={118} d={4} />
      <Pat x={150} y={82} w={28} d={4} i={1} />
      <Telefon x={116} y={76} w={92} h={154}>
        <span className="mk-glava">
          <Lik c="mk-lik-ai" />
          <b>AI агент</b>
          <i className="mk-onlain" />
        </span>
        <span className="mk-b mk-b-in mk-f1">Имате ли час?</span>
        <span className="mk-b mk-b-out mk-f2">Да, в 10:30</span>
        <span className="mk-b mk-b-in mk-f3">Запази ми го</span>
        <span className="mk-b mk-b-out mk-f5">
          Готово
          <Ik v="cek" r={8} />
        </span>
        <span className="mk-pole">
          <i />
          <Ik v="play" r={8} />
        </span>
      </Telefon>
      <Plot x={10} y={124} w={150} d={26} h={5} r={8} t="n" />
      {KANALI.map((k, i) => (
        <Panel key={k.k} x={k.x} y={139} z={5} w={27} h={27} g={6} r={8} nak={12} t="d" lice={k.k} c={`mk-pulsira mk-i${i}`}>
          <Ik v={k.v} r={16} />
        </Panel>
      ))}
      <Kub x={176} y={66} w={34} d={34} h={26} t="d" c="mk-chip-kub" gore={<b className="mk-gore-ai">AI</b>} pred={<i className="mk-lampi" />} />
      <Panel x={206} y={60} z={64} w={64} h={30} g={5} r={9} t="a" c="mk-u5" lice="mk-oblak">
        <b>Записан час</b>
      </Panel>
      <Panel x={38} y={60} z={54} w={52} h={26} g={5} r={9} t="n" c="mk-u1" lice="mk-oblak">
        <b>Час?</b>
      </Panel>
    </>
  ),
};

/* глас: телефонът звъни → AI говори (вълната) → денят в календара се отбелязва */
const VALNA = [14, 26, 40, 54, 36, 48, 30, 18];
export const glas: Scena = {
  pw: 228, pd: 150,
  mk: {
    fw: 289, fh: 262, mx: 1, my: 48,
    sn: [[18, 66, 80, 9, 130], ...VALNA.map((h, i): [number, number, number, number, number] => [108 + i * 8, 104, 5, 5, h]), [152, 46, 66, 8, 66]],
  },
  telo: (
    <>
      <i className="mk-krag" style={{ left: 58, top: 72 }} />
      <Pat x={92} y={78} w={92} d={4} />
      <Telefon x={58} y={76} w={84} h={154} c="mk-zvani">
        <span className="mk-razg mk-razg-a">
          <Lik c="mk-lik-g" />
          <b>Входящо</b>
          <span className="mk-kopcheta">
            <i className="mk-kop mk-kop-ne"><Ik v="tel" r={12} /></i>
            <i className="mk-kop mk-kop-da"><Ik v="tel" r={12} /></i>
          </span>
        </span>
        <span className="mk-razg mk-razg-b">
          <Lik c="mk-lik-g mk-lik-ai" />
          <b>AI говори</b>
          <small>00:24</small>
          <span className="mk-vali">
            {[30, 55, 85, 60, 100, 70, 45, 80, 35].map((h, i) => (
              <i key={i} style={{ height: `${h}%`, ["--i" as string]: i }} />
            ))}
          </span>
          <L d={78} />
          <L d={54} />
        </span>
      </Telefon>
      <Plot x={102} y={98} w={72} d={17} h={4} r={6} t="s" />
      {VALNA.map((h, i) => (
        <Kub key={i} x={107 + i * 8} y={104} z={4} w={5} d={5} h={h} t={i % 3 === 2 ? "m" : "a"} i={i} c="mk-glasval" />
      ))}
      <Kal x={186} y={58} w={70} h={74} c="mk-den-5" />
      <Et x={184} y={52} z={78} linia={14} t="ok" c="mk-f5">
        <Ik v="cek" r={12} />
        Записан час
      </Et>
    </>
  ),
};

/* CRM: таблото с три колони; картонът на клиента минава през тях */
const KOL = [
  { x: 12, ime: "Ново" },
  { x: 82, ime: "Оферта" },
  { x: 152, ime: "Клиент" },
];
const Karton = ({ x, y, t = "n", bez }: { x: number; y: number; t?: "n" | "m"; bez?: boolean }) => (
  <Plot
    x={x} y={y} z={2} w={50} d={27} h={5} r={4} t={t}
    gore={
      <span className="mk-karton">
        {bez ? null : <Lik />}
        <span><L d={90} /><L d={58} /></span>
      </span>
    }
  />
);
export const crm: Scena = {
  pw: 224, pd: 158,
  mk: {
    fw: 290, fh: 169, mx: 1, my: 1,
    sn: [
      [17, 58, 50, 27, 6], [17, 90, 50, 27, 6],
      [87, 58, 50, 27, 6], [87, 90, 50, 27, 6], [157, 58, 50, 27, 6], [157, 90, 50, 27, 6],
      [157, 26, 50, 27, 10, "mk-crm-s"],
    ],
  },
  telo: (
    <>
      {KOL.map((k, i) => (
        <Fragment key={k.ime}>
          <i className="mk-kolona" style={{ left: k.x, top: 14 }} />
          <Kub x={k.x} y={12} z={0} w={60} d={5} h={10} t={i === 2 ? "a" : "m"} />
          <Tabela x={k.x + 30} y={150} w={58} t={i === 2 ? "a" : "n"}>{k.ime}</Tabela>
        </Fragment>
      ))}
      <Karton x={17} y={58} />
      <Karton x={17} y={90} />
      <Karton x={87} y={90} />
      <Karton x={87} y={58} />
      <Karton x={157} y={90} t="m" />
      <Karton x={157} y={58} t="m" />
      <G x={0} y={0} z={2} c="mk-crm-hod">
        <Plot x={157} y={26} w={50} d={27} h={7} r={4} t="a" gore={<span className="mk-karton mk-karton-b"><Lik c="mk-lik-b" /><span><L d={90} /><L d={58} /></span></span>} />
        <Pion x={196} y={38} z={7} t="n" />
      </G>
      <Et x={182} y={34} z={30} linia={16} t="ok" c="mk-f5">
        <Ik v="cek" r={12} />
        Нов клиент
      </Et>
    </>
  ),
};

/* софтуер: модулите кацат върху екрана на лаптопа и системата е готова */
export const softuer: Scena = {
  pw: 224, pd: 160,
  mk: {
    fw: 289, fh: 240, mx: 2, my: 35,
    sn: [[28, 44, 160, 6, 116], [28, 42, 160, 80, 6], [196, 112, 18, 18, 22], [10, 116, 14, 14, 12]],
  },
  telo: (
    <>
      <Laptop x={108} y={42} w={164} h={112}>
        <span className="mk-lenta"><i /><i /><i /><b>Твоята система</b></span>
        <span className="mk-tablo">
          <span className="mk-menu"><Lik c="mk-lik-ai" /><L d={86} c="mk-l-a" /><L d={70} /><L d={78} /><L d={62} /></span>
          <span className="mk-mod mk-mod-1 mk-f1"><small>Продажби</small><i className="mk-stalb-r">{[38, 56, 48, 72, 94].map((h) => <i key={h} style={{ height: `${h}%` }} />)}</i></span>
          <span className="mk-mod mk-mod-2 mk-f2"><small>Екип</small><i className="mk-ponichka" /></span>
          <span className="mk-mod mk-mod-3 mk-f3"><small>Поръчки</small><L d={90} /><L d={72} /><L d={82} /></span>
          <span className="mk-mod mk-mod-4 mk-f4"><small>Тренд</small>
            <svg viewBox="0 0 60 24" preserveAspectRatio="none"><path className="mk-tr-p" d="M0 20 12 15 24 17 38 8 48 10 60 2V24H0z" /><path className="mk-tr-l" d="M0 20 12 15 24 17 38 8 48 10 60 2" /></svg>
          </span>
        </span>
      </Laptop>
      <Kub x={196} y={112} w={18} d={18} h={22} t="a" c="mk-u1" />
      <Kub x={196} y={136} w={14} d={14} h={12} t="m" c="mk-u2" />
      <Kub x={8} y={132} w={16} d={16} h={14} t="n" c="mk-u3" />
      <Cil x={16} y={112} r={6} h={9} t="d" c="mk-u4" />
      <Et x={176} y={36} z={112} linia={10} t="ok" c="mk-f5">
        <Ik v="cek" r={12} />
        Готово
      </Et>
    </>
  ),
};

/* имейл и SMS: пликовете тръгват сами по лентата → известие на телефона */
export const poshta: Scena = {
  pw: 232, pd: 150,
  mk: {
    fw: 293, fh: 215, mx: 2, my: 25,
    sn: [[8, 66, 44, 52, 56], [52, 80, 108, 30, 14], [166, 78, 60, 8, 100]],
  },
  telo: (
    <>
      <Kub x={52} y={80} w={112} d={30} h={12} t="s" gore={<i className="mk-lentata" />} pred={<i className="mk-rolki" />} />
      <G x={0} y={0} z={12} c="mk-pat-plik mk-pp-1">
        <Panel x={74} y={99} w={42} h={29} g={4} r={3} t="n" lice="mk-bezram"><Plik /></Panel>
      </G>
      <G x={0} y={0} z={12} c="mk-pat-plik mk-pp-2">
        <Panel x={74} y={99} w={36} h={25} g={5} r={7} t="a" lice="mk-oblak"><b>SMS</b></Panel>
      </G>
      <Kub x={8} y={66} w={46} d={52} h={44} t="d" strana="mk-otvor" gore={<b className="mk-gore-ai">AI</b>}
        pred={<span className="mk-mashina"><i className="mk-lampi" /><L d={64} /><L d={44} /></span>} />
      <Telefon x={194} y={86} w={68} h={116}>
        <span className="mk-izv mk-f4"><Ik v="plik" r={10} /><b>Имейл</b></span>
        <span className="mk-izv mk-izv-2 mk-f5"><Ik v="chat" r={9} /><b>SMS</b></span>
        <L d={84} /><L d={60} /><L d={72} />
      </Telefon>
      <Et x={196} y={74} z={120} linia={8} t="red" c="mk-f5">
        <i className="mk-tochka-r" />
        Отворено
      </Et>
    </>
  ),
};

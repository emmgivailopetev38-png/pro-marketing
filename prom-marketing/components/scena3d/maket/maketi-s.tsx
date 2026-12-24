/* =====================================================================
   Макетите за стълбовете (24.12.2026): всеки показва точно текста до себе
   си. Дотогава стъпките на работата стояха до сграда с етажи „Маркетинг,
   Реклами, Имейли“, а „Агент, чатбот, асистент“ до „Учиш се / С ментор“.
   - agent      AI служителят: чете запитването, прави офертата, вписва в CRM;
   - stapki     шестте стъпки на автоматизацията, една след друга по пътя;
   - vnedryavane петте стъпки на CRM-а: данни → процес → канали → AI → екип;
   - recepcia   AI рецепционистът: телефонът на гишето звъни вечер, часът е записан;
   - troika     докъде стига всеки: чатбот, асистент, агент (три писти).
   ===================================================================== */
import { Fragment, type ReactNode } from "react";
import type { Scena } from "../sceni-tip";
import { Cil, Et, G, Kub, Panel, Pat, Pion, Plot, Sfera, type Mat } from "./chasti";
import type { Snk } from "./chasti";
import { Kniga } from "./hora";
import { Ik, Kal, L, Telefon } from "./uredi";

/** Мини CRM табло: три колони с картони (лице на Panel). */
const MiniCrm = ({ x, y, z, w = 62, h = 48, c }: { x: number; y: number; z: number; w?: number; h?: number; c?: string }) => (
  <Panel x={x} y={y} z={z} w={w} h={h} g={5} r={5} nak={8} t="n" lice="mk-minikrm" c={c}>
    {[3, 2, 2].map((n, k) => <span key={k}>{Array.from({ length: n }, (_, j) => <i key={j} />)}</span>)}
  </Panel>
);

/** Табелка пред спирка: по-едра от общата, за да се чете и на телефон. */
const Nadpis = ({ x, y, w, t = "n", children }: { x: number; y: number; w: number; t?: Mat; children: ReactNode }) => (
  <Panel x={x} y={y} w={w} h={22} g={4} r={5} nak={30} t={t} lice="mk-tabela mk-nadpis">{children}</Panel>
);

/** Чатбот/агент: сфера върху тяло, с пръстен на поставката. */
const Agent = ({ x, y, z = 0, r = 15 }: { x: number; y: number; z?: number; r?: number }) => (
  <G x={x} y={y} z={z}>
    <Cil x={0} y={0} r={r * 1.5} h={5} t="s" />
    <Cil x={0} y={0} z={5} r={r * 1.18} h={r * 1.5} t="d" />
    <Cil x={0} y={0} z={5 + r * 1.5} r={r * 0.5} h={r * 0.35} t="m" />
    <Sfera x={0} y={0} z={5 + r * 1.8} r={r} t="a" c="mk-dishi" />
  </G>
);

/* ---- AI служителят ---------------------------------------------------- */
export const agent: Scena = {
  pw: 244, pd: 164,
  mk: {
    fw: 303, fh: 219, mx: 2, my: 25,
    sn: [[96, 50, 52, 52, 60], [12, 40, 60, 30, 8], [20, 54, 44, 8, 84], [174, 22, 62, 40, 8], [176, 44, 58, 5, 62], [60, 116, 62, 36, 6, "mk-s3"], [170, 108, 58, 36, 8]],
  },
  telo: (
    <>
      <Pat x={60} y={76} w={50} d={5} i={0} />
      <Pat x={134} y={70} w={44} d={5} i={1} />
      <Pat x={104} y={88} w={5} d={34} pos="y" i={2} />
      <Pat x={146} y={92} w={36} d={5} i={3} /><Pat x={180} y={92} w={5} d={22} pos="y" i={3} />
      {/* запитването влиза по телефона */}
      <Telefon x={40} y={70} w={58} h={100}>
        <span className="mk-b mk-b-in mk-f1">Цена?</span>
        <span className="mk-b mk-b-out mk-f2">Ето я</span>
        <span className="mk-b mk-b-in mk-f3"><L d={90} /></span>
      </Telefon>
      <Agent x={122} y={76} r={21} />
      {/* CRM-ът */}
      <Plot x={172} y={20} w={66} d={42} h={6} r={7} t="n" />
      <MiniCrm x={205} y={50} z={6} w={58} h={52} c="mk-u4" />
      {/* офертата е готова и подписана */}
      <Panel x={92} y={144} w={66} h={52} g={5} r={5} nak={16} t="n" c="mk-u3">
        <span className="mk-dogovor"><b>Оферта</b><L d={94} /><L d={82} /><L d={90} /><i><svg viewBox="0 0 40 16"><path className="mk-podpis" d="M2 11c5-9 8-9 8-3s3 5 6-1 5-4 6 0 5 3 9-1" /></svg><Ik v="cek" r={9} /></i></span>
      </Panel>
      {/* следващото чуване */}
      <Kal x={202} y={138} w={60} h={58} c="mk-den-5" />
      <Et x={122} y={76} z={92} linia={8} t="ai">AI агент</Et>
      <Et x={205} y={46} z={58} linia={8} t="ok" c="mk-f5"><Ik v="cek" r={12} />Вписано</Et>
    </>
  ),
};

/* ---- AI рецепционистът ------------------------------------------------ */
export const recepcia: Scena = {
  pw: 252, pd: 158,
  mk: { fw: 318, fh: 236, mx: 0, my: 30, sn: [[24, 66, 150, 34, 34], [66, 26, 46, 46, 62], [184, 26, 54, 34, 60, "mk-s4"], [186, 108, 16, 16, 30, "mk-s2"]] },
  telo: (
    <>
      <Agent x={92} y={44} r={20} />
      {/* гишето */}
      <Kub x={24} y={70} w={152} d={30} h={34} t="n" pred={<b className="mk-gishe">Рецепция</b>} />
      <Kub x={20} y={67} z={34} w={160} d={36} h={5} t="d" />
      <Telefon x={50} y={92} z={39} w={42} h={62} dok={false}>
        <span className="mk-b mk-b-in"><L d={90} /></span>
        <span className="mk-b mk-b-out"><L d={90} /></span>
      </Telefon>
      <Cil x={150} y={84} z={39} r={8} h={3} t="s" /><Cil x={150} y={84} z={42} r={6} h={5} t="a" />
      <Kal x={212} y={52} w={56} h={56} c="mk-den-5" />
      <Pion x={196} y={120} t="a" c="mk-u2" /><Pion x={220} y={132} t="m" c="mk-u3" />
      <Et x={92} y={44} z={86} linia={8} t="ai">21:40</Et>
      <Et x={212} y={48} z={62} linia={8} t="ok" c="mk-f5"><Ik v="cek" r={12} />Записан час</Et>
    </>
  ),
};

/* ---- пътят със спирките: по три на ред, като змийка ------------------- */
type Spirka = { ime: string; telo: ReactNode; t?: "a" | "n" };
const KX = [58, 168, 278];
const RY = [46, 190];
/* при пет спирки последната стои по средата на остатъка от реда */
const KRAY5 = 124;
const myasto = (i: number, broi: number) => ({ x: i < 3 ? KX[i] : broi === 5 && i === 4 ? KRAY5 : KX[5 - i], y: RY[i < 3 ? 0 : 1] });

function Pat6({ spirki }: { spirki: Spirka[] }) {
  const kray = myasto(spirki.length - 1, spirki.length).x;
  return (
    <>
      <Pat x={KX[0]} y={RY[0] + 2} w={KX[2] - KX[0]} d={6} i={0} />
      <Pat x={KX[2] - 3} y={RY[0]} w={6} d={RY[1] - RY[0]} pos="y" i={1} />
      <Pat x={kray} y={RY[1] + 2} w={KX[2] - kray} d={6} pos="-x" i={2} />
      {spirki.map((s, i) => {
        const { x, y } = myasto(i, spirki.length);
        return (
          <Fragment key={s.ime}>
            <Plot x={x - 42} y={y - 28} w={84} d={56} h={7} r={10} t="n" />
            <Nadpis x={x} y={y + 42} w={s.ime.length > 9 ? 102 : 86} t={s.t}><b>{i + 1}</b>{s.ime}</Nadpis>
            <G x={x} y={y} z={7} c={`mk-u${i + 1}`}>{s.telo}</G>
          </Fragment>
        );
      })}
    </>
  );
}
const senkiSpirki = (visochini: number[]): Snk[] =>
  visochini.flatMap((h, i): Snk[] => {
    const { x, y } = myasto(i, visochini.length);
    return [[x - 42, y - 28, 84, 56, 7], [x - 20, y - 6, 40, 14, h, `mk-s${i + 1}`]];
  });

export const stapki: Scena = {
  pw: 336, pd: 252,
  mk: { fw: 421, fh: 244, mx: 5, my: 3, sn: senkiSpirki([44, 34, 26, 40, 58, 52]) },
  telo: (
    <Pat6
      spirki={[
        {
          ime: "Одит",
          telo: (
            <Panel x={0} y={10} w={46} h={56} g={5} r={4} nak={12} t="n" lice="mk-odit">
              <i className="mk-shtipka" />
              {[72, 52, 64].map((d) => <u key={d}><Ik v="cek" r={9} /><L d={d} /></u>)}
            </Panel>
          ),
        },
        {
          ime: "Избор",
          telo: (
            <>
              <Kub x={-34} y={-12} w={20} d={24} h={14} t="m" />
              <Kub x={-10} y={-12} w={20} d={24} h={32} t="a" pred={<b className="mk-nomer">1</b>} />
              <Kub x={14} y={-12} w={20} d={24} h={20} t="m" />
              <Pion x={0} y={0} z={32} t="r" />
            </>
          ),
        },
        {
          ime: "Изграждане",
          telo: (
            <>
              <Plot x={-24} y={-20} w={48} d={40} h={4} r={6} t="s" gore={<i className="mk-krachka" />} />
              <Plot x={-18} y={-15} z={4} w={36} d={30} h={15} r={5} t="d" gore={<b className="mk-gore-ai">AI</b>} />
              <Kub x={-37} y={2} w={10} d={10} h={10} t="a" /><Kub x={28} y={-14} w={9} d={9} h={14} t="m" />
            </>
          ),
        },
        {
          ime: "Тест",
          telo: (
            <>
              <Panel x={-12} y={0} w={46} h={38} g={5} r={9} t="n" nak={6} lice="mk-test"><L d={84} /><L d={60} /></Panel>
              <Panel x={16} y={14} w={38} h={28} g={5} r={8} t="a" nak={6} lice="mk-kanal"><Ik v="cek" r={17} /></Panel>
            </>
          ),
        },
        {
          ime: "Пускане", t: "a",
          telo: (
            <Telefon x={0} y={12} w={40} h={68} dok={false}>
              <span className="mk-b mk-b-in"><L d={90} /></span>
              <span className="mk-b mk-b-out"><L d={90} /></span>
              <span className="mk-b mk-b-in"><L d={70} /></span>
            </Telefon>
          ),
        },
        {
          ime: "Надграждане",
          telo: (
            <>
              <Kub x={-34} y={-14} w={30} d={28} h={18} t="m" /><Kub x={-31} y={-11} z={18} w={24} d={22} h={16} t="n" />
              <Kub x={2} y={-14} w={32} d={28} h={18} t="n" /><Kub x={4} y={-12} z={18} w={28} d={24} h={18} t="a" pred={<i className="mk-fasada" />} />
              <Kub x={8} y={-9} z={36} w={20} d={18} h={16} t="d" gore={<b className="mk-gore-ai mk-gore-m">AI</b>} />
            </>
          ),
        },
      ]}
    />
  ),
};

export const vnedryavane: Scena = {
  pw: 336, pd: 252,
  mk: { fw: 421, fh: 228, mx: 5, my: -5, sn: senkiSpirki([26, 44, 42, 46, 52]) },
  telo: (
    <Pat6
      spirki={[
        {
          ime: "Данните",
          telo: (
            <>
              <Kniga x={-36} y={-18} w={36} d={30} h={9} t="d" /><Kniga x={-34} y={-17} z={9} w={33} d={28} h={8} t="m" />
              <Panel x={18} y={8} w={38} h={42} g={4} r={3} nak={10} t="n" lice="mk-excel">{Array.from({ length: 15 }, (_, k) => <i key={k} />)}</Panel>
            </>
          ),
        },
        { ime: "Процесът", telo: <MiniCrm x={0} y={8} z={0} w={64} h={50} /> },
        {
          ime: "Каналите",
          telo: (
            <>
              {([["tel", -25, "a"], ["chat", 0, "d"], ["plik", 25, "a"]] as const).map(([v, x, t], k) => (
                <Panel key={v} x={x} y={k === 1 ? 12 : 4} w={23} h={26} g={6} r={7} nak={12} t={t} lice="mk-kanal"><Ik v={v} r={14} /></Panel>
              ))}
            </>
          ),
        },
        { ime: "AI слоят", t: "a", telo: <Agent x={0} y={0} r={15} /> },
        {
          ime: "Екипът",
          telo: (
            <>
              <Kub x={-24} y={-14} w={48} d={22} h={14} t="s" />
              <Panel x={0} y={-2} z={14} w={42} h={28} g={3} r={3} nak={10} t="d" lice="mk-monitor"><span className="mk-ekran-sh mk-kasa"><L d={70} /><L d={46} /><L d={84} c="mk-l-a" /></span></Panel>
              <Pion x={-32} y={16} t="a" /><Pion x={-14} y={20} t="m" /><Pion x={33} y={14} t="n" />
            </>
          ),
        },
      ]}
    />
  ),
};

/* ---- докъде стига всеки ----------------------------------------------- */
const ZX = [124, 210, 296];
const PISTI: { ime: string; y: number; ot: number; do: number; t: "n" | "a" | "m"; k: 1 | 3 | 5 }[] = [
  { ime: "Чатбот", y: 22, ot: 0, do: 0, t: "m", k: 1 },
  { ime: "Асистент", y: 92, ot: 1, do: 1, t: "m", k: 3 },
  { ime: "Агент", y: 162, ot: 0, do: 2, t: "a", k: 5 },
];
export const troika: Scena = {
  pw: 346, pd: 242,
  mk: {
    fw: 427, fh: 216, mx: 4, my: -10,
    sn: PISTI.map((p): Snk => [ZX[p.ot] - 36, p.y, (p.do - p.ot) * 86 + 72, 34, 40, `mk-s${p.k}`]),
  },
  telo: (
    <>
      {PISTI.map((p) => (
        <Fragment key={p.ime}>
          <Pat x={86} y={p.y + 14} w={246} d={6} i={p.k} />
          <Plot x={ZX[p.ot] - 38} y={p.y} w={(p.do - p.ot) * 86 + 76} d={34} h={p.t === "a" ? 14 : 9} r={9} t={p.t} c={`mk-u${p.k}`} />
        </Fragment>
      ))}
      {/* разговор */}
      <Panel x={ZX[0]} y={44} z={9} w={48} h={32} g={5} r={8} t="n" nak={8} lice="mk-kanal mk-kanal-s" c="mk-u1"><Ik v="chat" r={17} /></Panel>
      {/* записване */}
      <Panel x={ZX[1]} y={114} z={9} w={42} h={38} g={5} r={4} t="n" nak={8} lice="mk-statia" c="mk-u3"><b /><L d={92} /><L d={76} /><L d={86} /></Panel>
      {/* агентът: и двете, плюс действието */}
      <Panel x={ZX[0]} y={184} z={14} w={48} h={32} g={5} r={8} t="n" nak={8} lice="mk-kanal mk-kanal-s" c="mk-u5"><Ik v="chat" r={17} /></Panel>
      <Panel x={ZX[1]} y={184} z={14} w={42} h={38} g={5} r={4} t="n" nak={8} lice="mk-statia" c="mk-u5"><b /><L d={92} /><L d={76} /><L d={86} /></Panel>
      <Panel x={ZX[2]} y={184} z={14} w={46} h={40} g={6} r={8} t="d" nak={8} lice="mk-kanal" c="mk-u6"><Ik v="cek" r={24} /></Panel>
      {PISTI.map((p) => <Nadpis key={p.ime} x={44} y={p.y + 28} w={76} t={p.t === "a" ? "a" : "n"}>{p.ime}</Nadpis>)}
      {["Говори", "Записва", "Действа"].map((ime, i) => <Nadpis key={ime} x={ZX[i]} y={226} w={68} t={i === 2 ? "a" : "n"}>{ime}</Nadpis>)}
    </>
  ),
};

/* =====================================================================
   Макетите, част З: киберсигурността и поддръжката (26.12.2026).
   Щитът и ключът са изрязани тела: слоеве с една форма (maket-zashtita.css),
   със същата светлина и дебелина като Panel и Plot от chasti.tsx.
   ===================================================================== */
import type { CSSProperties, ReactNode } from "react";
import type { Scena } from "../sceni-tip";
import { Et, Kub, Panel, Pat, Pion, Plot, type Mat } from "./chasti";
import { Ik, L, Monitor } from "./uredi";

const sloy = (z: number) => ({ transform: `translateZ(${z}px)` });
/** Изрязаните слоеве се рисуват 4 пъти по-големи и се смаляват: иначе ръбът излиза на стъпала. */
const rez = (z: number) => ({ transform: `translateZ(${z}px) scale(0.25)` });

/** Изправен щит: (x, y, z) е върхът му долу; дебел, с ръб и две полета. */
function Shtit({
  x, y, z = 0, w, h, g = 9, t = "a", nak = 8, c, children,
}: { x: number; y: number; z?: number; w: number; h: number; g?: number; t?: Mat; nak?: number; c?: string; children: ReactNode }) {
  const n = Math.ceil(g / 1.5);
  return (
    <i className={`mk-g${c ? ` ${c}` : ""}`} style={{ left: x, top: y, ...sloy(z) }}>
      <i
        className={`mk-pan mk-${t}`}
        style={{ left: -w / 2, top: -h, width: w, height: h, transform: `rotateX(${-90 + nak}deg)` }}
      >
        {Array.from({ length: n }, (_, k) => (
          <b key={k} className="mk-sht mk-sht-reb" style={rez((-g * (n - k)) / n)} />
        ))}
        <b className="mk-sht mk-sht-rab" style={rez(0)} />
        <b className="mk-sht mk-sht-pole" style={rez(0.6)} />
        {children}
      </i>
    </i>
  );
}

/** Катинарът върху щита: четири слоя, за да има дебелина. */
const Katinar = () => (
  <>
    {[1.6, 2.8, 4, 5.2].map((z, k) => (
      <svg key={z} viewBox="0 0 40 48" className={`mk-katinar${k === 3 ? " mk-katinar-l" : ""}`} style={sloy(z)}>
        <path className="mk-kat-d" d="M10 23v-8.5a10 10 0 0 1 20 0V23" />
        <rect className="mk-kat-t" x="3" y="21" width="34" height="26" rx="5" />
        {k === 3 ? <path className="mk-kat-k" d="M20 28.5a3.8 3.8 0 0 1 2 7v4.6a2 2 0 0 1-4 0v-4.6a3.8 3.8 0 0 1 2-7z" /> : null}
      </svg>
    ))}
  </>
);

/** Гаечен ключ, легнал на масата. */
const Klyuch = ({ x, y, r = 0 }: { x: number; y: number; r?: number }) => (
  <i className="mk-p mk-s" style={{ left: x, top: y, width: 84, height: 28, transform: `translateZ(1px) rotateZ(${r}deg)` } as CSSProperties}>
    {[0, 0.7, 1.4, 2.1, 2.8, 3.5, 4.2, 4.9, 5.5].map((z) => <b key={z} className="mk-klyuch" style={rez(z)} />)}
    <b className="mk-klyuch mk-klyuch-g" style={rez(6)} />
  </i>
);

/* защитата: шкафът със системата стои в ограден двор, щитът с катинара е пред него */
const ZID = { t: "m", h: 11 } as const;
const STALB = [[10, 10], [212, 10], [10, 136], [212, 136]] as const;
export const zashtita: Scena = {
  pw: 232, pd: 156,
  mk: {
    fw: 300, fh: 254, mx: 2, my: 43,
    sn: [
      [15, 13, 200, 5, 11], [13, 15, 5, 126, 11], [214, 15, 5, 126, 11], [15, 139, 200, 5, 11],
      [30, 30, 70, 50, 112], [120, 88, 56, 22, 8], [104, 92, 88, 9, 112],
    ],
  },
  telo: (
    <>
      <Kub x={20} y={13} w={192} d={5} {...ZID} />
      <Kub x={13} y={20} w={5} d={116} {...ZID} />
      <Kub x={214} y={20} w={5} d={116} {...ZID} />
      <Pat x={98} y={66} w={52} d={4} />
      {/* шкафът: шест реда със сървъри, всеки със светеща лампа */}
      <Kub
        x={30} y={30} z={3} w={70} d={50} h={106} t="d" strana="mk-rak-s"
        pred={<span className="mk-rak">{Array.from({ length: 6 }, (_, k) => <i key={k}><u /><u /><b /></i>)}</span>}
      />
      <Plot x={27} y={27} w={76} d={56} h={3} r={3} t="s" />
      <Plot x={27} y={27} z={109} w={76} d={56} h={4} r={4} t="a" />
      {/* щитът: стъпва на върха си между две метални челюсти */}
      <Plot x={120} y={86} w={56} d={24} h={6} r={8} t="s" />
      <Shtit x={148} y={101} z={6} w={92} h={108}><Katinar /></Shtit>
      <Kub x={130} y={101} z={6} w={36} d={5} h={9} t="s" />
      <Kub x={20} y={139} w={192} d={5} {...ZID} />
      {STALB.map(([x, y]) => <Kub key={`${x}-${y}`} x={x} y={y} w={11} d={11} h={18} t="a" />)}
      <Pion x={44} y={112} t="a" /><Pion x={66} y={120} />
      <Et x={64} y={56} z={119} t="ok" c="mk-f4">
        <Ik v="cek" r={12} />
        Проверено
      </Et>
    </>
  ),
};

/* поддръжката: трите проверки на екрана, обновяването, ключът и малкият щит */
const REDOVE = ["AI модел", "Процеси", "Сигурност"];
export const poddrazhka: Scena = {
  pw: 236, pd: 156,
  mk: {
    fw: 304, fh: 246, mx: 2, my: 38,
    sn: [[79, 32, 54, 32, 6], [26, 50, 160, 6, 126], [182, 84, 44, 22, 6], [176, 92, 56, 7, 62], [22, 106, 36, 18, 6], [16, 110, 48, 6, 56], [92, 112, 80, 20, 6]],
  },
  telo: (
    <>
      <Pat x={128} y={78} w={62} d={4} pos="-x" />
      <Monitor x={106} y={56} w={164} h={110}>
        <span className="mk-lenta"><i /><i /><i /></span>
        <span className="mk-grizha">
          {REDOVE.map((ime, k) => (
            <span key={ime} className={`mk-f${k + 1}`}>
              <i><Ik v="cek" r={12} /></i>
              <span><b>{ime}</b><L d={[88, 70, 80][k]} /></span>
            </span>
          ))}
        </span>
      </Monitor>
      {/* обновяването: дискът с кръглата стрелка */}
      <Plot x={182} y={84} w={44} d={24} h={6} r={8} t="s" />
      <Panel x={204} y={99} z={5} w={58} h={58} g={8} r={29} nak={8} t="a" lice="mk-obnovi">
        <svg viewBox="0 0 24 24" className="mk-ik"><path d="M20 12a8 8 0 1 1-2.4-5.7L20 8.6M20 3.4v5.2h-5.2" /></svg>
      </Panel>
      {/* малкият щит: сигурността е част от поддръжката */}
      <Plot x={22} y={106} w={36} d={20} h={5} r={6} t="s" />
      <Shtit x={40} y={118} z={5} w={48} h={56} g={7}>
        <svg viewBox="0 0 24 24" className="mk-ik mk-sht-cek" style={sloy(1.6)}><path d="M5 12.5l4.6 4.6L19.5 7" /></svg>
      </Shtit>
      <Kub x={31} y={118} z={5} w={18} d={4} h={6} t="s" />
      <Klyuch x={92} y={108} r={-9} />
      <Et x={186} y={75} z={136} t="ok" c="mk-f5">
        <Ik v="cek" r={12} />
        Обновено
      </Et>
    </>
  ),
};

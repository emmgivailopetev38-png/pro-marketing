/* =====================================================================
   Изометричните картинки в „Картата на AI системата“. Рисуват се тук, а
   страницата ги взима като файлове от public/karta/ (KartaSistema): вградени
   тежаха 45 КБ в HTML-а на началната и я бавеха. Смени ли се рисунка:
   KARTA_ZAPISHI=1 npx vitest run components/seo/karta/ikoni.test.ts
   Тяло = три многоъгълника (Kub), рисунка върху
   предната му страна = Lice (координатите са от горния ляв ъгъл).
   ===================================================================== */
import type { ReactNode } from "react";

export type VidIkona = "zapitvane" | "chatbot" | "glasov" | "crm" | "agenti" | "avtomatizacia" | "marketing";

const TON = {
  n: ["#ffffff", "#e4f0e7", "#cfe2d4"],
  m: ["#dcf2de", "#b4dcbb", "#9acda4"],
  a: ["#45b06d", "#22834a", "#17693a"],
  d: ["#2a6d45", "#17492c", "#0f3520"],
} as const;
type Ton = keyof typeof TON;
type Tyalo = { x: number; y: number; z?: number; w: number; d: number; h: number };

const K = 0.866;
const t = (n: number) => Math.round(n * 10) / 10;
const p = (x: number, y: number, z: number) => `${t((x - y) * K)},${t((x + y) / 2 - z)}`;

function Kub({ x, y, z = 0, w, d, h, c = "n" }: Tyalo & { c?: Ton }) {
  const [gore, lyavo, dyasno] = TON[c];
  const [X, Y, Z] = [x + w, y + d, z + h];
  return (
    <>
      <polygon points={[p(x, y, Z), p(X, y, Z), p(X, Y, Z), p(x, Y, Z)].join(" ")} fill={gore} />
      <polygon points={[p(x, Y, Z), p(X, Y, Z), p(X, Y, z), p(x, Y, z)].join(" ")} fill={lyavo} />
      <polygon points={[p(X, y, Z), p(X, Y, Z), p(X, Y, z), p(X, y, z)].join(" ")} fill={dyasno} />
    </>
  );
}

/** Рисунка върху предната лява страна на тялото. */
function Lice({ x, y, z = 0, d, h, children }: Omit<Tyalo, "w"> & { children: ReactNode }) {
  return <g transform={`matrix(${K} 0.5 0 1 ${t((x - y - d) * K)} ${t((x + y + d) / 2 - z - h)})`}>{children}</g>;
}
const Red = ({ x, y, w, h = 2.6, f = "#b4dcbb" }: { x: number; y: number; w: number; h?: number; f?: string }) => (
  <rect x={x} y={y} width={w} height={h} rx={Math.min(h / 2, 2.4)} fill={f} />
);
const Osnova = () => <Kub x={-31} y={-31} z={-6} w={62} d={62} h={6} c="m" />;

export const KUTIYA = { w: 116, h: 110 } as const;

const RISUNKI: Record<VidIkona, ReactNode> = {
  zapitvane: (
    <>
      <Kub x={-24} y={-8} w={48} d={7} h={33} />
      <Lice x={-24} y={-8} d={7} h={33}>
        <path d="M3 4 24 19 45 4" fill="none" stroke="#17693a" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
        <path d="M3 29 17 16M45 29 31 16" fill="none" stroke="#9acda4" strokeWidth={2.4} strokeLinecap="round" />
      </Lice>
      <Kub x={14} y={12} w={12} d={12} h={8} c="a" />
    </>
  ),
  chatbot: (
    <>
      <Kub x={-28} y={-18} w={40} d={6} h={34} />
      <Lice x={-28} y={-18} d={6} h={34}>
        <Red x={5} y={6} w={22} h={6} /><Red x={15} y={15} w={20} h={6} f="#17693a" /><Red x={5} y={24} w={16} h={6} />
      </Lice>
      <Kub x={-4} y={10} w={32} d={6} h={22} c="a" />
      <Lice x={-4} y={10} d={6} h={22}>
        {[8, 16, 24].map((x) => <circle key={x} cx={x} cy={11} r={2.6} fill="#fff" />)}
      </Lice>
    </>
  ),
  glasov: (
    <>
      <Kub x={-26} y={-14} w={26} d={6} h={46} c="d" />
      <Lice x={-26} y={-14} d={6} h={46}>
        <rect x={2} y={2.5} width={22} height={41} rx={3.5} fill="#f0f7f1" />
        <circle cx={13} cy={14} r={6.4} fill="#22834a" />
        {[4, 9, 14, 8, 5].map((v, i) => <Red key={i} x={5.2 + i * 3.4} y={32 - v / 2} w={2} h={v} f="#17693a" />)}
      </Lice>
      {[9, 19, 28, 15, 10].map((v, i) => <Kub key={i} x={-14 + i * 9} y={14} w={6} d={6} h={v} c={i % 2 ? "a" : "m"} />)}
    </>
  ),
  crm: (
    <>
      <Kub x={-28} y={-10} w={56} d={7} h={42} />
      <Lice x={-28} y={-10} d={7} h={42}>
        {[[3, 0], [2, 1], [3, 2]].map(([broi, k]) => (
          <g key={k}>
            <Red x={4 + k * 17} y={4} w={14} h={3} f={k === 2 ? "#17693a" : "#9acda4"} />
            {Array.from({ length: broi }, (_, j) => <Red key={j} x={4 + k * 17} y={10 + j * 9.6} w={14} h={7.4} f={k === 2 ? "#45b06d" : "#dcf2de"} />)}
          </g>
        ))}
      </Lice>
      <Kub x={-22} y={14} w={14} d={12} h={5} c="a" /><Kub x={-3} y={14} w={14} d={12} h={5} /><Kub x={16} y={14} w={12} d={12} h={5} />
    </>
  ),
  agenti: (
    <>
      <Kub x={-22} y={-20} w={34} d={22} h={14} c="a" />
      <Kub x={-26} y={-23} z={16} w={42} d={27} h={25} c="d" />
      <Lice x={-26} y={-23} z={16} d={27} h={25}>
        <rect x={5} y={6} width={32} height={13} rx={6} fill="#dcf2de" />
        <circle cx={14} cy={12.5} r={3} fill="#17492c" /><circle cx={28} cy={12.5} r={3} fill="#17492c" />
      </Lice>
      <Kub x={-7} y={-11} z={41} w={4} d={4} h={8} c="m" />
      <Kub x={2} y={16} w={26} d={5} h={25} />
      <Lice x={2} y={16} d={5} h={25}>
        <Red x={4} y={5} w={12} f="#17693a" /><Red x={4} y={10.5} w={18} /><Red x={4} y={15.5} w={15} />
      </Lice>
    </>
  ),
  avtomatizacia: (
    <>
      <Kub x={-31} y={-6} w={62} d={18} h={6} c="d" />
      <Kub x={-28} y={-2} z={6} w={11} d={11} h={11} />
      <Kub x={-11} y={-14} w={25} d={30} h={34} c="a" />
      <Lice x={-11} y={-14} d={30} h={34}>
        <path d="M12.5 7v5M12.5 22v5M4 17h5M16 17h5M6.8 10.6l3.4 3.4M15 19.2l3.4 3.4M18.2 10.6 15 14M10 19.2l-3.4 3.4" stroke="#fff" strokeWidth={2.6} strokeLinecap="round" />
        <circle cx={12.5} cy={17} r={4.4} fill="none" stroke="#fff" strokeWidth={2.8} />
      </Lice>
      <Kub x={18} y={-2} z={6} w={11} d={11} h={11} c="m" />
    </>
  ),
  marketing: (
    <>
      {([[12, "m"], [22, "m"], [33, "a"], [47, "d"]] as const).map(([v, c], i) => <Kub key={v} x={-27 + i * 14} y={-14} w={11} d={13} h={v} c={c} />)}
      <Kub x={-20} y={12} w={34} d={5} h={18} />
      <Lice x={-20} y={12} d={5} h={18}>
        <path d="M5 13 13 8l6 3L29 4" fill="none" stroke="#17693a" strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round" />
      </Lice>
    </>
  ),
};

export const VIDOVE = Object.keys(RISUNKI) as VidIkona[];

export function Ikona({ vid }: { vid: VidIkona }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox={`-58 -68 ${KUTIYA.w} ${KUTIYA.h}`}>
      <Osnova />
      {RISUNKI[vid]}
    </svg>
  );
}

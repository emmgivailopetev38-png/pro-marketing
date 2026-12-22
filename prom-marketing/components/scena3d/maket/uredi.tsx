/* =====================================================================
   Уредите в макетите: телефон, лаптоп, монитор, настолен календар,
   плик, картон с контакт. Сглобени от телата в chasti.tsx.
   ===================================================================== */
import type { ReactNode } from "react";
import { G, Kub, Panel, Plot } from "./chasti";

const IK = {
  cek: "M5 12.5l4.6 4.6L19.5 7",
  tel: "M13.8 16.6a1 1 0 0 0 1.2-.3l.4-.5A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.5.4a1 1 0 0 0-.3 1.2 14 14 0 0 0 6.4 6.4",
  chat: "M4 5h16a1.6 1.6 0 0 1 1.6 1.6v9A1.6 1.6 0 0 1 20 17.2H10l-5 4v-4H4a1.6 1.6 0 0 1-1.6-1.6v-9A1.6 1.6 0 0 1 4 5z",
  plik: "M3 6h18v12H3zM3 7l9 6.5L21 7",
  globus: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18",
  kamera: "M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM17.3 6.7h.01",
  play: "M8 5l11 7-11 7z",
  ogan: "M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.4-.5-2-1-3-1.1-2.1-.2-4.1 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.2.4-2.3 1-3a2.5 2.5 0 0 0 2.5 2.5z",
  sarce: "M12 20s-7.5-4.6-7.5-10A4.2 4.2 0 0 1 12 7.5 4.2 4.2 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z",
} as const;
export type IkIme = keyof typeof IK;
const PLATNI = new Set<IkIme>(["tel", "play", "ogan", "sarce", "chat"]);

export const Ik = ({ v, r = 12, c }: { v: IkIme; r?: number; c?: string }) => (
  <svg viewBox="0 0 24 24" width={r} height={r} className={`mk-ik${PLATNI.has(v) ? " mk-ik-pl" : ""}${c ? ` ${c}` : ""}`}>
    <path d={IK[v]} />
  </svg>
);

/** сива лента вместо ред текст */
export const L = ({ d = 100, c }: { d?: number; c?: string }) => (
  <i className={`mk-l${c ? ` ${c}` : ""}`} style={{ width: `${d}%` }} />
);
export const Lik = ({ c }: { c?: string }) => <i className={`mk-lik${c ? ` ${c}` : ""}`} />;

/** Телефон на поставка: метална рамка, стъкло, бутон отстрани. */
export function Telefon({
  x, y, w = 80, h = 152, z = 0, dok = true, c, children,
}: { x: number; y: number; z?: number; w?: number; h?: number; dok?: boolean; c?: string; children: ReactNode }) {
  const r = w * 0.17;
  return (
    <>
      {dok ? <Plot x={x - w * 0.42} y={y - 22} z={z} w={w * 0.84} d={30} h={6} r={7} t="s" /> : null}
      <Panel x={x} y={y} z={z + (dok ? 5 : 0)} w={w} h={h} g={8} r={r} t="d" nak={10} c={c} lice="mk-tel">
        <span className="mk-ekran">
          <span className="mk-stat">
            <b>9:41</b>
            <i />
          </span>
          {children}
        </span>
        <i className="mk-ostrov" />
        <i className="mk-blyasak" />
      </Panel>
    </>
  );
}

/** Отворен лаптоп: корпус с клавиатура и тъчпад, екран на панта. */
export function Laptop({ x, y, w = 156, h = 100, children }: { x: number; y: number; w?: number; h?: number; children: ReactNode }) {
  return (
    <>
      <Plot
        x={x - w / 2} y={y} w={w} d={78} h={6} r={7} t="s"
        gore={
          <>
            <i className="mk-klaviatura" />
            <i className="mk-tachpad" />
          </>
        }
      />
      <Panel x={x} y={y + 5} z={6} w={w} h={h} g={4} r={6} t="d" nak={14} lice="mk-monitor">
        <span className="mk-ekran-sh">{children}</span>
        <i className="mk-blyasak" />
      </Panel>
    </>
  );
}

/** Настолен монитор на крак. */
export function Monitor({ x, y, w = 140, h = 96, children }: { x: number; y: number; w?: number; h?: number; children: ReactNode }) {
  return (
    <>
      <Plot x={x - 27} y={y - 24} w={54} d={32} h={4} r={8} t="s" />
      <Kub x={x - 8} y={y - 14} z={4} w={16} d={5} h={26} t="s" />
      <Panel x={x} y={y} z={20} w={w} h={h} g={6} r={6} t="d" nak={6} lice="mk-monitor">
        <span className="mk-ekran-sh">{children}</span>
        <i className="mk-blyasak" />
      </Panel>
    </>
  );
}

/** Настолен календар със спирала; отбелязаният ден е една клетка. */
export function Kal({ x, y, z = 0, w = 66, h = 68, c }: { x: number; y: number; z?: number; w?: number; h?: number; c?: string }) {
  return (
    <G x={x} y={y} z={z}>
      <Plot x={-w / 2 - 3} y={-20} w={w + 6} d={26} h={4} r={4} t="d" />
      <Panel x={0} y={0} z={4} w={w} h={h} g={5} r={5} nak={14} lice="mk-kal">
        <span className="mk-kal-glava">
          <i /><i /><i /><i /><i />
        </span>
        <span className="mk-kal-dni">
          {Array.from({ length: 15 }, (_, k) => (
            <i key={k} className={k === 8 ? `mk-den${c ? ` ${c}` : ""}` : undefined}>
              {k === 8 ? <Ik v="cek" r={9} /> : null}
            </i>
          ))}
        </span>
      </Panel>
    </G>
  );
}

/** Картон с контакт: лик + два реда (лице на Panel). */
export const Kontakt = ({ c }: { c?: string }) => (
  <span className="mk-kontakt">
    <Lik c={c} />
    <span>
      <L d={92} />
      <L d={60} />
    </span>
  </span>
);

export const Plik = () => (
  <span className="mk-plik">
    <svg viewBox="0 0 40 28" preserveAspectRatio="none">
      <path className="mk-plik-t" d="M0 28 16 13h8l16 15z" />
      <path className="mk-plik-k" d="M0 0h40L22.5 16.5a3.6 3.6 0 0 1-5 0z" />
    </svg>
  </span>
);

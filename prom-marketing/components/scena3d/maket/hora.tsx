/* =====================================================================
   Дребните предмети на секционните макети: човек (дървена фигура),
   дърво, книга, монети, микрофон, кутия с панделка, рамка на разпознат
   човек. Сглобени от телата в chasti.tsx; видът е в maket-ui2.css.
   ===================================================================== */
import type { CSSProperties } from "react";
import { Cil, G, Kub, Plot, Sfera, type Mat } from "./chasti";

/** Човек от макет: стругована дървена фигура, h ≈ 58 px. */
export function Chovek({ x, y, z = 0, t = "a", c }: { x: number; y: number; z?: number; t?: Mat; c?: string }) {
  return (
    <G x={x} y={y} z={z} c={`mk-chovek mk-${t}${c ? ` ${c}` : ""}`}>
      <b className="mk-tors" />
      <Sfera x={4} y={10.6} z={41} r={9.5} t={t} />
    </G>
  );
}

export function Darvo({ x, y, r = 9 }: { x: number; y: number; r?: number }) {
  return (
    <>
      <Cil x={x} y={y} r={1.6} h={9} t="d" />
      <Sfera x={x} y={y} z={6} r={r} t="a" />
      <Sfera x={x} y={y + 1} z={7 + r * 1.1} r={r * 0.62} t="a" />
    </>
  );
}

/** Легнала книга: корица, страници, корица. */
export function Kniga({ x, y, z = 0, w = 66, d = 48, h = 11, t = "a" }: { x: number; y: number; z?: number; w?: number; d?: number; h?: number; t?: Mat }) {
  return (
    <>
      <Plot x={x} y={y} z={z} w={w} d={d} h={2} r={3} t={t} />
      <Kub x={x + 2} y={y + 2} z={z + 2} w={w - 5} d={d - 5} h={h - 4} t="n" pred={<i className="mk-listove" />} strana="mk-listove-s" />
      <Plot x={x} y={y} z={z + h - 2} w={w} d={d} h={2} r={3} t={t} gore={<i className="mk-korica" />} />
    </>
  );
}

/** Купчина монети: всяка е отделен диск с ръб. */
export function Moneti({ x, y, z = 0, n, r = 10, t = "a", c }: { x: number; y: number; z?: number; n: number; r?: number; t?: Mat; c?: string }) {
  return (
    <G x={x} y={y} z={z} c={c}>
      {Array.from({ length: n }, (_, k) => (
        <Cil key={k} x={(k % 3) * 0.7 - 0.7} y={(k % 2) * 0.8 - 0.4} z={k * 4} r={r} h={3.4} t={t} c="mk-moneta" />
      ))}
    </G>
  );
}

export function Mikrofon({ x, y, z = 0, h = 46 }: { x: number; y: number; z?: number; h?: number }) {
  return (
    <>
      <Cil x={x} y={y} z={z} r={9} h={2.6} t="d" />
      <Cil x={x} y={y} z={z + 2} r={1.3} h={h} t="s" />
      <Cil x={x} y={y} z={z + h} r={3.4} h={10} t="d" />
      <Sfera x={x} y={y} z={z + h + 8} r={6} t="s" c="mk-mrejica" />
    </>
  );
}

/** Кутия подарък: капак с козирка, панделка по всички лица, фльонга. */
export function Kutiya({ x, y, z = 0, w, d, h, t = "a", l = "r", c }: { x: number; y: number; z?: number; w: number; d: number; h: number; t?: Mat; l?: Mat; c?: string }) {
  const m = { x: x + w / 2, y: y + d / 2 };
  const p = <i className={`mk-lenta-p mk-${l}`} />;
  return (
    <G z={z} c={c}>
      <Kub x={x} y={y} w={w} d={d} h={h} t={t} pred={p} strana={`mk-lenta-s mk-l-${l}`} />
      <Kub x={x - 2.5} y={y - 2.5} z={h} w={w + 5} d={d + 5} h={9} t={t} pred={p} strana={`mk-lenta-s mk-l-${l}`} gore={<i className={`mk-lenta-g mk-${l}`} />} />
      <Sfera x={m.x - 7} y={m.y} z={h + 8} r={6} t={l} />
      <Sfera x={m.x + 7} y={m.y} z={h + 8} r={6} t={l} />
      <Sfera x={m.x} y={m.y + 1} z={h + 8} r={4} t={l} />
    </G>
  );
}

/** Рамката, с която AI отбелязва човек пред камера: четири ъгъла и етикет. */
export function Ramka({ x, y, w = 26, h = 36, c }: { x: number; y: number; w?: number; h?: number; c?: string }) {
  return (
    <i className="mk-g" style={{ left: x, top: y }}>
      <b className={`mk-ramka${c ? ` ${c}` : ""}`} style={{ left: -w / 2, top: -h, width: w, height: h } as CSSProperties} />
    </i>
  );
}

/** Маса с четири крака: плотът има дебелина, краката са прибрани навътре. */
export function Masa({ x, y, w, d, h = 26, t = "n" }: { x: number; y: number; w: number; d: number; h?: number; t?: Mat }) {
  return (
    <>
      {[[5, 5], [w - 10, 5], [5, d - 10], [w - 10, d - 10]].map(([a, b]) => (
        <Kub key={`${a}-${b}`} x={x + a} y={y + b} w={5} d={5} h={h - 5} t="s" />
      ))}
      <Plot x={x} y={y} z={h - 5} w={w} d={d} h={5} r={7} t={t} />
    </>
  );
}


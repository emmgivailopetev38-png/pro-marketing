import { SHIRINI, shirinaTekst } from "./skala";

/** Точка от линията: x в проценти от ширината, y в пиксели от горния ръб. */
export type TochkaLiniya = { x: number; y: number };
/** Зает правоъгълник (стойността в края на линията): x в проценти, отстъпите и y в пиксели. */
export type Zaeto = { x: number; ot: number; do: number; gore: number; dolu: number };
/** x е в проценти: 0 = долепен вляво, 100 = долепен вдясно, между тях = центърът на надписа. */
export type MyastoPrag = { x: number; pod: boolean };

/** Надписът стои на 3 px от чертата и е висок 16 px, както е в viz.css. */
const OTSTAP = 3;
const VIS = 16;
/** Дебелината на линията и на кръгчетата по нея. */
const VAZDUH = 5;

/** Първо краищата, после навътре; над чертата преди под нея. */
const MESTA: readonly number[] = [0, 100, ...Array.from({ length: 17 }, (_, i) => 10 + i * 5)];
const REDICA: readonly MyastoPrag[] = [MESTA.slice(0, 2), MESTA.slice(2)].flatMap((xs) => [false, true].flatMap((pod) => xs.map((x) => ({ x, pod }))));

/** Каква част от линията (в пиксели по x) минава през правоъгълника. */
function zastapva(chast: readonly TochkaLiniya[], w: number, x0: number, x1: number, y0: number, y1: number): number {
  const vatre = (y: number) => y > y0 && y < y1;
  if (chast.length === 1) return chast[0].x * w >= x0 && chast[0].x * w <= x1 && vatre(chast[0].y) ? VAZDUH * 2 : 0;
  let sbor = 0;
  for (let i = 1; i < chast.length; i++) {
    const [a, b] = [chast[i - 1], chast[i]];
    const [ax, bx] = [a.x * w, b.x * w];
    for (let x = Math.max(x0, ax); x < Math.min(x1, bx); x++) if (vatre(a.y + ((b.y - a.y) * (x - ax)) / (bx - ax))) sbor++;
  }
  return sbor;
}

/**
 * Къде да стои надписът на прага, за да не минава линията през него: в някой от краищата
 * или навътре, над или под чертата. Смята се за най-тясната графика; на по-широка надписът
 * заема по-малка част от същото място, затова то остава свободно.
 * Връща null, ако никъде до чертата не е чисто: тогава надписът се качва над графиката.
 */
export function myastoPrag(p: { y: number; nadpis: string; visochina: number; chasti: readonly (readonly TochkaLiniya[])[]; zaeto?: readonly Zaeto[] }): MyastoPrag | null {
  const W = SHIRINI.t;
  const w = Math.min(W, shirinaTekst(p.nadpis) + 8);
  for (const m of REDICA) {
    const gore = m.pod ? p.y + OTSTAP : p.y - OTSTAP - VIS;
    const dolu = gore + VIS;
    if (gore < 0 || dolu > p.visochina) continue;
    const x0 = m.x === 0 ? 0 : m.x === 100 ? W - w : (m.x / 100) * W - w / 2;
    const x1 = x0 + w;
    if (x0 < 0 || x1 > W) continue;
    let n = 0;
    for (const c of p.chasti) n += zastapva(c, W / 100, x0 - VAZDUH, x1 + VAZDUH, gore - VAZDUH, dolu + VAZDUH);
    for (const z of p.zaeto ?? []) {
      const cx = (z.x / 100) * W;
      if (cx + z.ot < x1 && cx + z.do > x0 && z.gore < dolu && z.dolu > gore) n += Math.min(x1, cx + z.do) - Math.max(x0, cx + z.ot);
    }
    if (n === 0) return m;
  }
  return null;
}

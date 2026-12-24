import { cyalo, MIN_DEBELINA, okr, pt, PX_NA_CHOVEK, type Tochka2 } from "./reka-obshto";

/**
 * Лентата по етапи: по 100 единици ширина на етап, височината е в истински пиксели.
 * Един път за цялата лента, затова може да се реже на парчета (на телефон) и пак да съвпада.
 */
export function narediLenta(broiki: number[], naiDebelo: number, sreda: number): { put: string; debelini: number[] } {
  const b = broiki.map(cyalo), naiMnogo = Math.max(0, ...b);
  if (naiMnogo === 0) return { put: "", debelini: b };
  const m = Math.min(naiDebelo / naiMnogo, PX_NA_CHOVEK);
  const debelini = b.map((v) => (v === 0 ? 0 : okr(Math.max(MIN_DEBELINA, v * m))));
  const t = debelini.flatMap((d, i): [number, number][] => [
    [i * 100 + (i === 0 ? -30 : 14), d],
    [i * 100 + (i === b.length - 1 ? 130 : 66), d],
  ]);
  const rab = (z: 1 | -1) => t.map(([x, d]): Tochka2 => [x, sreda + (z * d) / 2]);
  const glad = (p: Tochka2[]) => p.slice(1).map((q, i) => { const s = (p[i][0] + q[0]) / 2; return `C${pt([s, p[i][1]])} ${pt([s, q[1]])} ${pt(q)}`; }).join("");
  const g = rab(-1), d = rab(1).reverse();
  return { put: `M${pt(g[0])}${glad(g)}L${pt(d[0])}${glad(d)}Z`, debelini };
}

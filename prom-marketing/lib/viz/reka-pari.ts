import { lerp, mezhdu, okr, pt } from "./reka-obshto";

export type RekaPari = { /** „декември“ */ mesec: string; polucheni: number; razhodi: number; nadpis: string };

export type PariGeometriya = {
  sastoyanie: "prazno" | "na-plyus" | "na-minus";
  polucheni: number; razhodi: number; /** получени минус разходи */ ostavat: number;
  W: number; H: number;
  /** горната лента: какво е влязло (и какво не достига) */ vhod: { x: number; w: number; vid: "polucheni" | "nedostig" }[];
  potoci: { vid: "ostavat" | "razhodi" | "nedostig"; put: string; x: number; w: number }[];
};

/** Парите имат свой мащаб в евро и свое място: нищо не ги свързва с хората в реката. */
export function narediPari(p: Pick<RekaPari, "polucheni" | "razhodi">, W = 200, H = 150): PariGeometriya {
  const chisto = (v: number) => (Number.isFinite(v) ? v : 0);
  const polucheni = chisto(p.polucheni), razhodi = Math.max(0, chisto(p.razhodi)), ostavat = polucheni - razhodi;
  const vlyazlo = Math.max(0, polucheni), cyaloto = Math.max(vlyazlo, razhodi);
  const osnova = { polucheni, razhodi, ostavat, W, H };
  if (cyaloto <= 0) return { ...osnova, sastoyanie: "prazno", vhod: [], potoci: [] };
  const mezhdina = 14, LENTA = 14, minus = ostavat < 0;
  const chasti = (minus
    ? [{ vid: "razhodi" as const, v: vlyazlo }, { vid: "nedostig" as const, v: -ostavat }]
    : [{ vid: "ostavat" as const, v: ostavat }, { vid: "razhodi" as const, v: razhodi }]
  ).filter((c) => c.v > 0);
  const zaPotoci = W - mezhdina * (chasti.length - 1);
  let gore = 0, dolu = 0;
  const vh: PariGeometriya["vhod"] = [], potoci: PariGeometriya["potoci"] = [];
  chasti.forEach((c, i) => {
    /* най-тънкият поток остава видим, без да изяжда другия */
    const d = mezhdu(c.v / cyaloto, chasti.length > 1 ? 0.02 : 0, chasti.length > 1 ? 0.98 : 1);
    const wg = W * d, wd = zaPotoci * d, m1 = lerp(LENTA, H, 0.45), m2 = lerp(LENTA, H, 0.5);
    potoci.push({
      vid: c.vid, x: okr(dolu), w: okr(wd),
      put: `M${pt([gore, LENTA])}C${pt([gore, m1])} ${pt([dolu, m2])} ${pt([dolu, H])}L${pt([dolu + wd, H])}C${pt([dolu + wd, m2])} ${pt([gore + wg, m1])} ${pt([gore + wg, LENTA])}Z`,
    });
    if (minus) vh.push({ x: okr(gore), w: okr(wg), vid: c.vid === "nedostig" ? "nedostig" : "polucheni" });
    else if (i === 0) vh.push({ x: 0, w: W, vid: "polucheni" });
    gore += wg;
    dolu += wd + mezhdina;
  });
  return { ...osnova, sastoyanie: minus ? "na-minus" : "na-plyus", vhod: vh, potoci };
}

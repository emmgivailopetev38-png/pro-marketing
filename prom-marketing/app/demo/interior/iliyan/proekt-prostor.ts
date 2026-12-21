// Вратите (обсегът на крилото), подходите и свободното място пред мебел.

import { OTVORI, type StaiaId } from "./danni";
import { pr, presichat, r3, stenaNaOtvor, type R } from "./proekt-osnova";
import type { Posoka, Stena } from "./tipove";

const E = 1e-6;

// Обсегът на крилото: четвърт кръг около пантата, на лицето на стената откъм стаята.
export type Daga = { id: string; staia: StaiaId; hx: number; hy: number; rad: number; sx: 1 | -1; sy: 1 | -1 };

export function dagaKutia(d: Daga): R {
  return pr(d.hx, d.hy, d.hx + d.sx * d.rad, d.hy + d.sy * d.rad);
}

export function dagaUdrya(r: R, d: Daga): boolean {
  const q = dagaKutia(d);
  if (!presichat(r, q)) return false;
  const ix0 = Math.max(r.x0, q.x0);
  const ix1 = Math.min(r.x1, q.x1);
  const iy0 = Math.max(r.y0, q.y0);
  const iy1 = Math.min(r.y1, q.y1);
  const cx = Math.min(Math.max(d.hx, ix0), ix1);
  const cy = Math.min(Math.max(d.hy, iy0), iy1);
  return Math.hypot(cx - d.hx, cy - d.hy) < d.rad - E;
}

export type Vrati = { dagi: Daga[]; podhodi: { id: string; r: R }[] };

// Подходът е свободната ивица от другата страна на вратата (50 см).
const PODHOD = 0.5;

export function sglobiVrati(steni: Stena[]): Vrati {
  const dagi: Daga[] = [];
  const podhodi: { id: string; r: R }[] = [];
  for (const o of OTVORI) {
    if (o.vid === "prozorec" || o.vid === "balkonska" || !o.kam) continue;
    const s = steni.find((w) => stenaNaOtvor(o, w));
    if (!s) continue;
    const kamPlus = s.lice.plus === o.kam;
    const lice = s.os === "h" ? (kamPlus ? s.r.y1 : s.r.y0) : kamPlus ? s.r.x1 : s.r.x0;
    const drugo = s.os === "h" ? (kamPlus ? s.r.y0 : s.r.y1) : kamPlus ? s.r.x0 : s.r.x1;
    const nachalo = o.panta !== "krai";
    const pos = r3(nachalo ? o.c - o.sh / 2 : o.c + o.sh / 2);
    const sAlong: 1 | -1 = nachalo ? 1 : -1;
    const sPerp: 1 | -1 = kamPlus ? 1 : -1;
    if (s.os === "h") dagi.push({ id: o.id, staia: o.kam, hx: pos, hy: lice, rad: o.sh, sx: sAlong, sy: sPerp });
    else dagi.push({ id: o.id, staia: o.kam, hx: lice, hy: pos, rad: o.sh, sx: sPerp, sy: sAlong });
    const druga = o.mezhdu[0] === o.kam ? o.mezhdu[1] : o.mezhdu[0];
    if (!druga) continue;
    const a = o.c - o.sh / 2;
    const b = o.c + o.sh / 2;
    const p = drugo - sPerp * PODHOD;
    podhodi.push({ id: o.id, r: s.os === "h" ? pr(a, drugo, b, p) : pr(drugo, a, p, b) });
  }
  return { dagi, podhodi };
}

export type Prechka = { r: R } | { daga: Daga };

export function udrya(r: R, p: Prechka): boolean {
  return "r" in p ? presichat(r, p.r) : dagaUdrya(r, p.daga);
}

// Колко е свободно пред лицето на r до първата пречка или до ръба на стаята.
export function slobodnoPred(r: R, lice: Posoka, granica: R, prechki: Prechka[]): number {
  const tMax =
    lice === "N" ? r.y0 - granica.y0 : lice === "S" ? granica.y1 - r.y1 : lice === "W" ? r.x0 - granica.x0 : granica.x1 - r.x1;
  const zona = (t: number): R =>
    lice === "N"
      ? pr(r.x0, r.y0 - t, r.x1, r.y0)
      : lice === "S"
        ? pr(r.x0, r.y1, r.x1, r.y1 + t)
        : lice === "W"
          ? pr(r.x0 - t, r.y0, r.x0, r.y1)
          : pr(r.x1, r.y0, r.x1 + t, r.y1);
  const hit = (t: number) => prechki.some((p) => udrya(zona(t), p));
  if (tMax <= E) return 0;
  if (!hit(tMax)) return r3(tMax);
  let lo = 0;
  let hi = tMax;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (hit(mid)) hi = mid;
    else lo = mid;
  }
  return Math.floor(lo * 1000 + 1e-6) / 1000;
}

// Търси място до стена за мебел sh × d: най-много свободно отпред.
export type Mesto = { r: R; lice: Posoka; slobodno: number };

export function nameriMesto(
  granica: R,
  sh: number,
  d: number,
  prechki: Prechka[],
  steni: Posoka[] = ["N", "S", "W", "E"],
  stapka = 0.02,
): Mesto | null {
  // steni: до коя стена стои гърбът; мебелът гледа обратно
  const obratno: Record<Posoka, Posoka> = { N: "S", S: "N", W: "E", E: "W" };
  let naiDobro: Mesto[] = [];
  let maks = -1;
  for (const gr of steni) {
    const lice = obratno[gr];
    const poX = gr === "N" || gr === "S";
    const ot = poX ? granica.x0 : granica.y0;
    const doKray = (poX ? granica.x1 : granica.y1) - sh;
    const grupa: Mesto[] = [];
    let maksStena = -1;
    for (let p = ot; p <= doKray + E; p = r3(p + stapka)) {
      const r = poX
        ? pr(p, gr === "N" ? granica.y0 : granica.y1 - d, p + sh, gr === "N" ? granica.y0 + d : granica.y1)
        : pr(gr === "W" ? granica.x0 : granica.x1 - d, p, gr === "W" ? granica.x0 + d : granica.x1, p + sh);
      if (prechki.some((x) => udrya(r, x))) continue;
      const s = slobodnoPred(r, lice, granica, prechki);
      if (s > maksStena + 0.005) {
        maksStena = s;
        grupa.length = 0;
      }
      if (s >= maksStena - 0.005) grupa.push({ r, lice, slobodno: s });
    }
    if (maksStena > maks + 0.005) {
      maks = maksStena;
      naiDobro = grupa.slice();
    }
  }
  if (!naiDobro.length) return null;
  return naiDobro[Math.floor((naiDobro.length - 1) / 2)];
}

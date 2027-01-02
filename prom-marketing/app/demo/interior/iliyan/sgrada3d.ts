// Сградата от данните: стени с отвори (парчета под перваза, над касата и
// отстрани), дограма с перваз и стъкло, врати с каса, обшивки, крило и дръжки,
// первази по пода, завеси, подове, тавани, меки сенки в ъглите и зоната,
// в която разходката може да се движи. Само чисти функции.

import { TAVAN, VISOCHINA_PLOCHKI, type Otvor, type Pravoagalnik, type StaiaId } from "./danni";
import type { Proekt, ProektStaia, Stena, StenaOtvor } from "./tipove";
import { kutiyaS, sbor, svetovniUv, type Chast, type Sbori, type V3 } from "./geometria";
import type { MatId } from "./materiali3d";
import { stil } from "./stil3d";
import { kriloChasti, postaviKrilo, type VidKrilo } from "./vrati3d";

export type Zona = { stai: Pravoagalnik[]; plaktni: Pravoagalnik[]; mebeli?: Pravoagalnik[] };
// Входната врата е отделно (върти се на пантата, когато влизаш в къщата).
export type VhodnaVrata = { chasti: Chast[]; x: number; z: number; y: number; zatvoreno: number; otvoreno: number };
type Ekstra = { chasti: Chast[]; vhodna: VhodnaVrata | null; wcKrilo: Chast[] };
export type Sgrada = { steni: Sbori; tavan: Sbori; zona: Zona; chasti: Chast[]; vhodna: VhodnaVrata | null; wcKrilo: Chast[] };

const H = TAVAN;
const E = 1e-4;

type Interval = [number, number];

function bez(base: Interval[], dupki: Interval[]): Interval[] {
  let out = base;
  for (const [d0, d1] of dupki) {
    const nov: Interval[] = [];
    for (const [a, b] of out) {
      if (d1 <= a || d0 >= b) nov.push([a, b]);
      else {
        if (d0 > a) nov.push([a, d0]);
        if (d1 < b) nov.push([d1, b]);
      }
    }
    out = nov;
  }
  return out.filter(([a, b]) => b - a > 0.005);
}

function obhvat(st: ProektStaia, hor: boolean): Interval {
  const ch = st.chasti.length ? st.chasti : [st.r];
  return hor ? [Math.min(...ch.map((c) => c.x0)), Math.max(...ch.map((c) => c.x1))] : [Math.min(...ch.map((c) => c.y0)), Math.max(...ch.map((c) => c.y1))];
}

export function postroiSgrada(p: Proekt): Sgrada {
  const steni: Sbori = new Map();
  const tavan: Sbori = new Map();
  const plaktni: Pravoagalnik[] = [];
  const ekstra: Ekstra = { chasti: [], vhodna: null, wcKrilo: [] };
  for (const w of p.steni) stena(steni, w, p, plaktni, ekstra);
  podove(steni, tavan, p);
  // земята около къщата (за изгледа отгоре)
  const cx = (Math.min(...p.stai.map((s) => s.r.x0)) + Math.max(...p.stai.map((s) => s.r.x1))) / 2;
  const cz = (Math.min(...p.stai.map((s) => s.r.y0)) + Math.max(...p.stai.map((s) => s.r.y1))) / 2;
  const R = 30;
  sbor(steni, "zemya").quad([cx - R, -0.012, cz - R], [cx + R, -0.012, cz - R], [cx + R, -0.012, cz + R], [cx - R, -0.012, cz + R], [0, 1, 0]);
  const stai = p.stai.flatMap((s) => (s.chasti.length ? s.chasti : [s.r]));
  return { steni, tavan, zona: { stai, plaktni }, chasti: ekstra.chasti, vhodna: ekstra.vhodna, wcKrilo: ekstra.wcKrilo };
}

// ───────── една стена ─────────

function stena(s: Sbori, w: Stena, p: Proekt, plaktni: Pravoagalnik[], ekstra: Ekstra) {
  const hor = w.os === "h";
  const a0 = hor ? w.r.x0 : w.r.y0;
  const a1 = hor ? w.r.x1 : w.r.y1;
  const c0 = hor ? w.r.y0 : w.r.x0;
  const c1 = hor ? w.r.y1 : w.r.x1;
  const P = (a: number, y: number, c: number): V3 => (hor ? [a, y, c] : [c, y, a]);
  const N = (na: number, ny: number, nc: number): V3 => (hor ? [na, ny, nc] : [nc, ny, na]);
  const kutiya = (aa0: number, aa1: number, y0: number, y1: number, cc0: number, cc1: number, mat: MatId) => {
    const A = P(Math.min(aa0, aa1), y0, Math.min(cc0, cc1));
    const B = P(Math.max(aa0, aa1), y1, Math.max(cc0, cc1));
    kutiyaS(s, [Math.min(A[0], B[0]), y0, Math.min(A[2], B[2])], [Math.max(A[0], B[0]), y1, Math.max(A[2], B[2])], mat);
  };
  const banya = p.stai.find((x) => x.id === "banya");
  const oBanya: V3 = banya ? [banya.r.x0, 0, banya.r.y0] : [0, 0, 0];
  const sPlochki = (id: StaiaId) => id === "banya" || id === "wc";
  const akc = p.akcentStena && p.akcentStena.stenaId === w.id ? p.akcentStena.strana : null;

  const lice = (staia: StaiaId | null, akcent: boolean, s0: number, s1: number, y0: number, y1: number, c: number, n: V3) => {
    const pasi: [number, number, MatId, V3][] = [];
    if (!staia) pasi.push([y0, y1, w.vid === "vanshna" ? "fasada" : "boyaStena", [0, 0, 0]]);
    else if (akcent) pasi.push([y0, y1, "akcent", P(a0, 0, 0)]);
    else if (sPlochki(staia)) {
      if (y0 < VISOCHINA_PLOCHKI) pasi.push([y0, Math.min(y1, VISOCHINA_PLOCHKI), "plochkiStena", oBanya]);
      if (y1 > VISOCHINA_PLOCHKI) pasi.push([Math.max(y0, VISOCHINA_PLOCHKI), y1, "boyaStena", [0, 0, 0]]);
    } else pasi.push([y0, y1, "boyaStena", [0, 0, 0]]);
    for (const [b0, b1, mat, o] of pasi) {
      if (b1 - b0 < E) continue;
      sbor(s, mat).quad(P(s0, b0, c), P(s1, b0, c), P(s1, b1, c), P(s0, b1, c), n, o);
    }
  };

  const otv = w.otvori.filter((o) => o.do > a0 + E && o.ot < a1 - E).sort((x, y) => x.ot - y.ot);
  type Parche = { s0: number; s1: number; y0: number; y1: number };
  const parcheta: Parche[] = [];
  let kursor = a0;
  for (const o of otv) {
    const ot = Math.max(a0, o.ot);
    const d = Math.min(a1, o.do);
    if (ot > kursor + E) parcheta.push({ s0: kursor, s1: ot, y0: 0, y1: H });
    if (o.sil > 0.001) parcheta.push({ s0: ot, s1: d, y0: 0, y1: o.sil });
    if (o.sil + o.v < H - 0.001) parcheta.push({ s0: ot, s1: d, y0: o.sil + o.v, y1: H });
    kursor = Math.max(kursor, d);
  }
  if (kursor < a1 - E) parcheta.push({ s0: kursor, s1: a1, y0: 0, y1: H });

  for (const pc of parcheta) {
    lice(w.lice.minus, akc === "minus", pc.s0, pc.s1, pc.y0, pc.y1, c0, N(0, 0, -1));
    lice(w.lice.plus, akc === "plus", pc.s0, pc.s1, pc.y0, pc.y1, c1, N(0, 0, 1));
    const gornoMat: MatId = pc.y1 >= H - E ? "kapak" : "boyaStena";
    sbor(s, gornoMat).quad(P(pc.s0, pc.y1, c0), P(pc.s1, pc.y1, c0), P(pc.s1, pc.y1, c1), P(pc.s0, pc.y1, c1), [0, 1, 0]);
    if (pc.y0 > E) sbor(s, "boyaStena").quad(P(pc.s0, pc.y0, c0), P(pc.s1, pc.y0, c0), P(pc.s1, pc.y0, c1), P(pc.s0, pc.y0, c1), [0, -1, 0]);
    // челата на външна стена (ъгълът на къщата) са в обшивката на фасадата, не бели
    const chelo = (kraj: boolean): MatId => (kraj && w.vid === "vanshna" ? "fasada" : "boyaStena");
    sbor(s, chelo(pc.s0 <= a0 + E)).quad(P(pc.s0, pc.y0, c0), P(pc.s0, pc.y1, c0), P(pc.s0, pc.y1, c1), P(pc.s0, pc.y0, c1), N(-1, 0, 0), [0, 0, 0]);
    sbor(s, chelo(pc.s1 >= a1 - E)).quad(P(pc.s1, pc.y0, c0), P(pc.s1, pc.y1, c0), P(pc.s1, pc.y1, c1), P(pc.s1, pc.y0, c1), N(1, 0, 0), [0, 0, 0]);
  }

  // плътните части за разходката: всичко без вратите
  const vrati = otv.filter((o) => o.vid === "vrata" || o.vid === "vhodna").map((o): Interval => [o.ot, o.do]);
  for (const [i0, i1] of bez([[a0, a1]], vrati)) {
    plaktni.push(hor ? { x0: i0, x1: i1, y0: c0, y1: c1 } : { x0: c0, x1: c1, y0: i0, y1: i1 });
  }

  // первазите по пода
  for (const strana of ["minus", "plus"] as const) {
    const id = w.lice[strana];
    const st = id ? p.stai.find((x) => x.id === id) : undefined;
    if (!st || st.pod !== "darvo") continue;
    const [e0, e1] = obhvat(st, hor);
    const cf = strana === "minus" ? c0 : c1;
    const cv = strana === "minus" ? c0 - 0.013 : c1 + 0.013;
    const dupki = otv.filter((o) => o.sil < 0.01).map((o): Interval => [o.ot - 0.075, o.do + 0.075]);
    for (const [i0, i1] of bez([[Math.max(a0, e0), Math.min(a1, e1)]], dupki)) kutiya(i0, i1, 0, 0.065, cf, cv, "pervaz");
  }

  for (const o of otv) {
    const info = p.otvori.find((x) => x.id === o.id);
    if (o.vid === "prozorec" || o.vid === "balkonska") prozorec(o, w, p, hor, c0, c1, kutiya, s, P, N);
    else vrata(o, info, w, hor, c0, c1, kutiya, ekstra);
  }
}

type KutiyaFn = (aa0: number, aa1: number, y0: number, y1: number, cc0: number, cc1: number, mat: MatId) => void;

// ───────── прозорец: каса, крила, стъкло, дръжка, перваз, завеси ─────────

function prozorec(
  o: StenaOtvor,
  w: Stena,
  p: Proekt,
  hor: boolean,
  c0: number,
  c1: number,
  kutiya: KutiyaFn,
  s: Sbori,
  P: (a: number, y: number, c: number) => V3,
  N: (na: number, ny: number, nc: number) => V3,
) {
  const strana = w.lice.minus ? "minus" : w.lice.plus ? "plus" : null;
  if (!strana) return;
  const kam = strana === "minus" ? -1 : 1; // посоката към стаята
  const vatr = strana === "minus" ? c0 : c1;
  const vanka = strana === "minus" ? c1 : c0;
  const f0 = vanka + kam * 0.06;
  const f1 = vanka + kam * 0.13;
  const fw = 0.065;
  const { ot, do: d, sil: y0 } = o;
  const y1 = o.sil + o.v;
  kutiya(ot, ot + fw, y0, y1, f0, f1, "ramka");
  kutiya(d - fw, d, y0, y1, f0, f1, "ramka");
  kutiya(ot, d, y0, y0 + fw, f0, f1, "ramka");
  kutiya(ot, d, y1 - fw, y1, f0, f1, "ramka");
  const krila: [number, number][] = [];
  if (d - ot > 1.0) {
    const m = (ot + d) / 2;
    kutiya(m - 0.04, m + 0.04, y0 + fw, y1 - fw, f0, f1, "ramka");
    krila.push([ot + fw, m - 0.04], [m + 0.04, d - fw]);
  } else krila.push([ot + fw, d - fw]);
  const s0 = f0 + kam * 0.012;
  const s1 = f1 - kam * 0.004;
  const sw = 0.055;
  krila.forEach(([k0, k1], i) => {
    const ky0 = y0 + fw;
    const ky1 = y1 - fw;
    kutiya(k0, k0 + sw, ky0, ky1, s0, s1, "ramka");
    kutiya(k1 - sw, k1, ky0, ky1, s0, s1, "ramka");
    kutiya(k0, k1, ky0, ky0 + sw, s0, s1, "ramka");
    kutiya(k0, k1, ky1 - sw, ky1, s0, s1, "ramka");
    const sc = (s0 + s1) / 2;
    kutiya(k0 + sw, k1 - sw, ky0 + sw, ky1 - sw, sc - 0.012, sc + 0.012, "staklo");
    const ha = krila.length === 2 ? (i === 0 ? k1 - sw / 2 : k0 + sw / 2) : k1 - sw / 2;
    const hy = (ky0 + ky1) / 2;
    kutiya(ha - 0.011, ha + 0.011, hy - 0.02, hy + 0.02, s1, s1 + kam * 0.02, "ramka");
    kutiya(ha - 0.009, ha + 0.009, hy - 0.13, hy + 0.012, s1 + kam * 0.02, s1 + kam * 0.038, "ramka");
  });
  // перваз отвътре (с „уши“ в страничните ръбове) и ламарина отвън
  kutiya(ot - 0.05, d + 0.05, y0 - 0.022, y0 + 0.004, f1, vatr + kam * 0.045, "pervaz");
  kutiya(ot, d, y0 - 0.03, y0 - 0.002, f0, vanka - kam * 0.035, "kapak");

  // завеси: плътни отстрани + тънко перде по цялата ширина; над плота щора
  const staia = p.stai.find((x) => x.id === w.lice[strana]);
  if (!staia || staia.pod !== "darvo") return;
  if (o.sil > 0.95) {
    kutiya(ot - 0.04, d + 0.04, y1 - 0.3, y1 + 0.05, vatr + kam * 0.005, vatr + kam * 0.03, "zavesi");
    kutiya(ot - 0.04, d + 0.04, y1 - 0.315, y1 - 0.3, vatr + kam * 0.003, vatr + kam * 0.034, "vrata");
    return;
  }
  const [e0, e1] = obhvat(staia, hor);
  const cz = vatr + kam * 0.1;
  const l0 = Math.max(e0 + 0.03, ot - 0.3);
  const r1 = Math.min(e1 - 0.03, d + 0.3);
  const gore = 2.4;
  kutiya(l0, r1, gore, gore + 0.014, cz - 0.02, cz + 0.02, "metalMebeli");
  zavesa(s, P, N, l0 + 0.04, r1 - 0.04, 0.02, gore, cz - kam * 0.045, kam, "tyul", 0.012, 0.07);
  if (ot + 0.16 - l0 > 0.15) zavesa(s, P, N, l0, ot + 0.16, 0.012, gore, cz, kam, "zavesi", 0.026, 0.11);
  if (r1 - (d - 0.16) > 0.15) zavesa(s, P, N, d - 0.16, r1, 0.012, gore, cz, kam, "zavesi", 0.026, 0.11);
}

// Нагъната завеса с гладки нормали (гънка на всеки 11 см).
function zavesa(s: Sbori, P: (a: number, y: number, c: number) => V3, N: (na: number, ny: number, nc: number) => V3, a0: number, a1: number, y0: number, y1: number, c: number, kam: number, mat: MatId, amp: number, per: number) {
  const sb = sbor(s, mat);
  const n = Math.max(8, Math.ceil((a1 - a0) / 0.028));
  let pred: [number, number] | null = null;
  for (let i = 0; i <= n; i++) {
    const a = a0 + ((a1 - a0) * i) / n;
    const ph = (2 * Math.PI * (a - a0)) / per;
    const off = amp * (1 + Math.sin(ph));
    const doff = ((amp * 2 * Math.PI) / per) * Math.cos(ph);
    const cc = c + kam * off;
    const na = -doff;
    const nc = kam;
    const l = Math.hypot(na, nc);
    const nn = N(na / l, 0, nc / l);
    const dolu = sb.vrah(P(a, y0, cc), nn, [a, y0]);
    const gore = sb.vrah(P(a, y1, cc), nn, [a, y1]);
    if (pred) {
      const [pd, pg] = pred;
      // обхождане спрямо нормалата, за да е лицевата страна към стаята
      const A = P(a - (a1 - a0) / n, y0, cc);
      const B = P(a, y0, cc);
      const C = P(a, y1, cc);
      const e1 = [B[0] - A[0], B[1] - A[1], B[2] - A[2]];
      const e2 = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
      const cr = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
      if (cr[0] * nn[0] + cr[1] * nn[1] + cr[2] * nn[2] >= 0) {
        sb.tri(pd, dolu, gore);
        sb.tri(pd, gore, pg);
      } else {
        sb.tri(pd, gore, dolu);
        sb.tri(pd, pg, gore);
      }
    }
    pred = [dolu, gore];
  }
}

// ───────── врата: каса, обшивки, крило, дръжки ─────────

function vrata(o: StenaOtvor, info: Otvor | undefined, w: Stena, hor: boolean, c0: number, c1: number, kutiya: KutiyaFn, ekstra: Ekstra) {
  const vhodna = o.vid === "vhodna";
  const mat: MatId = vhodna ? "vhodna" : "vrata";
  const jt = 0.03;
  const { ot, do: d, v: vis } = o;
  kutiya(ot, ot + jt, 0, vis, c0, c1, mat);
  kutiya(d - jt, d, 0, vis, c0, c1, mat);
  kutiya(ot, d, vis - jt, vis, c0, c1, mat);
  const cw = 0.07;
  for (const strana of ["minus", "plus"] as const) {
    if (!w.lice[strana]) continue;
    const cf = strana === "minus" ? c0 : c1;
    const cv = strana === "minus" ? c0 - 0.012 : c1 + 0.012;
    kutiya(ot - cw, ot + 0.004, 0, vis + cw, cf, cv, "vrata");
    kutiya(d - 0.004, d + cw, 0, vis + cw, cf, cv, "vrata");
    kutiya(ot - cw, d + cw, vis - 0.004, vis + cw, cf, cv, "vrata");
  }
  // крилото: отворено ~87°, почти до стената, към стаята, към която се отваря (входната е затворена)
  const sgn = info?.kam && info.kam === w.lice.plus ? 1 : -1;
  const panta = info?.panta ?? "nachalo";
  const th = vhodna ? 0.065 : 0.04;
  const dirA = panta === "nachalo" ? 1 : -1;
  const aH = panta === "nachalo" ? ot + jt : d - jt;
  const cH = sgn > 0 ? c1 : c0;
  const L = d - ot - 2 * jt - 0.004;
  const phi = vhodna ? 0 : 1.52;
  const da = dirA * Math.cos(phi);
  const dc = sgn * Math.sin(phi);
  const rot = Math.atan2(dc, da) - Math.atan2(0, dirA);
  const ta = sgn * Math.sin(rot); // (0, −sgn) завъртяно на rot
  const tc = -sgn * Math.cos(rot);
  const svyat = (a: number, c: number): [number, number] => (hor ? [a, c] : [c, a]);
  const posoka = (va: number, vc: number): [number, number] => (hor ? [va, vc] : [vc, va]);
  const [ux, uz] = posoka(da, dc);
  const [tx, tz] = posoka(ta, tc);
  const k = tx * -uz + tz * ux >= 0 ? 1 : -1;
  const [hx, hz] = svyat(aH, cH);
  const st = stil().vrata;
  const vidK: VidKrilo = vhodna ? "vhodna" : st === "staklo" ? (o.id === "v-dnevna" ? "staklo" : "paneli") : st;
  const kr = kriloChasti(L, vis - jt - 0.011, th, vidK, mat, "metalSmesitel");
  for (const c of kr) c.g.translate(0, 0, (k * th) / 2);
  if (vhodna) {
    const [ox, oz] = posoka(dirA * Math.cos(1.5), sgn * Math.sin(1.5));
    ekstra.vhodna = { chasti: kr, x: hx, z: hz, y: 0.008, zatvoreno: Math.atan2(-uz, ux), otvoreno: Math.atan2(-oz, ox) };
    return;
  }
  postaviKrilo(kr, hx, hz, ux, uz, 0.008);
  for (const c of kr) {
    svetovniUv(c.g);
    c.svoiUv = true;
  }
  // крилото на WC е отделно: скрива се, докато си вътре (иначе закрива помещението)
  (o.id === "v-wc" ? ekstra.wcKrilo : ekstra.chasti).push(...kr);
}

// ───────── подове, тавани, меките ъгли ─────────

function podove(s: Sbori, tavan: Sbori, p: Proekt) {
  const vrati = p.otvori.filter((o) => o.sil < 0.01);
  for (const st of p.stai) {
    const mat: MatId = st.pod === "darvo" ? "pod" : "podBanya";
    const o: V3 = [st.r.x0, 0, st.r.y0];
    const chasti = st.chasti.length ? st.chasti : [st.r];
    for (const ch of chasti) {
      sbor(s, mat).quad([ch.x0, 0, ch.y0], [ch.x1, 0, ch.y0], [ch.x1, 0, ch.y1], [ch.x0, 0, ch.y1], [0, 1, 0], o);
      sbor(tavan, "boyaTavan").quad([ch.x0, H, ch.y0], [ch.x1, H, ch.y0], [ch.x1, H, ch.y1], [ch.x0, H, ch.y1], [0, -1, 0]);
      // четирите ръба: [по оста, неподвижна координата, посока навътре, хоризонтален?]
      const rabove: [Interval, number, number, boolean][] = [
        [[ch.x0, ch.x1], ch.y0, 1, true],
        [[ch.x0, ch.x1], ch.y1, -1, true],
        [[ch.y0, ch.y1], ch.x0, 1, false],
        [[ch.y0, ch.y1], ch.x1, -1, false],
      ];
      for (const [iv, k, nav, h] of rabove) {
        const obshti: Interval[] = chasti
          .filter((q) => q !== ch)
          .filter((q) => (h ? Math.abs((nav > 0 ? q.y1 : q.y0) - k) < 1e-3 : Math.abs((nav > 0 ? q.x1 : q.x0) - k) < 1e-3))
          .map((q): Interval => (h ? [q.x0, q.x1] : [q.y0, q.y1]));
        const dupki = vrati
          .filter((v) => (v.stena === "h") === h && Math.abs(v.liniya - k) < 0.2)
          .map((v): Interval => [v.c - v.sh / 2, v.c + v.sh / 2]);
        for (const [i0, i1] of bez([iv], [...obshti, ...dupki])) {
          aoIvica(s, i0, i1, k, nav, h, 0.002, 0.26, 1);
          aoIvica(tavan, i0, i1, k, nav, h, H - 0.002, 0.2, -1);
        }
      }
    }
  }
}

function aoIvica(s: Sbori, i0: number, i1: number, k: number, nav: number, h: boolean, y: number, shir: number, ny: number) {
  const k2 = k + nav * shir;
  const T = (a: number, c: number): V3 => (h ? [a, y, c] : [c, y, a]);
  sbor(s, "ao").quad(T(i0, k), T(i1, k), T(i1, k2), T(i0, k2), [0, ny, 0], [0, 0, 0], [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
  ]);
}

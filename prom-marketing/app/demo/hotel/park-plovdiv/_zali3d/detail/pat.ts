/* Пътеката в залата: решетка от свободни места, търсене на път около столовете и масите,
   точките по пода „ела тук“. Чиста геометрия без three.js, за да се тества. */

import { kutiiOborudvane, kutiyaMasa, kutiyaMesto, oborudvane, podredi, vidimiMesta } from "../podredbi";
import type { Ekstri, PodredbaKey, ZalaKey } from "../tipove";

export interface XZ {
  x: number;
  z: number;
}
export interface Prep {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
}

const KL = 0.1;
/** колко място иска човек от всяка страна */
const TYALO = 0.2;
const DO_STENA = 0.42;

export class Pod {
  private nx: number;
  private nz: number;
  private zaeto: Uint8Array;

  constructor(
    private sh: number,
    private d: number,
    prep: Prep[],
  ) {
    this.nx = Math.ceil(sh / KL);
    this.nz = Math.ceil(d / KL);
    this.zaeto = new Uint8Array(this.nx * this.nz);
    for (let j = 0; j < this.nz; j++)
      for (let i = 0; i < this.nx; i++) {
        const x = (i + 0.5) * KL;
        const z = (j + 0.5) * KL;
        const stena = x < DO_STENA || z < DO_STENA - 0.1 || x > sh - DO_STENA || z > d - DO_STENA;
        if (stena || prep.some((p) => x > p.x0 - TYALO && x < p.x1 + TYALO && z > p.z0 - TYALO && z < p.z1 + TYALO)) this.zaeto[j * this.nx + i] = 1;
      }
  }

  private kl(p: XZ) {
    const i = Math.min(this.nx - 1, Math.max(0, Math.floor(p.x / KL)));
    const j = Math.min(this.nz - 1, Math.max(0, Math.floor(p.z / KL)));
    return j * this.nx + i;
  }

  private tochka(k: number): XZ {
    return { x: ((k % this.nx) + 0.5) * KL, z: (Math.floor(k / this.nx) + 0.5) * KL };
  }

  svoboden(p: XZ) {
    return p.x > 0 && p.z > 0 && p.x < this.sh && p.z < this.d && !this.zaeto[this.kl(p)];
  }

  /** Най-близкото свободно място до r метра. */
  blizo(p: XZ, r = 1): XZ | null {
    if (this.svoboden(p)) return p;
    let nai: XZ | null = null;
    let dn = r * r;
    for (let k = 0; k < this.zaeto.length; k++) {
      if (this.zaeto[k]) continue;
      const t = this.tochka(k);
      const q = (t.x - p.x) ** 2 + (t.z - p.z) ** 2;
      if (q < dn) {
        dn = q;
        nai = t;
      }
    }
    return nai;
  }

  private vizhda(a: XZ, b: XZ) {
    const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / (KL * 0.5));
    for (let i = 1; i < n; i++) if (!this.svoboden({ x: a.x + ((b.x - a.x) * i) / n, z: a.z + ((b.z - a.z) * i) / n })) return false;
    return true;
  }

  /** Път от a до b около мебелите; null — не може да се стигне. */
  pat(a: XZ, b: XZ): XZ[] | null {
    const ot = this.blizo(a, 1.6);
    const cel = this.blizo(b, 0.8);
    if (!ot || !cel) return null;
    const s = this.kl(ot);
    const e = this.kl(cel);
    const n = this.zaeto.length;
    const g = new Float32Array(n).fill(Infinity);
    const ot2 = new Int32Array(n).fill(-1);
    // кофи по цена (Dijkstra с дискретни стъпки) — просто и бързо за ~14 000 клетки
    const kofi: number[][] = [[s]];
    g[s] = 0;
    for (let c = 0; c < kofi.length; c++) {
      for (const k of kofi[c] ?? []) {
        if (Math.round(g[k] * 5) !== c) continue;
        if (k === e) c = kofi.length;
        const i = k % this.nx;
        const j = (k - i) / this.nx;
        for (let dj = -1; dj <= 1; dj++)
          for (let di = -1; di <= 1; di++) {
            const x = i + di;
            const z = j + dj;
            if ((!di && !dj) || x < 0 || z < 0 || x >= this.nx || z >= this.nz) continue;
            const q = z * this.nx + x;
            if (this.zaeto[q] || (di && dj && (this.zaeto[j * this.nx + x] || this.zaeto[z * this.nx + i]))) continue;
            const ng = g[k] + (di && dj ? 1.4 : 1);
            if (ng < g[q] - 1e-4) {
              g[q] = ng;
              ot2[q] = k;
              (kofi[Math.round(ng * 5)] ??= []).push(q);
            }
          }
      }
    }
    if (e !== s && ot2[e] < 0) return null;
    const lin: XZ[] = [cel];
    for (let k = ot2[e]; k >= 0 && k !== s; k = ot2[k]) lin.push(this.tochka(k));
    lin.push(ot);
    lin.reverse();
    // опъване на конеца: махаме точките, без които пак се минава
    const r: XZ[] = [a];
    let i = 0;
    while (i < lin.length - 1) {
      let j = lin.length - 1;
      while (j > i + 1 && !this.vizhda(lin[i], lin[j])) j--;
      r.push(lin[j]);
      i = j;
    }
    return r;
  }
}

/** Всичко, около което се минава при тази подредба. */
export function prepyatstviya(zala: ZalaKey, podredba: PodredbaKey, gosti: number, ekstri: Ekstri, drugi: Prep[]): Prep[] {
  const r = podredi(zala, podredba);
  const n = vidimiMesta(zala, podredba, gosti);
  const ob = kutiiOborudvane(zala).filter((k) => (k.ime === "флипчарт" ? ekstri.flipchart : k.ime === "колона" ? ekstri.mikrofoni : k.ime === "кафе" ? ekstri.kafe : true));
  return [...r.mesta.slice(0, n).map(kutiyaMesto), ...r.masi.filter((m) => m.vinagi || m.mesta.some((i) => i < n)).map(kutiyaMasa), ...ob, ...drugi];
}

/** Точките по пода: по пътеките и по краищата; само свободните, до които се стига. */
export function tochki(zala: ZalaKey, pod: Pod): XZ[] {
  const { cx, sh, d, golyama } = oborudvane(zala);
  const vhod = { x: cx, z: d - 0.9 };
  const r: XZ[] = [];
  const kand: XZ[] = [vhod];
  for (const u of golyama ? [0.82, 0.64, 0.46, 0.3, 0.145] : [0.68, 0.45, 0.2]) kand.push({ x: cx, z: d * u });
  for (const x of [0.75, sh - 0.75]) for (const u of golyama ? [0.8, 0.5, 0.2] : [0.82, 0.22]) kand.push({ x, z: d * u });
  for (const k of kand) {
    const p = pod.blizo(k, 0.35);
    if (!p || r.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < 1.1)) continue;
    if (p !== vhod && !pod.pat(vhod, p)) continue;
    r.push(p);
  }
  return r;
}

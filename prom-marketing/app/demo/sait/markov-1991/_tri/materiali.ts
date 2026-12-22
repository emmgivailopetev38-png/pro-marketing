/* Материалите на месарницата, по снимките на продуктите: обвивки (плесен, черво, пушена кора),
   срезове с мазнина, бук, инокс, хартия. Прави се само това, което сцената наистина ползва. */

import * as THREE from "three";
import { clamp, fbm, kletki, mix, napravi, rng, smooth, tileNoise, type Karti, type RGB } from "./karti";

type Obvivka = { osnova: RGB; vtori: RGB; prag: number; gub: number; dalb: number; grap: number; zarna?: RGB };

/* osnova → vtori по облачен шум; gub = гънки по дължината; zarna = трохи подправка или мазнина */
const OBVIVKI = {
  plesen: { osnova: [0.36, 0.25, 0.22], vtori: [0.78, 0.76, 0.72], prag: 0.46, gub: 0.5, dalb: 0.012, grap: 0.92 },
  lukanka: { osnova: [0.27, 0.11, 0.08], vtori: [0.62, 0.52, 0.46], prag: 0.6, gub: 0.8, dalb: 0.014, grap: 0.78 },
  tamno: { osnova: [0.2, 0.07, 0.05], vtori: [0.36, 0.14, 0.09], prag: 0.5, gub: 1, dalb: 0.018, grap: 0.6 },
  portokal: { osnova: [0.64, 0.14, 0.05], vtori: [0.74, 0.23, 0.09], prag: 0.5, gub: 0.35, dalb: 0.004, grap: 0.34 },
  bledo: { osnova: [0.7, 0.52, 0.44], vtori: [0.84, 0.72, 0.62], prag: 0.5, gub: 0.6, dalb: 0.01, grap: 0.55 },
  varena: { osnova: [0.6, 0.17, 0.08], vtori: [0.72, 0.27, 0.14], prag: 0.52, gub: 0.25, dalb: 0.003, grap: 0.32 },
  piper: { osnova: [0.44, 0.1, 0.04], vtori: [0.62, 0.22, 0.07], prag: 0.45, gub: 0.2, dalb: 0.022, grap: 0.85, zarna: [0.72, 0.42, 0.14] },
  pusheno: { osnova: [0.26, 0.1, 0.05], vtori: [0.5, 0.24, 0.11], prag: 0.45, gub: 0.3, dalb: 0.014, grap: 0.6, zarna: [0.16, 0.07, 0.04] },
  surovo: { osnova: [0.54, 0.17, 0.15], vtori: [0.66, 0.29, 0.25], prag: 0.5, gub: 0.1, dalb: 0.008, grap: 0.42, zarna: [0.9, 0.76, 0.7] },
  kayma: { osnova: [0.6, 0.09, 0.07], vtori: [0.72, 0.19, 0.14], prag: 0.5, gub: 0.1, dalb: 0.006, grap: 0.4, zarna: [0.92, 0.7, 0.62] },
} satisfies Record<string, Obvivka>;

/* meso, maznina: цветове; k: колко клетки; golyam: дял на парченцата; zhili: мраморни жилки */
type Srez = { meso: RGB; maznina: RGB; k: number; golyam: number; zhili: number; rab: RGB };
const SREZOVE = {
  lukanka: { meso: [0.4, 0.08, 0.07], maznina: [0.84, 0.62, 0.56], k: 20, golyam: 0.34, zhili: 0.1, rab: [0.24, 0.09, 0.07] },
  shpek: { meso: [0.52, 0.09, 0.1], maznina: [0.93, 0.8, 0.76], k: 9, golyam: 0.46, zhili: 0.05, rab: [0.5, 0.4, 0.36] },
  zagrebski: { meso: [0.55, 0.13, 0.12], maznina: [0.9, 0.7, 0.66], k: 22, golyam: 0.42, zhili: 0.15, rab: [0.62, 0.52, 0.46] },
  shpekov: { meso: [0.56, 0.12, 0.13], maznina: [0.93, 0.74, 0.7], k: 14, golyam: 0.44, zhili: 0.2, rab: [0.5, 0.16, 0.06] },
  kamchia: { meso: [0.72, 0.37, 0.36], maznina: [0.95, 0.82, 0.78], k: 12, golyam: 0.33, zhili: 0, rab: [0.76, 0.2, 0.08] },
  hamburg: { meso: [0.7, 0.4, 0.36], maznina: [0.9, 0.7, 0.64], k: 26, golyam: 0.34, zhili: 0, rab: [0.76, 0.2, 0.08] },
  babe: { meso: [0.36, 0.17, 0.15], maznina: [0.74, 0.56, 0.49], k: 10, golyam: 0.5, zhili: 0.3, rab: [0.76, 0.6, 0.52] },
  vrat: { meso: [0.5, 0.08, 0.09], maznina: [0.92, 0.77, 0.66], k: 5, golyam: 0.1, zhili: 1, rab: [0.3, 0.16, 0.1] },
  presen: { meso: [0.6, 0.2, 0.19], maznina: [0.94, 0.8, 0.75], k: 5, golyam: 0.08, zhili: 0.7, rab: [0.92, 0.8, 0.74] },
  dimlyano: { meso: [0.72, 0.31, 0.3], maznina: [0.9, 0.72, 0.64], k: 4, golyam: 0.06, zhili: 0.45, rab: [0.42, 0.18, 0.08] },
} satisfies Record<string, Srez>;

function obvivka(o: Obvivka, n: number, seed: number): Karti {
  const obl = fbm(3, 3, 5, seed);
  const gub = fbm(14, 3, 3, seed + 7);
  const fin = tileNoise(90, 90, seed + 9);
  const zr = kletki(o.zarna ? 26 : 2, seed + 11);
  return napravi(n, [0.5, 0.5], o.dalb, (u, v) => {
    const a = obl(u, v);
    const g = gub(u, v);
    const f = fin(u, v);
    const m = smooth(o.prag - 0.12, o.prag + 0.12, a + (f - 0.5) * 0.14 + (g - 0.5) * 0.25 * o.gub);
    let c = mix(o.osnova, o.vtori, m);
    let h = 0.4 + (g - 0.5) * o.gub * 0.9 + (f - 0.5) * 0.12 + m * 0.08;
    let rough = o.grap + (a - 0.5) * 0.16 + (f - 0.5) * 0.08;
    if (o.zarna) {
      const [d, s] = zr(u, v);
      const z = 1 - smooth(0.12 + s * 0.24, 0.2 + s * 0.3, d);
      c = mix(c, o.zarna, z * 0.75);
      h += z * 0.35;
      rough += z * 0.06;
    }
    const t = 0.88 + f * 0.24;
    return [clamp(c[0] * t), clamp(c[1] * t), clamp(c[2] * t), clamp(h), clamp(rough)];
  });
}

/** Срезът покрива цялата текстура: центърът е 0,5/0,5, кората е на радиус 0,5. */
function srez(o: Srez, n: number, seed: number): Karti {
  const kl = kletki(o.k, seed);
  const ed = kletki(o.k * 2 + 1, seed + 5);
  const izv = fbm(4, 4, 4, seed + 1);
  const izv2 = fbm(5, 5, 3, seed + 2);
  const fin = tileNoise(80, 80, seed + 3);
  const k = napravi(n, [1, 1], 0.006, (u, v) => {
    const wx = (izv(u, v) - 0.5) * 0.16;
    const wy = (izv2(u, v) - 0.5) * 0.16;
    const [d, g] = kl(u + wx, v + wy);
    const [d2, g2] = ed(u + wx * 0.6, v + wy * 0.6);
    const r1 = g < o.golyam * 1.5 ? 0.22 + g * 0.4 : 0;
    const r2 = g2 < o.golyam ? 0.2 + g2 * 0.5 : 0;
    let maz = Math.max(1 - smooth(r1 - 0.07, r1 + 0.05, d), (1 - smooth(r2 - 0.08, r2 + 0.06, d2)) * 0.85);
    if (!r1 && !r2) maz = 0;
    if (o.zhili) {
      const q = izv(u * 1 + 0.31, v + 0.17);
      const p = izv2(v + 0.4, u + 0.2);
      const zh = Math.max(1 - smooth(0.0, 0.045, Math.abs(q - 0.5)), (1 - smooth(0, 0.03, Math.abs(p - 0.48))) * 0.8);
      maz = Math.max(maz, zh * clamp(o.zhili * 1.2) * smooth(0.28, 0.46, izv(v, u)));
    }
    const f = fin(u, v);
    const t = 0.82 + izv2(v, u) * 0.36;
    let c = mix([o.meso[0] * t, o.meso[1] * t, o.meso[2] * t], o.maznina, maz * 0.92);
    const rr = Math.hypot(u - 0.5, v - 0.5);
    c = mix(c, o.rab, smooth(0.47, 0.492, rr));
    const q = 0.94 + f * 0.12;
    return [clamp(c[0] * q), clamp(c[1] * q), clamp(c[2] * q), clamp(0.5 + maz * 0.3 + (f - 0.5) * 0.2), clamp(0.44 - maz * 0.08 + (f - 0.5) * 0.14)];
  });
  return k;
}

/** Царска сланина и бузи отстрани: пластове месо и мазнина. */
function plastove(n: number, seed: number, posledno: RGB): Karti {
  const izv = fbm(3, 3, 4, seed);
  const fin = tileNoise(70, 30, seed + 3);
  const izv2 = fbm(4, 6, 4, seed + 9);
  // неравни пластове: дебела мазнина горе, тънки прекъснати жилки в месото
  const kade: [number, number, number][] = [[0.0, 0.07, 0.8], [0.2, 0.25, 0.75], [0.4, 0.52, 1], [0.64, 0.67, 0.7], [0.76, 0.97, 1]];
  return napravi(n, [1, 1], 0.005, (u, v) => {
    const y = v + (izv(u, 0.2) - 0.5) * 0.3 + (izv2(u, v) - 0.5) * 0.2;
    let maz = 0;
    for (const [a, b, s] of kade) maz = Math.max(maz, smooth(a - 0.02, a + 0.03, y) * (1 - smooth(b - 0.02, b + 0.03, y)) * (s < 1 ? s * smooth(0.36, 0.52, izv2(v, u)) : 1));
    const t = 0.85 + izv(v, u) * 0.3;
    let c = mix([0.62 * t, 0.17 * t, 0.17 * t], [0.93, 0.8, 0.73], maz);
    c = mix(c, posledno, Math.max(smooth(0.955, 0.985, v), smooth(0.97, 0.99, Math.abs(u - 0.5) * 2)));
    const f = fin(u, v);
    return [clamp(c[0]), clamp(c[1]), clamp(c[2]), clamp(0.5 + maz * 0.15 + (f - 0.5) * 0.3), clamp(0.42 + (f - 0.5) * 0.15)];
  });
}

export function buk(n: number, seed: number, osn: RGB = [0.74, 0.55, 0.37]): Karti {
  const warp = fbm(3, 2, 3, seed);
  const vl = fbm(70, 3, 3, seed + 2);
  const por = tileNoise(130, 16, seed + 4);
  return napravi(n, [0.7, 1.4], 0.002, (u, v) => {
    const ring = (((u * 5 + warp(u, v) * 2.4) % 1) + 1) % 1;
    const late = smooth(0.5, 0.92, ring) * (1 - smooth(0.92, 1, ring));
    const f = vl(u, v);
    const p = smooth(0.74, 0.9, por(u, v));
    const t = 1 - late * 0.16 - (f - 0.5) * 0.24 - p * 0.18;
    return [clamp(osn[0] * t), clamp(osn[1] * t * (1 - late * 0.05)), clamp(osn[2] * t * (1 - late * 0.1)), clamp(0.7 - p * 0.4 - f * 0.1), clamp(0.6 + (f - 0.5) * 0.16 + p * 0.1)];
  });
}

/** Щампован картон: ситна ленена шарка върху плътен цвят. */
export function karton(n: number, osn: RGB, seed = 12): Karti {
  const obl = fbm(4, 4, 4, seed);
  const fin = tileNoise(96, 96, seed + 1);
  return napravi(n, [0.5, 0.5], 0.0035, (u, v) => {
    const l = Math.sin(u * Math.PI * 2 * 64) * 0.5 + Math.sin(v * Math.PI * 2 * 64) * 0.5;
    const f = fin(u, v);
    const t = 0.94 + l * 0.05 + (obl(u, v) - 0.5) * 0.14 + (f - 0.5) * 0.08;
    return [clamp(osn[0] * t), clamp(osn[1] * t), clamp(osn[2] * t), clamp(0.5 + l * 0.3 + (f - 0.5) * 0.4), clamp(0.6 - l * 0.05 + (f - 0.5) * 0.12)];
  });
}

/** Плочки тип „метро“ в кремаво, с превръзка. */
function metro(n: number): Karti {
  const r = rng(4);
  const ton = Array.from({ length: 32 }, () => r());
  const obl = fbm(5, 5, 3, 8);
  return napravi(n, [1.6, 1.6], 0.012, (u, v) => {
    const j = Math.floor(v * 8);
    const x = u * 4 + (j % 2) * 0.5;
    const i = ((Math.floor(x) % 4) + 4) % 4;
    const fx = x - Math.floor(x);
    const fy = v * 8 - j;
    const d = Math.min(Math.min(fx, 1 - fx) * 0.4, Math.min(fy, 1 - fy) * 0.2);
    const vatre = smooth(0.003, 0.006, d);
    const vis = smooth(0.003, 0.022, d);
    const t = 0.94 + ton[(j * 4 + i) % 32] * 0.08 + (obl(u, v) - 0.5) * 0.05;
    const c = mix([0.5, 0.46, 0.42], [0.86 * t, 0.82 * t, 0.74 * t], vatre);
    return [clamp(c[0]), clamp(c[1]), clamp(c[2]), vis * 0.9 + obl(v, u) * 0.06, vatre ? 0.2 + obl(u, v) * 0.1 : 0.9];
  });
}

export type Obv = keyof typeof OBVIVKI;
export type Srz = keyof typeof SREZOVE;
export type Klyuch = `o:${Obv}` | `s:${Srz}` | "slanina" | "buza" | "buk" | "daska" | "metro" | "inoks" | "penka" | "cherna" | "kanap" | "zeleno" | "lyuto" | "chesan" | "etiket" | "zlato";

const st = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(o);
const sKarti = (k: Karti, o: THREE.MeshStandardMaterialParameters = {}) => st({ ...k, roughness: 1, ...o });

export class Materiali {
  private sklad = new Map<Klyuch, THREE.MeshStandardMaterial>();
  constructor(private telefon: boolean) {}

  vzemi(k: Klyuch): THREE.MeshStandardMaterial {
    let m = this.sklad.get(k);
    if (!m) this.sklad.set(k, (m = this.napravi(k)));
    return m;
  }

  private napravi(k: Klyuch) {
    const n = this.telefon ? 192 : 256;
    if (k.startsWith("o:")) return sKarti(obvivka(OBVIVKI[k.slice(2) as Obv], n, k.length * 13 + k.charCodeAt(3)));
    if (k.startsWith("s:")) return sKarti(srez(SREZOVE[k.slice(2) as Srz], n, k.length * 7 + k.charCodeAt(3)));
    switch (k) {
      case "slanina":
        return sKarti(plastove(n, 21, [0.42, 0.15, 0.05]));
      case "buza":
        return sKarti(plastove(n, 33, [0.3, 0.17, 0.1]));
      case "buk":
        return sKarti(buk(n * 2, 3));
      case "daska":
        return sKarti(buk(n * 2, 9, [0.4, 0.25, 0.15]));
      case "metro":
        return sKarti(metro(n * 2));
      case "inoks":
        return st({ color: "#b3aca5", metalness: 1, roughness: 0.36 });
      case "penka":
        return st({ color: "#dedad2", roughness: 0.7 });
      case "cherna":
        return st({ color: "#191716", roughness: 0.55 });
      case "kanap":
        return st({ color: "#cdb68c", roughness: 0.95 });
      case "zeleno":
        return st({ color: "#ffffff", vertexColors: true, roughness: 0.62, side: THREE.DoubleSide });
      case "lyuto":
        return st({ color: "#9c1410", roughness: 0.24 });
      case "chesan":
        return st({ color: "#e6dccb", roughness: 0.55 });
      case "zlato":
        return st({ color: "#d2a75c", metalness: 1, roughness: 0.32 });
      default:
        return st({ color: "#ffffff", roughness: 0.55 });
    }
  }
}

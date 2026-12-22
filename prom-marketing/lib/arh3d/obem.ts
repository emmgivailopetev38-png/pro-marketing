// Светлинният обем: малка 3D решетка (~12 см) с осветеността във всяка точка от
// въздуха. Смята се веднъж на процесора, на порции, и после струва по две
// четения от текстура на пиксел, затова върви и на телефон. Вътре има:
// небето (през прозорците или отгоре, когато къщата е отворена), слънцето,
// отразено от подове и стени, лампите и няколко отскока с цвета на материалите.
// Така ъглите, местата под мебелите и дълбочината на стаята потъмняват сами.

import type { ObemRezultat, ObemVhod } from "./obem-tipove";
import { kamTeksturi } from "./obem-teksturi";
import { vokseli } from "./obem-vokseli";

export type { Mrezha, ObemRezultat, ObemVhod } from "./obem-tipove";

const NEBE = -1;
const ZEMYA = -2;

function posoki(n: number, zavoi: number): Float32Array {
  const out = new Float32Array(n * 3);
  const g = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < n; i++) {
    const y = 1 - (2 * (i + 0.5)) / n;
    const r = Math.sqrt(1 - y * y);
    const a = g * i + zavoi;
    // лек наклон по набор, за да не съвпадат слоевете
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const t = zavoi * 0.37;
    const c = Math.cos(t);
    const s = Math.sin(t);
    out[i * 3] = x;
    out[i * 3 + 1] = y * c - z * s;
    out[i * 3 + 2] = y * s + z * c;
  }
  return out;
}

// Работата е на порции: yield на всеки няколко милисекунди.
export function* smetniObem(v: ObemVhod): Generator<void, ObemRezultat, void> {
  const { nx, ny, nz, NY, SY, SZ, SX, N, a, X0, Z0, plat, alb, vatreE } = yield* vokseli(v);

  // ── клетките от въздуха, които са близо до повърхност ──
  const PLT = 0.55;
  const nomer = new Int32Array(N).fill(-1);
  const kletki: number[] = [];
  const sas = [SX, -SX, SY, -SY, SZ, -SZ];
  for (let z = 0; z < nz; z++) {
    for (let y = 1; y <= ny; y++)
      for (let x = 0; x < nx; x++) {
        const k = x + y * SY + z * SZ;
        if (plat[k] >= PLT) continue;
        let blizo = false;
        for (let dz = -2; dz <= 2 && !blizo; dz++)
          for (let dy = -2; dy <= 2 && !blizo; dy++)
            for (let dx = -2; dx <= 2; dx++) {
              const xx = x + dx;
              const yy = y + dy;
              const zz = z + dz;
              if (xx < 0 || zz < 0 || yy < 0 || xx >= nx || zz >= nz || yy >= NY) continue;
              if (plat[xx + yy * SY + zz * SZ] > 0.2) {
                blizo = true;
                break;
              }
            }
        if (blizo) {
          nomer[k] = kletki.length;
          kletki.push(k);
        }
      }
    yield;
  }

  // ── лъчите ──
  const K = v.lachi;
  const NAB = 64;
  const dirs = Array.from({ length: NAB }, (_, i) => posoki(K, i * 2.39996));
  const M = kletki.length;
  const udar = new Int32Array(M * K);
  const marsh = (k: number, x: number, y: number, z: number, dx: number, dy: number, dz: number, prag: number): number => {
    let xi = x;
    let yi = y;
    let zi = z;
    let kk = k;
    const sx = dx > 0 ? 1 : -1;
    const sy = dy > 0 ? 1 : -1;
    const sz = dz > 0 ? 1 : -1;
    const tx = Math.abs(1 / (dx || 1e-9));
    const ty = Math.abs(1 / (dy || 1e-9));
    const tz = Math.abs(1 / (dz || 1e-9));
    let mx = tx * 0.5;
    let my = ty * 0.5;
    let mz = tz * 0.5;
    let natrupano = 0;
    for (let i = 0; i < 400; i++) {
      if (mx < my && mx < mz) {
        xi += sx;
        kk += sx;
        mx += tx;
        if (xi < 0 || xi >= nx) return dy > 0.02 ? NEBE : ZEMYA;
      } else if (my < mz) {
        yi += sy;
        kk += sy * SY;
        my += ty;
        if (yi < 0) return ZEMYA;
        if (yi >= NY) return NEBE;
      } else {
        zi += sz;
        kk += sz * SZ;
        mz += tz;
        if (zi < 0 || zi >= nz) return dy > 0.02 ? NEBE : ZEMYA;
      }
      const q = plat[kk];
      if (q > 0) {
        natrupano += q;
        if (natrupano >= prag) return kk;
      }
    }
    return NEBE;
  };
  const sl = v.slance.clone().normalize();
  const ogryato = new Float32Array(M);
  for (let i = 0; i < M; i++) {
    const k = kletki[i];
    const z = Math.floor(k / SZ);
    const y = Math.floor((k - z * SZ) / SY);
    const x = k - z * SZ - y * SY;
    const h = (x * 73856093) ^ (y * 19349663) ^ (z * 83492791);
    const d = dirs[(h >>> 3) & (NAB - 1)];
    const prag = 0.35 + 0.6 * (((h >>> 6) & 15) / 15);
    for (let j = 0; j < K; j++) udar[i * K + j] = marsh(k, x, y, z, d[j * 3], d[j * 3 + 1], d[j * 3 + 2], prag);
    ogryato[i] = marsh(k, x, y, z, sl.x, sl.y, sl.z, 0.5) === NEBE ? 1 : 0;
    if ((i & 31) === 31) yield;
  }

  // ── осветеността: средна стойност и посока (L1) за всяка клетка ──
  const sr = new Float32Array(M * 3);
  const ps = new Float32Array(M * 9);
  const pryako = new Float32Array(M * 12); // от лампите, веднъж
  for (const l of v.lampi) {
    const lx = (l.x - X0) / a;
    const ly = l.y / a + 1;
    const lz = (l.z - Z0) / a;
    for (let i = 0; i < M; i++) {
      if ((i & 511) === 511) yield;
      const k = kletki[i];
      const z = Math.floor(k / SZ);
      const y = Math.floor((k - z * SZ) / SY);
      const x = k - z * SZ - y * SY;
      const dx = lx - x - 0.5;
      const dy = ly - y - 0.5;
      const dz = lz - z - 0.5;
      const dl = Math.hypot(dx, dy, dz) || 1e-3;
      const m = dl * a;
      if (m > 5) continue;
      const nx1 = dx / dl;
      const ny1 = dy / dl;
      const nz1 = dz / dl;
      let s = l.sila / (m * m + 0.06);
      if (l.nadolu) s *= 0.12 + 0.88 * Math.min(1, Math.max(0, (ny1 + 0.05) * 2));
      if (s < 0.002) continue;
      // стената спира лъча; последните ~25 см до лампата не се броят (абажурът)
      let svoboden = true;
      let nat = 0;
      const st = Math.floor(dl - 2);
      for (let q = 1; q < st; q++) {
        const kk = Math.floor(x + 0.5 + nx1 * q) + Math.floor(y + 0.5 + ny1 * q) * SY + Math.floor(z + 0.5 + nz1 * q) * SZ;
        nat += plat[kk] || 0;
        if (nat > 0.9) {
          svoboden = false;
          break;
        }
      }
      if (!svoboden) continue;
      const e = s / (4 * Math.PI);
      for (let c = 0; c < 3; c++) {
        const ec = e * v.lampaCvyat[c];
        pryako[i * 12 + c] += ec;
        pryako[i * 12 + 3 + c * 3] += ec * nx1;
        pryako[i * 12 + 4 + c * 3] += ec * ny1;
        pryako[i * 12 + 5 + c * 3] += ec * nz1;
      }
    }
    yield;
  }
  const izl = new Float32Array(N * 3); // какво излъчва всеки плътен воксел
  const slE = [0, 1, 2].map((c) => v.slanceSila * v.slanceCvyat[c]);
  const zemyaL = [0, 1, 2].map((c) => (v.teren[c] * (slE[c] * Math.max(0, sl.y) + Math.PI * v.nebe[c] * 0.8)) / Math.PI);
  const nebeOt = (dy: number) => 0.55 + 0.45 * Math.max(0, dy);
  for (let ot = 0; ot < 5; ot++) {
    sr.fill(0);
    ps.fill(0);
    for (let i = 0; i < M; i++) {
      const k = kletki[i];
      const z = Math.floor(k / SZ);
      const y = Math.floor((k - z * SZ) / SY);
      const x = k - z * SZ - y * SY;
      const h = (x * 73856093) ^ (y * 19349663) ^ (z * 83492791);
      const d = dirs[(h >>> 3) & (NAB - 1)];
      for (let j = 0; j < K; j++) {
        const u = udar[i * K + j];
        const dx = d[j * 3];
        const dy = d[j * 3 + 1];
        const dz = d[j * 3 + 2];
        for (let c = 0; c < 3; c++) {
          const L = u >= 0 ? izl[u * 3 + c] : u === NEBE ? v.nebe[c] * nebeOt(dy) : zemyaL[c];
          sr[i * 3 + c] += L;
          ps[i * 9 + c * 3] += L * dx;
          ps[i * 9 + c * 3 + 1] += L * dy;
          ps[i * 9 + c * 3 + 2] += L * dz;
        }
      }
      for (let c = 0; c < 3; c++) {
        sr[i * 3 + c] = sr[i * 3 + c] / K + pryako[i * 12 + c];
        for (let e = 0; e < 3; e++) ps[i * 9 + c * 3 + e] = ps[i * 9 + c * 3 + e] / K + pryako[i * 12 + 3 + c * 3 + e];
      }
      if ((i & 127) === 127) yield;
    }
    if (ot === 4) break;
    // повърхностите отразяват светлината от въздуха пред тях
    for (let k = 0; k < N; k++) {
      if ((k & 4095) === 4095) yield;
      if (plat[k] < 0.05) continue;
      let r = 0;
      const E = [0, 0, 0];
      const z = Math.floor(k / SZ);
      const y = Math.floor((k - z * SZ) / SY);
      const x = k - z * SZ - y * SY;
      for (let q = 0; q < 6; q++) {
        if ((q === 0 && x === nx - 1) || (q === 1 && x === 0) || (q === 2 && y === NY - 1) || (q === 3 && y === 0) || (q === 4 && z === nz - 1) || (q === 5 && z === 0)) continue;
        const i = nomer[k + sas[q]];
        if (i < 0) continue;
        r++;
        const os = q >> 1;
        const zn = q & 1 ? -1 : 1;
        const nl = zn * (os === 0 ? sl.x : os === 1 ? sl.y : sl.z);
        for (let c = 0; c < 3; c++) {
          E[c] += Math.max(0, Math.PI * (sr[i * 3 + c] + 2 * zn * ps[i * 9 + c * 3 + os])) + (nl > 0 ? ogryato[i] * slE[c] * nl : 0);
        }
      }
      if (r) for (let c = 0; c < 3; c++) izl[k * 3 + c] = (alb[k * 3 + c] * E[c]) / r / Math.PI;
    }
    yield;
  }

  return yield* kamTeksturi(v, { nx, ny, nz, SY, SZ, a, X0, Z0, vatreE, kletki, nomer, sas }, sr, ps);
}

export type ObemRabota = {
  spri: () => void;
  tiho: (da: boolean) => void; // само в свободното време на браузъра
  dovarshi: () => void; // остатъкът наведнъж
};

const PORCIYA = 10; // ms на порция: остава време за кадъра и за превъртането

// Пуска сметката на порции между кадрите.
export function pusniObem(v: ObemVhod, tiho: boolean, krai: (r: ObemRezultat) => void): ObemRabota {
  const g = smetniObem(v);
  const svoboden = typeof window.requestIdleCallback === "function";
  let spryan = false;
  let chas = 0;
  let idle = 0;
  const otkazhi = () => {
    if (chas) window.clearTimeout(chas);
    if (idle) window.cancelIdleCallback(idle);
    chas = idle = 0;
  };
  const naredi = () => {
    if (!tiho) chas = window.setTimeout(porciya, 0);
    else if (svoboden) idle = window.requestIdleCallback(porciya, { timeout: 1000 });
    else chas = window.setTimeout(porciya, 60);
  };
  const porciya = (d?: IdleDeadline) => {
    chas = idle = 0;
    const kray = performance.now() + (d && !d.didTimeout ? Math.min(PORCIYA, d.timeRemaining()) : PORCIYA);
    do {
      const r = g.next();
      if (r.done) {
        spryan = true;
        krai(r.value);
        return;
      }
    } while (performance.now() < kray);
    naredi();
  };
  naredi();
  return {
    spri: () => {
      spryan = true;
      otkazhi();
    },
    tiho: (da) => {
      if (da === tiho || spryan) return;
      tiho = da;
      otkazhi();
      naredi();
    },
    dovarshi: () => {
      if (spryan) return;
      spryan = true;
      otkazhi();
      for (;;) {
        const r = g.next();
        if (r.done) return krai(r.value);
      }
    },
  };
}

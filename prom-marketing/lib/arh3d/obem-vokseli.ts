// Първа стъпка: стените, мебелите, подът и таванът → плътност и цвят на всяка клетка.

import type { ObemVhod, Reshetka } from "./obem-tipove";

export type Vokseli = Reshetka & { NY: number; SX: number; N: number; plat: Float32Array; alb: Float32Array };

export function* vokseli(v: ObemVhod): Generator<void, Vokseli, void> {
  const ny = Math.max(8, Math.round(v.H / 0.124));
  const a = v.H / ny;
  const nx = Math.ceil((v.zona.x1 - v.zona.x0) / a);
  const nz = Math.ceil((v.zona.y1 - v.zona.y0) / a);
  const X0 = v.zona.x0;
  const Z0 = v.zona.y0;
  // пълната решетка има по един слой под пода и над тавана
  const NY = ny + 2;
  const SX = 1;
  const SY = nx;
  const SZ = nx * NY;
  const N = nx * NY * nz;
  const plat = new Float32Array(N);
  const alb = new Float32Array(N * 3);
  const tezh = new Float32Array(N);

  // ── вокселите от триъгълниците ──
  let broyach = 0;
  for (const m of v.mrezhi) {
    const p = m.geo.getAttribute("position").array as ArrayLike<number>;
    const idx = m.geo.index?.array as ArrayLike<number> | undefined;
    const br = idx ? idx.length : p.length / 3;
    for (let t = 0; t < br; t += 3) {
      const i0 = (idx ? idx[t] : t) * 3;
      const i1 = (idx ? idx[t + 1] : t + 1) * 3;
      const i2 = (idx ? idx[t + 2] : t + 2) * 3;
      const ax = p[i0];
      const ay = p[i0 + 1];
      const az = p[i0 + 2];
      const ux = p[i1] - ax;
      const uy = p[i1 + 1] - ay;
      const uz = p[i1 + 2] - az;
      const wx = p[i2] - ax;
      const wy = p[i2 + 1] - ay;
      const wz = p[i2 + 2] - az;
      const area = 0.5 * Math.hypot(uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx);
      if (area < 1e-7) continue;
      const n = Math.min(160, Math.max(1, Math.ceil(Math.max(Math.hypot(ux, uy, uz), Math.hypot(wx, wy, wz)) / (a * 0.45))));
      const broi = (n * (n + 1)) / 2;
      const w = (area / broi / (a * a)) * m.plat;
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n - i; j++) {
          const s = (i + 0.333) / n;
          const q = (j + 0.333) / n;
          const x = Math.floor((ax + ux * s + wx * q - X0) / a);
          const y = Math.floor((ay + uy * s + wy * q) / a - 1e-3);
          const z = Math.floor((az + uz * s + wz * q - Z0) / a);
          if (x < 0 || z < 0 || y < 0 || x >= nx || z >= nz || y >= ny) continue;
          const k = x + (y + 1) * SY + z * SZ;
          plat[k] += w;
          tezh[k] += w;
          alb[k * 3] += m.cvyat[0] * w;
          alb[k * 3 + 1] += m.cvyat[1] * w;
          alb[k * 3 + 2] += m.cvyat[2] * w;
        }
      }
      broyach += broi;
      if (broyach > 12000) {
        broyach = 0;
        yield;
      }
    }
  }
  for (let k = 0; k < N; k++) {
    if ((k & 16383) === 16383) yield;
    if (tezh[k] > 0) for (let c = 0; c < 3; c++) alb[k * 3 + c] /= tezh[k];
    if (plat[k] > 1) plat[k] = 1;
  }
  // подът и таванът са плътни слоеве; vatreE пази кои колони са в къщата
  const vatreE = new Uint8Array(nx * nz);
  for (let z = 0; z < nz; z++) {
    for (let x = 0; x < nx; x++) {
      const f = v.podNa(X0 + (x + 0.5) * a, Z0 + (z + 0.5) * a);
      const kd = x + z * SZ;
      vatreE[x + z * nx] = f.stena ? 2 : f.vatre ? 1 : 0;
      const kg = x + (NY - 1) * SY + z * SZ;
      plat[kd] = 1;
      for (let c = 0; c < 3; c++) alb[kd * 3 + c] = f.cvyat[c];
      if (v.zatvoren && f.vatre) {
        plat[kg] = 1;
        for (let c = 0; c < 3; c++) alb[kg * 3 + c] = v.tavan[c];
      }
    }
    yield;
  }
  return { nx, ny, nz, NY, SX, SY, SZ, N, a, X0, Z0, plat, alb, vatreE };
}

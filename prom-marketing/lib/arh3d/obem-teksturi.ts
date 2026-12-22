// Последна стъпка: изглаждане, запълване на стените и двете 3D текстури за шейдъра.

import * as THREE from "three";
import type { ObemRezultat, ObemVhod, Reshetka } from "./obem-tipove";

function tekstura3(d: Uint16Array, nx: number, ny: number, nz: number): THREE.Data3DTexture {
  const t = new THREE.Data3DTexture(d as unknown as BufferSource & Uint16Array<ArrayBuffer>, nx, ny, nz);
  t.format = THREE.RGBAFormat;
  t.type = THREE.HalfFloatType;
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.wrapS = t.wrapT = t.wrapR = THREE.ClampToEdgeWrapping;
  t.unpackAlignment = 1;
  t.generateMipmaps = false;
  t.needsUpdate = true;
  return t;
}

type Kletki = Reshetka & { kletki: number[]; nomer: Int32Array; sas: number[] };

export function* kamTeksturi(v: ObemVhod, m: Kletki, sr: Float32Array, ps: Float32Array): Generator<void, ObemRezultat, void> {
  const { nx, ny, nz, SY, SZ, a, X0, Z0, vatreE, kletki, nomer, sas } = m;
  const M = kletki.length;
  // ── изглаждане само през въздуха, после запълване в стените ──
  const br = nx * ny * nz;
  const C = new Float32Array(br * 6);
  const ima = new Uint8Array(br);
  const ind = (x: number, y: number, z: number) => x + y * nx + z * nx * ny;
  let sega = new Float32Array(M * 6);
  for (let i = 0; i < M; i++) {
    for (let c = 0; c < 3; c++) {
      sega[i * 6 + c] = sr[i * 3 + c];
      sega[i * 6 + 3 + c] = ps[i * 9 + c] * 0.3 + ps[i * 9 + 3 + c] * 0.6 + ps[i * 9 + 6 + c] * 0.1;
    }
    if ((i & 4095) === 4095) yield;
  }
  for (let pas = 0; pas < 3; pas++) {
    const novo = new Float32Array(M * 6);
    for (let i = 0; i < M; i++) {
      const k = kletki[i];
      const z = Math.floor(k / SZ);
      const x = (k - z * SZ) % SY;
      const vt = vatreE[x + z * nx];
      let w = 2;
      for (let c = 0; c < 6; c++) novo[i * 6 + c] = sega[i * 6 + c] * 2;
      for (let q = 0; q < 6; q++) {
        if ((q === 0 && x === nx - 1) || (q === 1 && x === 0) || (q === 4 && z === nz - 1) || (q === 5 && z === 0)) continue;
        const kk = k + sas[q];
        const ii = nomer[kk];
        if (ii === undefined || ii < 0) continue;
        const zz = Math.floor(kk / SZ);
        if (vatreE[((kk - zz * SZ) % SY) + zz * nx] !== vt) continue;
        w++;
        for (let c = 0; c < 6; c++) novo[i * 6 + c] += sega[ii * 6 + c];
      }
      for (let c = 0; c < 6; c++) novo[i * 6 + c] /= w;
      if ((i & 1023) === 1023) yield;
    }
    sega = novo;
  }
  for (let i = 0; i < M; i++) {
    if ((i & 4095) === 4095) yield;
    const k = kletki[i];
    const z = Math.floor(k / SZ);
    const y = Math.floor((k - z * SZ) / SY);
    const x = k - z * SZ - y * SY;
    // отворът на прозореца взима светлината на стаята: иначе около него има ореол
    if (v.zatvoren && vatreE[x + z * nx] === 2) continue;
    const o = ind(x, y - 1, z);
    ima[o] = 1;
    for (let c = 0; c < 6; c++) C[o * 6 + c] = sega[i * 6 + c];
  }
  for (let krag = 0; krag < 6; krag++) {
    const novi: number[] = [];
    const stoin: number[] = [];
    for (let z = 0; z < nz; z++) {
      for (let y = 0; y < ny; y++)
        for (let x = 0; x < nx; x++) {
          const o = ind(x, y, z);
          if (ima[o]) continue;
          const t = [0, 0, 0, 0, 0, 0];
          let w = 0;
          // стената взима светлина от стаята, а не от двора: иначе ъглите светят
          const pazi = v.zatvoren && krag < 4;
          for (const [dx, dy, dz] of [
            [1, 0, 0],
            [-1, 0, 0],
            [0, 1, 0],
            [0, -1, 0],
            [0, 0, 1],
            [0, 0, -1],
          ]) {
            const xx = x + dx;
            const yy = y + dy;
            const zz = z + dz;
            if (xx < 0 || yy < 0 || zz < 0 || xx >= nx || yy >= ny || zz >= nz) continue;
            const q = ind(xx, yy, zz);
            if (!ima[q] || (pazi && vatreE[xx + zz * nx] !== 1)) continue;
            w++;
            for (let c = 0; c < 6; c++) t[c] += C[q * 6 + c];
          }
          if (!w) continue;
          novi.push(o);
          for (let c = 0; c < 6; c++) stoin.push(t[c] / w);
        }
      if (z & 1) yield;
    }
    if (!novi.length) break;
    novi.forEach((o, i) => {
      ima[o] = 1;
      for (let c = 0; c < 6; c++) C[o * 6 + c] = stoin[i * 6 + c];
    });
    yield;
  }
  const A = new Uint16Array(br * 4);
  const B = new Uint16Array(br * 4);
  const hf = THREE.DataUtils.toHalfFloat;
  for (let o = 0; o < br; o++) {
    const lum = C[o * 6] * 0.3 + C[o * 6 + 1] * 0.6 + C[o * 6 + 2] * 0.1;
    for (let c = 0; c < 3; c++) {
      A[o * 4 + c] = hf(Math.min(6e4, C[o * 6 + c] * Math.PI));
      B[o * 4 + c] = hf(lum > 1e-5 ? Math.max(-2, Math.min(2, (2 * C[o * 6 + 3 + c]) / lum)) : 0);
    }
    A[o * 4 + 3] = hf(ima[o] ? 1 : 0);
    B[o * 4 + 3] = hf(1);
    if ((o & 4095) === 4095) yield;
  }
  return {
    cvyat: tekstura3(A, nx, ny, nz),
    posoka: tekstura3(B, nx, ny, nz),
    mn: new THREE.Vector3(X0, 0, Z0),
    razmer: new THREE.Vector3(nx * a, ny * a, nz * a),
  };
}

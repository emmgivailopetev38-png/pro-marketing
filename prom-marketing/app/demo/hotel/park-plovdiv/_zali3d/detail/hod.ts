/* Вървенето по път: равномерно, без люлеене, с меко тръгване и спиране; ъглите се заоблят. */

import type { XZ } from "./pat";

const plavno = (x: number) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * t * (t * (t * 6 - 15) + 10);
};

/** Най-късото завъртане от a до b. */
export function kamUgal(a: number, b: number) {
  const r = (((b - a) % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI);
  return a + r - Math.PI;
}

export class Hod {
  private l: number[] = [0];
  readonly dalzhina: number;
  readonly trae: number;
  private t = 0;

  constructor(
    private pat: XZ[],
    skorost = 1.7,
    maks = 4.2,
  ) {
    for (let i = 1; i < pat.length; i++) this.l.push(this.l[i - 1] + Math.hypot(pat[i].x - pat[i - 1].x, pat[i].z - pat[i - 1].z));
    this.dalzhina = this.l[this.l.length - 1];
    this.trae = Math.max(0.6, Math.min(maks, this.dalzhina / skorost + 0.5));
  }

  private na(s: number): XZ {
    const q = Math.min(this.dalzhina, Math.max(0, s));
    let i = 1;
    while (i < this.pat.length - 1 && this.l[i] < q) i++;
    const a = this.pat[i - 1];
    const b = this.pat[i] ?? a;
    const d = this.l[i] - this.l[i - 1];
    const u = d > 1e-6 ? (q - this.l[i - 1]) / d : 1;
    return { x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u };
  }

  /** Стъпка; u — колко от пътя е минат (0…1). */
  stapka(dt: number): { p: XZ; u: number; kray: boolean } {
    this.t = Math.min(this.trae, this.t + dt);
    const u = plavno(this.t / this.trae);
    const s = u * this.dalzhina;
    // осредняване около точката: завоят става дъга, краищата остават точни
    const r = Math.min(0.32, s, this.dalzhina - s);
    let x = 0;
    let z = 0;
    for (let i = -3; i <= 3; i++) {
      const p = this.na(s + (i / 3) * r);
      x += p.x / 7;
      z += p.z / 7;
    }
    return { p: { x, z }, u, kray: this.t >= this.trae };
  }
}

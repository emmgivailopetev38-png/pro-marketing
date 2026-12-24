/** Дребните помощници на реката, парите, лентата и целта. */

export type Tochka2 = [number, number];

export const MIN_DEBELINA = 3;
export const PX_NA_CHOVEK = 12;

export const cyalo = (n: unknown): number => (typeof n === "number" && Number.isFinite(n) && n > 0 ? Math.round(n) : 0);
export const mezhdu = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const okr = (n: number): number => Math.round(n * 10) / 10;
export const pt = (p: Tochka2): string => `${okr(p[0])} ${okr(p[1])}`;

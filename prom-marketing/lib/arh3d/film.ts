// Видео разходката като архитектурен филм: по един бавен план във всяка стая
// и кратко преливане между тях. Камерата не минава покрай голи стени.

export type Plan = { poz: [number, number]; gleda: [number, number] };
export type Kadar = { x: number; y: number; gx: number; gy: number; alfa: number };

const NAPRED = 0.38; // колко метра навътре влиза камерата за един план
const ZAVOY = 0.13; // радиани завой за един план
const PRELIV = 0.38; // секунди от двете страни на рязането

export function filmKadar(planove: Plan[], t: number, T: number): Kadar {
  const N = planove.length;
  const edin = T / N;
  const i = Math.min(N - 1, Math.max(0, Math.floor(t / edin)));
  const v = Math.min(edin, Math.max(0, t - i * edin));
  const u = v / edin - 0.5;
  const { poz, gleda } = planove[i];
  const a = Math.atan2(gleda[1] - poz[1], gleda[0] - poz[0]) + ZAVOY * u * (i % 2 ? -1 : 1);
  const x = poz[0] + Math.cos(a) * NAPRED * u;
  const y = poz[1] + Math.sin(a) * NAPRED * u;
  const vliza = i > 0 ? Math.max(0, 1 - v / PRELIV) : 0;
  const izliza = i < N - 1 ? Math.max(0, 1 - (edin - v) / PRELIV) : 0;
  return { x, y, gx: x + Math.cos(a), gy: y + Math.sin(a), alfa: Math.max(vliza, izliza) };
}

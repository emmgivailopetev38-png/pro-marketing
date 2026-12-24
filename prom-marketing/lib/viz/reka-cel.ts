import { mezhdu, pt } from "./reka-obshto";

/** Сиянието около диска: лъчи само по извървяната дъга. `sloi` мени дължините. */
export function lachi(ot: number, dalga: number, R: number, naiDalag: number, sloi: number): string {
  if (!(dalga > 0)) return "";
  const cyal = dalga >= Math.PI * 2 - 1e-6;
  const n = Math.max(6, Math.round((dalga * 180) / Math.PI / 1.5));
  let put = "";
  for (let i = 0; i <= n; i++) {
    const u = i / n, a = ot + u * dalga;
    const krayove = cyal ? 1 : Math.pow(Math.sin(Math.PI * (0.05 + u * 0.9)), 0.6);
    const vala = 0.5 + 0.28 * Math.sin(a * 17 + sloi * 2.1) + 0.22 * Math.sin(a * 41 - sloi) + 0.18 * Math.sin(a * 83 + sloi * 3.7);
    const L = R + naiDalag * Math.max(0.12, vala) * krayove, polu = 0.017;
    put += `M${pt([(R - 2) * Math.cos(a - polu), (R - 2) * Math.sin(a - polu)])}L${pt([L * Math.cos(a), L * Math.sin(a)])}L${pt([(R - 2) * Math.cos(a + polu), (R - 2) * Math.sin(a + polu)])}Z`;
  }
  return put;
}

export type CelSmetka = { dyal: number; /** 0–1, за дъгата */ izvarvyano: number; minata: boolean; razlika: number; imaCel: boolean };
/** Колко от целта е извървяно. Без цел или със счупени числа няма дъга. */
export function smetkaCel(stoinost: number, cel: number): CelSmetka {
  const v = Number.isFinite(stoinost) ? stoinost : 0, imaCel = Number.isFinite(cel) && cel > 0;
  const dyal = imaCel ? v / cel : 0;
  return { dyal, izvarvyano: mezhdu(dyal, 0, 1), minata: imaCel && v >= cel, razlika: imaCel ? Math.abs(cel - v) : 0, imaCel };
}

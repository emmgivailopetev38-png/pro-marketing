/** Пътища за SVG (атрибутът d) в графиките на /admin. Чиста сметка. */

export type Tochka = readonly [x: number, y: number];

/** Закръгля до 2 знака, за да е къс изходът и еднакъв на сървъра и в браузъра. */
const o = (n: number): number => (Number.isFinite(n) ? Math.round(n * 100) / 100 || 0 : 0);
const p = (t: Tochka): string => `${o(t[0])} ${o(t[1])}`;

/** Продължението на монотонна крива: минава точно през точките и не прехвърля над тях. */
function izvivka(ts: readonly Tochka[]): string {
  const n = ts.length;
  if (n < 2) return "";
  const d: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    const dx = ts[i + 1][0] - ts[i][0];
    d.push(dx === 0 ? 0 : (ts[i + 1][1] - ts[i][1]) / dx);
  }
  const m = ts.map((_, i) => {
    if (i === 0) return d[0];
    if (i === n - 1) return d[n - 2];
    return d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]);
  });
  let s = "";
  for (let i = 0; i < n - 1; i++) {
    const h = (ts[i + 1][0] - ts[i][0]) / 3;
    s += `C${p([ts[i][0] + h, ts[i][1] + m[i] * h])} ${p([ts[i + 1][0] - h, ts[i + 1][1] - m[i + 1] * h])} ${p(ts[i + 1])}`;
  }
  return s;
}

/** Линия през точките. Една точка е празен път (точката се рисува отделно). */
export function patLiniya(ts: readonly Tochka[], gladka = true): string {
  if (ts.length < 2) return "";
  return gladka ? `M${p(ts[0])}${izvivka(ts)}` : `M${ts.map(p).join("L")}`;
}

/** Площта между линията и хоризонтала `osnova`. */
export function patPlosht(ts: readonly Tochka[], osnova: number, gladka = true): string {
  const l = patLiniya(ts, gladka);
  return l ? `${l}L${o(ts[ts.length - 1][0])} ${o(osnova)}L${o(ts[0][0])} ${o(osnova)}Z` : "";
}

/** Гладка лента между горен и долен ръб с еднакъв брой точки. */
export function patLenta(gore: readonly Tochka[], dolu: readonly Tochka[]): string {
  if (gore.length < 2 || gore.length !== dolu.length) return "";
  const nazad = [...dolu].reverse();
  return `M${p(gore[0])}${izvivka(gore)}L${p(nazad[0])}${izvivka(nazad)}Z`;
}

/** Дъга от ъгъл a0 до a1 в градуси (0 е горе, по часовника). Пълният кръг е от две дъги. */
export function patDaga(cx: number, cy: number, r: number, a0: number, a1: number): string {
  const na = (a: number): Tochka => [cx + r * Math.sin((a * Math.PI) / 180), cy - r * Math.cos((a * Math.PI) / 180)];
  const razlika = a1 - a0;
  if (!Number.isFinite(razlika) || razlika <= 0) return "";
  if (razlika >= 360) return `M${p(na(a0))}A${o(r)} ${o(r)} 0 1 1 ${p(na(a0 + 180))}A${o(r)} ${o(r)} 0 1 1 ${p(na(a0))}`;
  return `M${p(na(a0))}A${o(r)} ${o(r)} 0 ${razlika > 180 ? 1 : 0} 1 ${p(na(a1))}`;
}

/** Реже редица с дупки (null) на непрекъснати части, с пазени номера. */
export function chasti(ns: readonly (number | null | undefined)[]): { i: number; v: number }[][] {
  const out: { i: number; v: number }[][] = [];
  let tek: { i: number; v: number }[] = [];
  ns.forEach((v, i) => {
    if (typeof v === "number" && Number.isFinite(v)) tek.push({ i, v });
    else if (tek.length) {
      out.push(tek);
      tek = [];
    }
  });
  if (tek.length) out.push(tek);
  return out;
}

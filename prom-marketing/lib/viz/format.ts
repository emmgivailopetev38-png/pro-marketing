/**
 * Българските формати на графиките в /admin.
 * Навсякъде шпацията е неразделяща, затова сумата никога не се чупи на два реда.
 * Между хилядите не е U+202F: в тесния шрифт за числа тя е 1 px и „2 450“ се чете „2450“.
 * Обикновената там е 0,14 em, тоест пак тънка. (fmtEur в lib/oferti/smetki.ts е за
 * документите към клиенти и винаги пише стотинките; тук често трябва закръглено.)
 */

/** Неразделяща шпация: пред мерната единица. */
export const NBSP = "\u00a0";
/** Между хилядите. */
export const DELITEL = NBSP;
/** Истински минус, широк колкото плюса. */
export const MINUS = "\u2212";
const NYAMA = "няма";

export const MESECI_KRATKI = ["яну", "фев", "мар", "апр", "май", "юни", "юли", "авг", "сеп", "окт", "ное", "дек"] as const;
export const MESECI = [
  "януари", "февруари", "март", "април", "май", "юни",
  "юли", "август", "септември", "октомври", "ноември", "декември",
] as const;

const ima = (n: number | null | undefined): n is number => typeof n === "number" && Number.isFinite(n);

/** 44700 → „44 700“; 4.345 с 2 знака → „4,35“. Излишните нули накрая падат, освен при `tochno`. */
export function chislo(n: number | null | undefined, znaci = 0, tochno = false): string {
  if (!ima(n)) return NYAMA;
  const [cyalo, chast] = Math.abs(n).toFixed(znaci).split(".");
  const drob = tochno ? chast : chast?.replace(/0+$/, "");
  const telo = cyalo.replace(/\B(?=(\d{3})+(?!\d))/g, DELITEL) + (drob ? `,${drob}` : "");
  const nula = !/[1-9]/.test(telo);
  return (n < 0 && !nula ? MINUS : "") + telo;
}

/** „44 700 €“. Без зададени знаци: под 100 € със стотинки, ако ги има, нагоре закръглено. */
export function evro(n: number | null | undefined, znaci?: number): string {
  if (!ima(n)) return NYAMA;
  if (znaci !== undefined) return chislo(n, znaci, true) + NBSP + "€";
  const sasStotinki = Math.abs(n) < 100 && Math.abs(n - Math.round(n)) > 0.004;
  return chislo(n, sasStotinki ? 2 : 0, true) + NBSP + "€";
}

/** За оси и тесни места: „8,7 хил.“, „1,2 млн.“; под 1000 е цялото число. */
export function kratko(n: number | null | undefined): string {
  if (!ima(n)) return NYAMA;
  const a = Math.abs(n);
  if (a >= 999_500) return chislo(n / 1_000_000, 1) + NBSP + "млн.";
  if (a >= 1000) return chislo(n / 1000, a < 10_000 ? 1 : 0) + NBSP + "хил.";
  return chislo(n, a > 0 && a < 10 && !Number.isInteger(n) ? 1 : 0);
}

/** Приема готов процент: 4.3 → „4,3 %“. */
export function procent(n: number | null | undefined, znaci = 1): string {
  return ima(n) ? chislo(n, znaci) + NBSP + "%" : NYAMA;
}

/** Дял от цяло в проценти; при празно цяло е 0, не NaN. */
export function dyal(chast: number, cyalo: number): number {
  return ima(chast) && ima(cyalo) && cyalo !== 0 ? (chast / cyalo) * 100 : 0;
}

/** „1 лийд“ / „12 лийда“. */
export function broi(n: number, edno: string, mnogo: string): string {
  return chislo(n) + NBSP + (Math.abs(Math.round(n)) === 1 ? edno : mnogo);
}

/** „12 дни“ / „1 ден“. */
export const dni = (n: number): string => broi(n, "ден", "дни");

/** Кога беше: 0 → „днес“, 1 → „вчера“, 9 → „преди 9 дни“; −1 → „утре“, −4 → „след 4 дни“. */
export function preDni(n: number): string {
  if (n === 0) return "днес";
  if (n === 1) return "вчера";
  if (n === -1) return "утре";
  return n > 0 ? `преди ${dni(n)}` : `след ${dni(-n)}`;
}

const SOFIA_DEN = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Sofia", year: "numeric", month: "2-digit", day: "2-digit" });
const SOFIA_CHAS = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Sofia", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

/** Денят в София като „2026-12-24“. Чист ден (без час) минава непроменен. */
export function denSofia(d: Date | string | number): string {
  if (typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d)) return d;
  const v = new Date(d);
  return Number.isNaN(v.getTime()) ? "" : SOFIA_DEN.format(v);
}

/** Часът в София като „14:05“. */
export function chasSofia(d: Date | string | number): string {
  const v = new Date(d);
  return Number.isNaN(v.getTime()) ? "" : SOFIA_CHAS.format(v);
}

/** Поредният номер на деня (за разлики в дни). Невалидна дата → null. */
export function denNomer(d: Date | string | null | undefined): number | null {
  if (d === null || d === undefined || d === "") return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(denSofia(d));
  return m ? Math.round(Date.UTC(+m[1], +m[2] - 1, +m[3]) / 86_400_000) : null;
}

/** Обратно на denNomer: „2026-12-24“. */
export const denOtNomer = (n: number): string => new Date(n * 86_400_000).toISOString().slice(0, 10);

/** „24 дек“, с `godina` → „24 дек 2026“. */
export function dataKratka(d: Date | string | null | undefined, godina = false): string {
  const n = denNomer(d);
  if (n === null) return NYAMA;
  const [g, m, den] = denOtNomer(n).split("-").map(Number);
  return `${den}${NBSP}${MESECI_KRATKI[m - 1]}${godina ? NBSP + g : ""}`;
}

/** Месец от „2026-12“ или дата: „дек“, с `dalag` → „декември“. */
export function mesec(d: Date | string, dalag = false): string {
  const kl = typeof d === "string" && /^\d{4}-\d{2}$/.test(d) ? `${d}-01` : d;
  const n = denNomer(kl);
  if (n === null) return NYAMA;
  return (dalag ? MESECI : MESECI_KRATKI)[Number(denOtNomer(n).slice(5, 7)) - 1];
}

/** Как графиката пише стойностите: готов вид или своя функция. */
export type VizFormat = "broi" | "evro" | "evro2" | "procent" | "dni" | ((n: number) => string);

export function formatirai(f: VizFormat | undefined, n: number | null | undefined): string {
  if (!ima(n)) return NYAMA;
  if (typeof f === "function") return f(n);
  if (f === "evro") return evro(n);
  if (f === "evro2") return evro(n, 2);
  if (f === "procent") return procent(n);
  if (f === "dni") return dni(n);
  return chislo(n, Number.isInteger(n) ? 0 : 1);
}

/** Късият вид за деленията на оста: сумите се съкращават, останалото е като стойностите. */
export function formatOs(f: VizFormat | undefined, n: number): string {
  if (f === "evro" || f === "evro2") return Math.abs(n) >= 100_000 ? kratko(n) : chislo(n, Number.isInteger(n) ? 0 : 1);
  if (f === "dni") return chislo(n);
  return formatirai(f, n);
}

/** Скали и деления за графиките в /admin. Чиста сметка: нищо не връща NaN или безкрайност. */

const cyalo = (n: number, d: number) => Number(n.toFixed(d));
export const ogranichi = (n: number, min: number, max: number): number => Math.min(max, Math.max(min, n));
/** Невалидното число се брои за нула. */
export const chisto = (n: number | null | undefined): number => (typeof n === "number" && Number.isFinite(n) ? n : 0);

/** Най-голямото от числата; при нули, празно или само отрицателни връща `rezerva`. */
export function maksimum(ns: readonly (number | null | undefined)[], rezerva = 1): number {
  const m = ns.reduce<number>((a, n) => Math.max(a, chisto(n)), 0);
  return m > 0 ? m : rezerva;
}

/** Линейна скала от [d0, d1] към [r0, r1]. При нулев обхват връща r0. */
export function lineyna(d0: number, d1: number, r0: number, r1: number): (v: number) => number {
  const o = d1 - d0;
  return (v) => (o === 0 || !Number.isFinite(o) ? r0 : r0 + ((chisto(v) - d0) / o) * (r1 - r0));
}

/** Лентова скала: n равни места върху `shirina`, лентата заема `dyal` от мястото. */
export function lentova(n: number, shirina = 100, dyal = 0.62) {
  const slot = n > 0 ? shirina / n : shirina;
  const lenta = slot * ogranichi(dyal, 0.05, 1);
  return { slot, lenta, nachalo: (i: number) => slot * i + (slot - lenta) / 2, centar: (i: number) => slot * (i + 0.5) };
}

/** Кръгла стъпка (1, 2, 2,5 или 5 по степен на 10), която дава около `broi` деления. */
export function stapka(obhvat: number, broi = 4, tseli = false): number {
  const o = Math.abs(chisto(obhvat));
  if (o === 0) return 1;
  const gruba = o / Math.max(1, broi);
  const st = 10 ** Math.floor(Math.log10(gruba));
  const x = gruba / st;
  const s = (x <= 1 ? 1 : x <= 2 ? 2 : x <= 2.5 ? 2.5 : x <= 5 ? 5 : 10) * st;
  return tseli ? Math.max(1, Number.isInteger(s) ? s : Math.ceil(s)) : s;
}

/** Кръглите деления вътре в [min, max], винаги с нулата, ако е в обхвата. */
export function deleniya(min: number, max: number, broi = 4, tseli = false): number[] {
  const a = Math.min(chisto(min), chisto(max));
  const b = Math.max(chisto(min), chisto(max));
  if (a === b) return [a];
  return poStapka(a, b, stapka(b - a, broi, tseli));
}

function poStapka(a: number, b: number, s: number): number[] {
  const znaci = Math.max(0, -Math.floor(Math.log10(s)) + 1);
  const out: number[] = [];
  for (let k = Math.ceil(a / s - 1e-9); k * s <= b + s * 1e-9; k++) out.push(cyalo(k * s, znaci) || 0);
  return out;
}

export type Obhvat = { min: number; max: number; deleniya: number[] };

/**
 * Обхватът на стойностна ос: винаги включва нулата, при само нули е [0, 1] с едно
 * деление. Делението, което би паднало съвсем малко над върха, влиза в обхвата.
 */
export function obhvat(ns: readonly (number | null | undefined)[], broi = 3): Obhvat {
  const v = ns.map(chisto);
  const min = Math.min(0, ...v);
  const max = Math.max(0, ...v);
  if (min === 0 && max === 0) return { min: 0, max: 1, deleniya: [0] };
  const tseli = v.every(Number.isInteger);
  /* Поне две деления над нулата, когато числата го позволяват: само 0 и 100 не стига за четене. */
  let s = stapka(max - min, broi, tseli);
  for (let b = broi + 1; b <= broi + 3 && deleniya(min, max, b - 1, tseli).length < 3; b++) s = stapka(max - min, b, tseli);
  const gore = Math.ceil(max / s - 1e-9) * s;
  const dolu = Math.floor(min / s + 1e-9) * s;
  const M = max > 0 && gore - max <= s * 0.35 ? gore : max;
  const m = min < 0 && min - dolu <= s * 0.35 ? dolu : min;
  return { min: m, max: M, deleniya: poStapka(m, M, s) };
}

/** Височина или ширина на стойност с минимална видима големина; нулата остава нула. */
export function golemina(v: number, max: number, mayasto: number, min = 3): number {
  const a = Math.abs(chisto(v));
  return a === 0 || max <= 0 ? 0 : ogranichi((a / max) * mayasto, Math.min(min, mayasto), mayasto);
}

/** Степен от 0 до 5 за топлинна карта; всяко число над нулата е поне 1. */
export function stepen(v: number, max: number): 0 | 1 | 2 | 3 | 4 | 5 {
  const a = chisto(v);
  if (a <= 0 || max <= 0) return 0;
  return ogranichi(Math.ceil((a / max) * 5 - 1e-9), 1, 5) as 1 | 2 | 3 | 4 | 5;
}

/**
 * Ширината на графиката идва чак в браузъра, затова надписите се решават за три степени
 * (най-малкото място за чертане във всяка) и CSS-ът показва правилните според контейнера.
 */
export const SHIRINI = { t: 225, s: 376, sh: 650 } as const;
export type Stepen = keyof typeof SHIRINI;
export const STEPENI: readonly Stepen[] = ["t", "s", "sh"];

/** Приблизителна ширина на надпис с Sofia Sans, в пиксели. */
export const shirinaTekst = (s: string, razmer = 13): number => Math.ceil(s.length * razmer * 0.51);

const klasove = (vidim: Record<Stepen, boolean>): string =>
  STEPENI.filter((st) => !vidim[st]).map((st) => `viz-bez-${st}`).join(" ");

/**
 * Кои от n надписа под оста да се виждат. Прескачат равномерно, броено от последния,
 * защото той е „сега“. Връща класа за всеки надпис („viz-bez-t“ = скрит на тясно).
 * `posleden` е ширината на последния, когато е подравнен вдясно и заема повече място наляво.
 */
export function podredbaNadpisi(nadpisi: readonly string[], razmer = 13, vazduh = 10, posleden = 0): string[] {
  const n = nadpisi.length;
  const w = Math.max(0, ...nadpisi.map((s) => shirinaTekst(s, razmer))) + vazduh;
  const st = Object.fromEntries(STEPENI.map((k) => [k, Math.max(1, Math.ceil(w / (SHIRINI[k] / Math.max(1, n))))])) as Record<Stepen, number>;
  const vizhda = (i: number, k: Stepen) => {
    if (i === n - 1) return true;
    if ((n - 1 - i) % st[k] !== 0) return false;
    return ((i + 0.5) / n) * SHIRINI[k] + shirinaTekst(nadpisi[i], razmer) / 2 + 1 <= SHIRINI[k] - posleden;
  };
  return nadpisi.map((_, i) => klasove({ t: vizhda(i, "t"), s: vizhda(i, "s"), sh: vizhda(i, "sh") }));
}

/** Числата над колоните: всички, ако се побират; иначе само върхът и последното. */
export function podredbaStoinosti(teksta: readonly string[], ns: readonly number[], razmer = 14): string[] {
  const n = teksta.length;
  const w = Math.max(0, ...teksta.map((s) => shirinaTekst(s, razmer))) + 4;
  const vrah = ns.reduce((naj, v, i) => (v > ns[naj] ? i : naj), 0);
  const vizhda = (i: number, k: Stepen) => {
    const slot = SHIRINI[k] / Math.max(1, n);
    if (slot >= w) return true;
    if (i === vrah) return true;
    return i === n - 1 && (n - 1 - vrah) * slot >= w;
  };
  return teksta.map((_, i) => klasove({ t: vizhda(i, "t"), s: vizhda(i, "s"), sh: vizhda(i, "sh") }));
}

export type Interval = { ot: number; do: number };

/** Слага интервалите на редове, така че да не се застъпват. Връща реда на всеки (от 0). */
export function naRedove(intervali: readonly Interval[], maksRedove = Infinity): (number | null)[] {
  const redove: Interval[][] = [];
  return intervali.map((x) => {
    for (let r = 0; r < maksRedove; r++) {
      const red = (redove[r] ??= []);
      if (red.every((y) => x.do <= y.ot || x.ot >= y.do)) {
        red.push(x);
        return r;
      }
    }
    return null;
  });
}

export type Etiket = {
  /** Център в проценти от ширината. */
  x: number;
  /** Ширина на надписа в пиксели. */
  w: number;
  /** По-важните се нареждат първи. */
  vazhnost: number;
};

/**
 * Нарежда надписи над ос на до `redove` реда за дадена ширина: най-важните първи, никой не
 * застъпва друг, а чертичката към надпис на горен ред не минава през надпис под него.
 * Връща за всеки реда (0 е най-близо до оста) и отместването на центъра в пиксели
 * (надпис до края се дърпа навътре, но може да излезе с `izvan` пиксела), или null, ако няма място.
 */
export function naredi(etiketi: readonly Etiket[], shirina: number, redove = 2, vazduh = 8, izvan = 0): ({ red: number; dx: number } | null)[] {
  type M = { red: number; ot: number; do: number; c: number };
  const slozheni: M[] = [];
  const out: ({ red: number; dx: number } | null)[] = etiketi.map(() => null);
  const po = etiketi.map((_, i) => i).sort((a, b) => etiketi[b].vazhnost - etiketi[a].vazhnost || a - b);
  for (const i of po) {
    const c = (chisto(etiketi[i].x) / 100) * shirina;
    const w = Math.min(etiketi[i].w, shirina);
    const ot = ogranichi(c - w / 2, -izvan, shirina + izvan - w);
    for (let red = 0; red < redove; red++) {
      const m: M = { red, ot, do: ot + w, c };
      const svobodno = slozheni.every((s) => {
        if (s.red === red) return m.do + vazduh <= s.ot || m.ot >= s.do + vazduh;
        const [gore, dolu] = s.red > red ? [s, m] : [m, s];
        return gore.c < dolu.ot - 3 || gore.c > dolu.do + 3;
      });
      if (svobodno) {
        slozheni.push(m);
        out[i] = { red, dx: Math.round(ot + w / 2 - c) };
        break;
      }
    }
  }
  return out;
}

/**
 * Същата подредба за трите степени наведнъж: класовете, които крият, и CSS променливите
 * --red-t/s/sh и --dx-t/s/sh, от които viz.css взима нужната според контейнера.
 */
export function narediVsichki(etiketi: readonly Etiket[], redove = 2, vazduh = 8, izvan = 0): { klas: string; stil: Record<string, string | number> }[] {
  const po = Object.fromEntries(STEPENI.map((k) => [k, naredi(etiketi, SHIRINI[k], redove, vazduh, izvan)])) as Record<Stepen, ReturnType<typeof naredi>>;
  return etiketi.map((_, i) => {
    const stil: Record<string, string | number> = {};
    for (const k of STEPENI) {
      const m = po[k][i];
      stil[`--red-${k}`] = m?.red ?? 0;
      stil[`--dx-${k}`] = `${m?.dx ?? 0}px`;
    }
    return { klas: klasove({ t: !!po.t[i], s: !!po.s[i], sh: !!po.sh[i] }), stil };
  });
}

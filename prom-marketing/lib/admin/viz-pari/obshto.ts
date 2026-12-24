/**
 * Общото за графиките на страниците „Пари“ в /admin: месеци, период, думи.
 * Чиста сметка. Сумите идват готови от страницата, тук само се подреждат.
 */
import type { Stalb } from "@/components/admin/viz/Stalbove";
import type { VizTablica } from "@/components/admin/viz/VizRamka";
import { broi, denSofia, evro, mesec } from "@/lib/viz/format";

/** „2026-12“ */
export type MesecKl = string;

export const r2 = (n: number): number => Math.round((n + Number.EPSILON) * 100) / 100;
export const suma = (n: number | null | undefined): number => (Number.isFinite(Number(n)) ? Number(n) : 0);
export const sbor = <T>(xs: readonly T[], f: (x: T) => number): number => r2(xs.reduce((s, x) => s + suma(f(x)), 0));
export const glavna = (s: string): string => (s ? s[0].toUpperCase() + s.slice(1) : s);

/** Текущият месец в София. */
export const tekusht = (now: Date): MesecKl => denSofia(now).slice(0, 7);

/** Месец плюс n (може и отрицателно). */
export function plusMeseci(m: MesecKl, n: number): MesecKl {
  const [g, k] = m.split("-").map(Number);
  const d = g * 12 + (k - 1) + n;
  return `${Math.floor(d / 12)}-${String((((d % 12) + 12) % 12) + 1).padStart(2, "0")}`;
}

export type Prozorec = { meseci: MesecKl[]; /** „през 2026“ или „за последните 12 месеца“ */ koga: string };

/** От април нататък: месеците на годината. До март годината е къса, затова последните 12 месеца. */
export function prozorec(posleden: MesecKl): Prozorec {
  const [g, k] = posleden.split("-").map(Number);
  const n = k >= 4 ? k : 12;
  return { meseci: Array.from({ length: n }, (_, i) => plusMeseci(posleden, i - n + 1)), koga: k >= 4 ? `през ${g}` : "за последните 12 месеца" };
}

/** „декември 2026“ */
export const imeMesec = (m: MesecKl): string => `${mesec(m, true)} ${m.slice(0, 4)}`;

/** „януари – декември 2026“, „април 2026 – март 2027“, „декември 2026“ */
export function imePeriod(meseci: readonly MesecKl[]): string {
  const a = meseci[0];
  const b = meseci[meseci.length - 1];
  if (!a || !b) return "";
  if (a === b) return imeMesec(a);
  return a.slice(0, 4) === b.slice(0, 4) ? `${mesec(a, true)} – ${imeMesec(b)}` : `${imeMesec(a)} – ${imeMesec(b)}`;
}

/** Счетоводното табло за същия период: ползва готовия му избор ?from=&to= (to е изключено). */
export const linkPeriod = (ot: MesecKl, doMesec: MesecKl): string => `/admin/accounting?from=${ot}-01&to=${plusMeseci(doMesec, 1)}-01`;
export const linkMesec = (m: MesecKl): string => linkPeriod(m, m);

export type RedMesec = { mesec: MesecKl; vlezli: number; izlezli: number; /** няма нито един запис за месеца */ prazen?: boolean };

export type Ogledalo = {
  stalbove: Stalb[];
  /** Остатъкът по месеци; null, където няма записи. */
  ostatak: (number | null)[];
  vlezli: number;
  izlezli: number;
  ostanali: number;
  zaglavie: string;
  tablica: VizTablica;
  prazno: boolean;
};

/**
 * Приход нагоре, разход надолу, остатък като линия. Последният ред е текущият месец:
 * той още тече, затова не участва в извода за най-силен или най-тежък месец.
 */
export function ogledalo(redove: readonly RedMesec[], imena: { vlezli: string; izlezli: string; ostatak: string }, href?: (m: MesecKl) => string | undefined): Ogledalo {
  const ostatak = redove.map((r) => (r.prazen ? null : r2(suma(r.vlezli) - suma(r.izlezli))));
  const vlezli = sbor(redove, (r) => r.vlezli);
  const izlezli = sbor(redove, (r) => r.izlezli);
  return {
    stalbove: redove.map((r) => ({ ime: imeMesec(r.mesec), kratko: mesec(r.mesec), stoinosti: [r2(suma(r.vlezli)), r2(suma(r.izlezli))], href: href?.(r.mesec) })),
    ostatak,
    vlezli,
    izlezli,
    ostanali: r2(vlezli - izlezli),
    zaglavie: izvodMeseci(redove, ostatak),
    tablica: {
      kolony: ["Месец", imena.vlezli, imena.izlezli, imena.ostatak],
      redove: [
        ...redove.map((r, i) => [imeMesec(r.mesec) + (i === redove.length - 1 ? ", дотук" : ""), evro(r2(suma(r.vlezli)), 2), evro(r2(suma(r.izlezli)), 2), ostatak[i] === null ? "няма записи" : evro(ostatak[i], 2)]),
        ["Общо", evro(vlezli, 2), evro(izlezli, 2), evro(r2(vlezli - izlezli), 2)],
      ],
    },
    prazno: redove.every((r) => r.prazen || (suma(r.vlezli) === 0 && suma(r.izlezli) === 0)),
  };
}

function izvodMeseci(redove: readonly RedMesec[], ostatak: readonly (number | null)[]): string {
  const vs = redove.flatMap((r, i) => (ostatak[i] === null ? [] : [{ m: r.mesec, o: ostatak[i] as number, teche: i === redove.length - 1 }]));
  const palni = vs.filter((v) => !v.teche);
  if (!palni.length) {
    const v = vs[0];
    if (!v) return "Още няма данни по месеци";
    return v.o < 0 ? `${glavna(mesec(v.m, true))} дотук е на минус с ${evro(-v.o)}` : `През ${mesec(v.m, true)} дотук остават ${evro(v.o)}`;
  }
  const minus = palni.filter((v) => v.o < 0);
  if (minus.length) {
    const nay = minus.reduce((a, b) => (b.o < a.o ? b : a));
    if (minus.length === 1) return `${glavna(mesec(nay.m, true))} е на минус с ${evro(-nay.o)}`;
    const kolko = minus.length === palni.length ? `всичките ${palni.length} пълни месеца са на минус` : `${minus.length} от ${broi(palni.length, "пълен месец", "пълни месеца")} са на минус`;
    return `${glavna(mesec(nay.m, true))} е на минус с ${evro(-nay.o)}, ${minus.length === palni.length ? "" : "общо "}${kolko}`;
  }
  const nay = palni.reduce((a, b) => (b.o > a.o ? b : a));
  return `Най-силен месец е ${mesec(nay.m, true)}: останаха ${evro(nay.o)}`;
}

export type Edro = { predi: string; suma: number; sled: string; losho?: boolean };

/** „Останаха 44 700 € през 2026“; на минус: „На минус с 3 900 € през 2026“. */
export const edroOstanali = (ostanali: number, koga: string, dumi = "Останаха"): Edro =>
  ostanali < 0 ? { predi: "На минус с", suma: -ostanali, sled: koga, losho: true } : { predi: dumi, suma: ostanali, sled: koga };

/** Ако сметката падне, пада само графиката: страницата с парите продължава да работи. */
export function opitay<T>(ime: string, f: () => T): T | null {
  try {
    return f();
  } catch (e) {
    console.error(`[admin/viz-pari/${ime}]`, e);
    return null;
  }
}

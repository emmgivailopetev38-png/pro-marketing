/* Чистата логика на демото (без React): сумите на количката, капацитетът на залите и
   свободните стаи. Покрита е с тест (smetki.test.ts). */

import { ZALI, PODREDBI, type PodredbaKey, type ZalaKey } from "../_zali3d/tipove";
import { MENU, STAI, type Yastie } from "./sait-danni";

/** 930 → „9,30 €“ */
export function evro(centa: number): string {
  const cyalo = Math.floor(centa / 100);
  const ost = String(centa % 100).padStart(2, "0");
  const grupirano = String(cyalo).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return `${grupirano},${ost} €`;
}

export type Kolichka = Record<string, number>;

export type RedKolichka = { yastie: Yastie; broi: number; centa: number };

export function redove(k: Kolichka): RedKolichka[] {
  return MENU.filter((y) => (k[y.id] ?? 0) > 0).map((y) => ({ yastie: y, broi: k[y.id], centa: y.centa * k[y.id] }));
}

export function suma(k: Kolichka): number {
  return redove(k).reduce((s, r) => s + r.centa, 0);
}

export function broiArtikuli(k: Kolichka): number {
  return Object.values(k).reduce((s, n) => s + n, 0);
}

export function dobavi(k: Kolichka, id: string, delta: number): Kolichka {
  const n = Math.max(0, Math.min(20, (k[id] ?? 0) + delta));
  const nov = { ...k };
  if (n === 0) delete nov[id];
  else nov[id] = n;
  return nov;
}

/* ── Залите ── */
export type Alternativa = { zala: ZalaKey; podredba: PodredbaKey; kapacitet: number };

export type ProverkaZala =
  | { ok: true; kapacitet: number }
  | { ok: false; kapacitet: number; alternativi: Alternativa[] };

/** Събират ли се гостите; ако не, кои други подредби и зали ги събират (най-малката подходяща първа). */
export function proveriZala(zala: ZalaKey, podredba: PodredbaKey, gosti: number): ProverkaZala {
  const kapacitet = ZALI[zala].kapacitet[podredba];
  if (gosti <= kapacitet) return { ok: true, kapacitet };
  const alternativi: Alternativa[] = [];
  for (const z of Object.values(ZALI)) {
    for (const p of Object.keys(PODREDBI) as PodredbaKey[]) {
      if (z.key === zala && p === podredba) continue;
      if (z.kapacitet[p] >= gosti) alternativi.push({ zala: z.key, podredba: p, kapacitet: z.kapacitet[p] });
    }
  }
  alternativi.sort((a, b) => a.kapacitet - b.kapacitet);
  return { ok: false, kapacitet, alternativi };
}

/** Най-голямата подредба изобщо (за съобщението над капацитета). */
export function naiGolyama(): Alternativa {
  let best: Alternativa = { zala: "puldin", podredba: "kino", kapacitet: 0 };
  for (const z of Object.values(ZALI)) {
    for (const p of Object.keys(PODREDBI) as PodredbaKey[]) {
      if (z.kapacitet[p] > best.kapacitet) best = { zala: z.key, podredba: p, kapacitet: z.kapacitet[p] };
    }
  }
  return best;
}

/* ── Стаите ── */
export function noshtuvki(ot: string, do_: string): number {
  if (!ot || !do_) return 0;
  const a = Date.parse(`${ot}T12:00:00Z`);
  const b = Date.parse(`${do_}T12:00:00Z`);
  if (Number.isNaN(a) || Number.isNaN(b)) return 0;
  return Math.round((b - a) / 86_400_000);
}

/** Кои стаи събират толкова гости (по максималния капацитет от сайта). */
export function staiZa(gosti: number) {
  return STAI.filter((s) => gosti <= s.maks);
}

/** Примерен номер на заявка от брояч, без случайност (същият на сървъра и в браузъра). */
export function nomer(prefiks: string, n: number): string {
  return `${prefiks}-${String(1200 + n * 7).padStart(4, "0")}`;
}

/** „2026-12-18“ → „18.12.2026“ */
export function data(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  return m ? `${m[3]}.${m[2]}.${m[1]}` : iso;
}

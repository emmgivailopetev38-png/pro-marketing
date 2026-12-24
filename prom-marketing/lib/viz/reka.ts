/**
 * „Реката“: чистата сметка зад потока от контакт до клиент на /admin.
 *
 * Ширината на всяко корито е точната бройка хора в един мащаб (минимум 3 px, за да се
 * вижда и един човек). Същата подредба се чертае легнала (широко) или изправена (тясно):
 * сметката е в две оси, s (по течението) и t (напречно), и чак накрая става x/y.
 * Парите имат отделна сметка и свой мащаб, защото не са хора: reka-pari.ts. Лентата по етапи е в
 * reka-lenta.ts, целта в reka-cel.ts. Всичко се внася оттук.
 */

import { cyalo, lerp, mezhdu, MIN_DEBELINA, okr, pt, PX_NA_CHOVEK, type Tochka2 } from "./reka-obshto";
import type { RekaPari } from "./reka-pari";

export { MIN_DEBELINA, type Tochka2 } from "./reka-obshto";
export * from "./reka-cel";
export * from "./reka-lenta";
export * from "./reka-pari";

export type RekaChovek = { id: string; ime: string; pod?: string; href?: string };
export type RekaIztochnik = { kluch: string; ime: string; /** цялото име за таблицата и подсказката, ако `ime` е съкратено */ dalgo?: string; broi: number; /** токен, напр. "--iz-meta" */ cvyat: string; href?: string };
export type RekaStapka = {
  kluch: string;
  /** „контакта“, „разговора“ */ ime: string;
  /** при бройка 1: „разговор“ */ ime1?: string;
  /** за дела на следващата стъпка: „контактите“ → „47 % от контактите“ */ imeOt?: string;
  broi: number;
  /** заглавие на чекмеджето: „Разговори“ */ zaglavie?: string;
  /** пояснение вместо дела, напр. „чакат 21 500 €“ */ pod?: string;
  href?: string;
  hora?: RekaChovek[];
};
export type RekaRakav = { /** kluch на стъпката, след която спират */ sledStapka: string; /** „без разговор“ */ ime: string; broi: number; hora?: RekaChovek[]; href?: string };
export type RekaVhod = {
  iztochnici: RekaIztochnik[];
  stapki: RekaStapka[];
  rakavi: RekaRakav[];
  tesnina?: { sledStapka: string; etiket: string } | null;
  pari?: RekaPari | null;
};

/** Едно корито: два ръба, всеки е кубична крива в готови x/y. */
export type Korito = { kluch: string; vid: "iztochnik" | "stvol" | "glavno" | "rakav"; stapka: number; a: Tochka2[]; b: Tochka2[]; put: string; dalzhina: number; debelina: number };
export type EzeroG = { x: number; y: number; r: number; tochki: Tochka2[]; rt: number };
export type IztochnikG = RekaIztochnik & { x: number; y: number; debelina: number };
export type StapkaG = RekaStapka & {
  nomer: number; imeVid: string; dyal: string | null; dyalKratak: string | null;
  /** котвата на надписа: горе в средата (легнала) или горе вдясно (изправена) */ x: number; y: number;
  /** колко място има надписът */ shirina: number;
  debelina: number; cherta: [Tochka2, Tochka2] | null;
};
export type RakavG = RekaRakav & { stapka: number; ezero: EzeroG; tesnina: string | null; /** горният среден край на надписа */ x: number; y: number };
export type RekaGeometriya = {
  prazna: boolean; posoka: "legnala" | "izpravena"; W: number; H: number;
  lidove: number; /** px на човек */ mashtab: number;
  koryta: Korito[]; iztochnici: IztochnikG[]; stapki: StapkaG[]; rakavi: RakavG[];
  krai: EzeroG | null; /** сухото корито до стъпките с 0 */ suho: Tochka2[];
  /** всички фигури в един път: по него се чертаят поясите на дълбочината */ silueta: string;
  /** оста на преливането и мястото на всяка стъпка по нея (0–1) */ prelivane: { ot: Tochka2; do: Tochka2; stopove: number[] };
};

export const MAX_IZTOCHNICI = 7;
/** Под тази ширина на самата река тя се изправя. */
export const PRAG_LEGNALA = 720;
const TAVAN_EZERO = 160;

const suma = (a: number[]): number => a.reduce((s, x) => s + x, 0);
/** Груба ширина на надпис; Sofia Sans е около половин кегел на знак. */
export const shirinaNaTekst = (s: string, kegel: number): number => s.length * kegel * 0.53;

/** Името на CSS цвета: "--iz-meta" → "var(--iz-meta, …)", готова стойност минава непроменена. */
export const cvyat = (c: string): string => (c.startsWith("--") ? `var(${c}, #6f8f96)` : c);

/** Цветът на стъпка i от n: от вода (--reka-1) към златно (--reka-4). */
export function cvyatNaStapka(i: number, n: number): string {
  const v = n <= 1 ? 0 : mezhdu(i / (n - 1), 0, 1) * 3;
  const a = Math.min(3, Math.floor(v));
  const d = Math.round((v - a) * 100);
  return d === 0 ? `var(--reka-${a + 1})` : `color-mix(in srgb, var(--reka-${a + 2}) ${d}%, var(--reka-${a + 1}))`;
}

/** Дял в проценти за надпис. Нищо от нищо няма дял; малкото не става „0 %“. */
export function dyalNadpis(chast: number, cyaloto: number): string | null {
  if (!(cyaloto > 0) || !Number.isFinite(chast)) return null;
  const p = (chast / cyaloto) * 100;
  return p > 0 && p < 1 ? "под 1\u00a0%" : `${Math.round(p)}\u00a0%`;
}

/** Подрежда по големина, маха нулите и слива излишните в „Друго“. Липсващите до общото също са „Друго“. */
export function sabranite(iztochnici: RekaIztochnik[], lidove: number): RekaIztochnik[] {
  const zhivi = iztochnici.map((z) => ({ ...z, broi: cyalo(z.broi) })).filter((z) => z.broi > 0);
  const jeDrugo = (z: RekaIztochnik) => z.kluch === "drugo" || z.ime === "Друго";
  let ostatak = suma(zhivi.filter(jeDrugo).map((z) => z.broi)) + Math.max(0, lidove - suma(zhivi.map((z) => z.broi)));
  let imena = zhivi.filter((z) => !jeDrugo(z)).sort((p, q) => q.broi - p.broi);
  const mesta = MAX_IZTOCHNICI - (ostatak > 0 ? 1 : 0);
  if (imena.length > mesta) {
    ostatak += suma(imena.slice(MAX_IZTOCHNICI - 1).map((z) => z.broi));
    imena = imena.slice(0, MAX_IZTOCHNICI - 1);
  }
  const staro = zhivi.find(jeDrugo);
  return ostatak > 0 ? [...imena, { kluch: "drugo", ime: "Друго", cvyat: staro?.cvyat ?? "--iz-drugo", href: staro?.href, broi: ostatak }] : imena;
}

export function tochkaPoKriva(p: Tochka2[], t: number): Tochka2 {
  const u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
  return [a * p[0][0] + b * p[1][0] + c * p[2][0] + d * p[3][0], a * p[0][1] + b * p[1][1] + c * p[2][1] + d * p[3][1]];
}
/** Мястото на човек в коритото: `t` по течението, `napreki` от 0 (единия ръб) до 1. */
export function vKorito(k: Pick<Korito, "a" | "b">, t: number, napreki: number): Tochka2 {
  const p = tochkaPoKriva(k.a, t), q = tochkaPoKriva(k.b, t);
  return [lerp(p[0], q[0], napreki), lerp(p[1], q[1], napreki)];
}
/** Струя вътре в коритото (за тънките линии на течението). */
export function struya(k: Pick<Korito, "a" | "b">, napreki: number): string {
  const m = k.a.map((p, i): Tochka2 => [lerp(p[0], k.b[i][0], napreki), lerp(p[1], k.b[i][1], napreki)]);
  return `M${pt(m[0])}C${pt(m[1])} ${pt(m[2])} ${pt(m[3])}`;
}

function ezero(broi: number, x: number, y: number, rMax: number): EzeroG {
  const n = Math.min(broi, TAVAN_EZERO);
  if (n === 0) return { x, y, r: 0, tochki: [], rt: 0 };
  const stapka = Math.min(5.4, rMax / Math.sqrt(n));
  const tochki = Array.from({ length: n }, (_, j): Tochka2 => {
    const r = n === 1 ? 0 : stapka * Math.sqrt(j + 0.5), u = j * 2.39996;
    return [okr(x + r * Math.cos(u)), okr(y + r * Math.sin(u))];
  });
  return { x, y, r: okr(Math.max(7, stapka * Math.sqrt(n) + 2)), tochki, rt: okr(mezhdu(stapka * 0.36, 1.2, 1.9)) };
}

const krag = (e: EzeroG, plus: number): string => {
  const r = okr(e.r + plus);
  return `M${okr(e.x - r)} ${okr(e.y)}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`;
};

export function narediReka(vhod: RekaVhod, shirina: number): RekaGeometriya {
  const legnala = shirina >= PRAG_LEGNALA;
  const W = Math.round(legnala ? shirina : mezhdu(shirina || 0, 280, 520));
  const broiki = vhod.stapki.map((s) => cyalo(s.broi));
  const lidove = broiki[0] ?? 0;
  const posoka = legnala ? "legnala" : "izpravena";
  if (lidove === 0) {
    return { prazna: true, posoka, W, H: 0, lidove: 0, mashtab: 0, koryta: [], iztochnici: [], stapki: [], rakavi: [], krai: null, suho: [], silueta: "", prelivane: { ot: [0, 0], do: [0, 0], stopove: [] } };
  }
  const n = broiki.length;
  const P = (s: number, t: number): Tochka2 => (legnala ? [s, t] : [t, s]);
  const iztochnici = sabranite(vhod.iztochnici, lidove);

  /* ---------- един мащаб за всички корита ---------- */
  const T = Math.min(legnala ? 172 : Math.min(150, W * 0.34), lidove * PX_NA_CHOVEK);
  const mashtab = T / lidove;
  /* стъпка, по-голяма от предишната, е грешка в данните: числото остава, коритото не прелива */
  const tekat = broiki.reduce<number[]>((a, b, i) => [...a, i === 0 ? b : Math.min(b, a[i - 1])], []);
  const deb = (b: number): number => (b <= 0 ? 0 : Math.max(MIN_DEBELINA, b * mashtab));
  const w = tekat.map(deb);

  const poStapka = new Map(vhod.rakavi.map((r) => [r.sledStapka, r]));
  const rak = vhod.stapki.map((s, i) => {
    const r = i < n - 1 ? poStapka.get(s.kluch) : undefined;
    const broi = cyalo(r?.broi);
    return r && broi > 0 && w[i] > 0 ? { r: { ...r, broi }, w: Math.min(w[i], deb(broi)) } : null;
  });

  /* ---------- по течението ---------- */
  const naiDalgoIme = Math.max(...iztochnici.map((z) => shirinaNaTekst(z.ime, 15) + String(z.broi).length * 11), 60);
  const imeStapka = Math.max(...vhod.stapki.map((s) => shirinaNaTekst(s.ime, legnala ? 16 : 15)));
  const levo = Math.round(mezhdu(imeStapka + 14, 84, W * 0.36)); // колоната с надписите на изправената река
  const sz = legnala ? Math.round(mezhdu(naiDalgoIme + 38, 104, 200)) : 30;
  const tr = sz + (legnala ? mezhdu(W * 0.11, 70, 132) : 92);
  const tk = tr + (legnala ? mezhdu(W * 0.05, 40, 60) : 46);
  const vala = legnala ? [0, 16, 4, 18, 26, 22] : [0, 6, 0, 8, 12, 10];
  const t0 = legnala ? 116 : levo + 12;
  const top = w.map((_, i) => t0 + (n > 1 ? vala[Math.min(i, vala.length - 1)] : 0) * (legnala ? Math.min(1, T / 90) : 1));
  const S: number[] = [tk];
  const rMax = legnala ? 48 : mezhdu(W * 0.12, 34, 46);
  const rEz = (b: number) => ezero(b, 0, 0, rMax).r;
  const rGol = Math.max(0, ...rak.map((r) => (r ? rEz(r.r.broi) : 0)));
  const kraiR = tekat[n - 1] > 0 ? Math.max(9, Math.min(legnala ? 26 : 30, 6.2 * Math.sqrt(Math.min(tekat[n - 1], TAVAN_EZERO)))) : 0;
  const dolu = t0 + T + 74 + rGol * 2; // долният ръб на съзвездията в легналата
  const cDesno = W - Math.max(46, rGol + 8); // средата на съзвездията в изправената

  /* половината височина на съзвездието заедно с ръкава, който влиза в него (за изправената) */
  const polu = (p: { r: { broi: number }; w: number }): number => Math.max(rEz(p.r.broi), p.w / 2 - 3);

  if (legnala) {
    const posleden = W - 84;
    const mn = Math.max(1, n - 1), obshto = Math.max(0, posleden - tk);
    const osnova = Math.min(obshto / mn, Math.max(100, imeStapka + 18));
    const tezhesti = Array.from({ length: mn }, (_, i) => 24 + (rak[i]?.w ?? 0));
    const izlishak = obshto - osnova * mn;
    for (let i = 1; i < n; i++) S.push(S[i - 1] + osnova + (izlishak * tezhesti[i - 1]) / suma(tezhesti));
  } else {
    let zaeto = -Infinity; // докъде стига предишният ръкав с надписа му
    for (let i = 1; i <= n; i++) {
      const p = rak[i - 1];
      if (p) {
        const r = polu(p), sred = S[i - 1] + 16 + p.w / 2;
        zaeto = sred + r + 46 + (vhod.tesnina?.sledStapka === p.r.sledStapka ? 36 : 0);
      }
      if (i === n) break;
      const sl = rak[i];
      const nuzhno = sl ? zaeto + 8 + polu(sl) - 16 - sl.w / 2 : -Infinity;
      S.push(Math.max(S[i - 1] + 96, nuzhno));
    }
    S.push(zaeto);
  }

  /* ---------- коритата ---------- */
  const koryta: Korito[] = [];
  const dobavi = (kluch: string, vid: Korito["vid"], stapka: number, debelina: number, a: Tochka2[], b: Tochka2[]): Korito => {
    const ax = a.map((q) => P(q[0], q[1])), bx = b.map((q) => P(q[0], q[1]));
    let dalzhina = 0, pr = vKorito({ a: ax, b: bx }, 0, 0.5);
    for (let i = 1; i <= 12; i++) {
      const sl = vKorito({ a: ax, b: bx }, i / 12, 0.5);
      dalzhina += Math.hypot(sl[0] - pr[0], sl[1] - pr[1]);
      pr = sl;
    }
    const put = `M${pt(ax[0])}C${pt(ax[1])} ${pt(ax[2])} ${pt(ax[3])}L${pt(bx[3])}C${pt(bx[2])} ${pt(bx[1])} ${pt(bx[0])}Z`;
    const k = { kluch, vid, stapka, a: ax, b: bx, put, dalzhina, debelina };
    koryta.push(k);
    return k;
  };
  const pravo = (kluch: string, vid: Korito["vid"], st: number, s0: number, a0: number, w0: number, s1: number, a1: number, w1: number) => {
    const m = (s0 + s1) / 2;
    return dobavi(kluch, vid, st, w0, [[s0, a0], [m, a0], [m, a1], [s1, a1]], [[s0, a0 + w0], [m, a0 + w0], [m, a1 + w1], [s1, a1 + w1]]);
  };

  /* източниците: дебелината е бройката, а в ствола се събират точно до ширината му */
  const zw = iztochnici.map((z) => deb(z.broi));
  const doStvola = suma(zw) > 0 ? w[0] / suma(zw) : 0;
  const izt: IztochnikG[] = [];
  {
    const m = zw.length;
    const mezhdina = legnala
      ? zw.map((v, i) => (i === m - 1 ? 0 : Math.max(14, 28 - (v + zw[i + 1]) / 2)))
      : zw.map((_, i) => (i === m - 1 ? 0 : Math.max(6, (W - 8 - suma(zw)) / Math.max(m, 1))));
    const cyala = suma(zw) + suma(mezhdina);
    let t = legnala ? Math.max(18, t0 + w[0] / 2 - cyala / 2) : Math.max(4, (W - cyala) / 2);
    let v = top[0];
    iztochnici.forEach((z, i) => {
      const k = pravo(`iz-${z.kluch}`, "iztochnik", 0, sz, t, zw[i], tr, v, zw[i] * doStvola);
      koryta[koryta.length - 1] = { ...k, stapka: i };
      const [x, y] = P(sz, t + zw[i] / 2);
      izt.push({ ...z, x, y, debelina: zw[i] });
      t += zw[i] + mezhdina[i];
      v += zw[i] * doStvola;
    });
  }
  pravo("stvol", "stvol", 0, tr, top[0], w[0], tk, top[0], w[0]);

  const rakavi: RakavG[] = [];
  let predishenC = -Infinity;
  for (let i = 0; i < n - 1; i++) {
    if (w[i + 1] > 0) pravo(`gl-${i}`, "glavno", i, S[i], top[i], w[i + 1], S[i + 1], top[i + 1], w[i + 1]);
    const p = rak[i];
    if (!p) continue;
    const ta = top[i] + w[i] - p.w, tb = top[i] + w[i];
    const ez0 = ezero(p.r.broi, 0, 0, rMax);
    const desnoOt = legnala ? (S[i + 1] ?? W) - S[i] : 0;
    const wk = legnala ? Math.min(p.w, Math.max(MIN_DEBELINA, desnoOt - 40, 24)) : p.w;
    let c = S[i] + 16 + wk / 2;
    if (legnala) c = Math.min(Math.max(c, predishenC + 98), W - 44);
    predishenC = c;
    const e = legnala ? dolu - ez0.r : cDesno;
    const s1 = c + wk / 2, s2 = c - wk / 2;
    dobavi(`ra-${i}`, "rakav", i, p.w,
      [[S[i], ta], [lerp(S[i], s1, 0.72), ta], [s1, lerp(ta, e, 0.3)], [s1, e]],
      [[S[i], tb], [lerp(S[i], s2, 0.72), tb], [s2, lerp(tb, e, 0.3)], [s2, e]]);
    const [x, y] = P(c, e);
    const ez = ezero(p.r.broi, x, y, rMax);
    rakavi.push({ ...p.r, stapka: i, ezero: ez, tesnina: vhod.tesnina?.sledStapka === p.r.sledStapka ? vhod.tesnina.etiket : null, x, y: legnala ? dolu + 6 : y + polu(p) + 4 });
  }

  /* ---------- краят: клиентите ---------- */
  let krai: EzeroG | null = null;
  const sEnd = S[n - 1], wEnd = w[n - 1];
  if (wEnd > 0 && n > 1) {
    const sredT = top[n - 1] + wEnd / 2;
    const sk = sEnd + (legnala ? 30 : 52) + kraiR;
    const [x, y] = P(sk, sredT);
    const e = ezero(tekat[n - 1], x, y, kraiR - 3);
    krai = { ...e, r: okr(kraiR), rt: okr(Math.max(e.rt, 2.4 - Math.min(1, tekat[n - 1] / 60))) };
    pravo("krai", "glavno", n - 1, sEnd, top[n - 1], wEnd, sk - kraiR + 3, sredT - Math.min(wEnd, kraiR) / 2, Math.min(wEnd, kraiR));
  }
  const posledna = w.reduce((p, v, i) => (v > 0 ? i : p), 0);
  const suho = posledna < n - 1 ? w.map((v, i) => P(S[i] ?? 0, top[i] + v / 2)).slice(posledna) : [];

  /* ---------- надписите на стъпките ---------- */
  const stapki = vhod.stapki.map((s, i): StapkaG => {
    const pred = i > 0 ? broiki[i - 1] : 0;
    const dyalKratak = i > 0 ? dyalNadpis(broiki[i], pred) : null;
    const sred = i === 0 ? (tr + tk) / 2 : S[i];
    const [x, y] = legnala ? [sred, 8] : [top[i] - 12, i === 0 ? tr - 6 : S[i] - 26];
    const lyavo = i === 0 ? 140 : S[i] - (i === 1 ? (tr + tk) / 2 : S[i - 1]);
    const dyasno = i === n - 1 ? (W - S[i]) * 2 : S[i + 1] - sred;
    return {
      ...s, broi: broiki[i], nomer: i, dyalKratak,
      imeVid: broiki[i] === 1 && s.ime1 ? s.ime1 : s.ime,
      dyal: dyalKratak ? `${dyalKratak} от ${vhod.stapki[i - 1].imeOt ?? "предишните"}` : null,
      x: okr(x), y: okr(y), shirina: Math.round(legnala ? Math.min(lyavo, dyasno, 190) - 6 : levo),
      debelina: w[i],
      cherta: i === 0 ? null : [P(S[i], top[i] - 7), P(S[i], top[i] + Math.max(w[i], 3) + 7)],
    };
  });

  const imaTesnina = rakavi.some((r) => r.tesnina);
  const doluIztochnici = Math.max(...izt.map((z) => z.y + z.debelina / 2 + 20));
  const H = legnala
    ? Math.max(rakavi.length ? dolu + 6 + 46 + (imaTesnina ? 38 : 0) + 10 : t0 + T + 50, doluIztochnici)
    : Math.max(S[n - 1] + 64, (krai ? krai.y + krai.r : 0) + 14, S[n] + 12);
  const kraiOs = Math.max(S[n - 1], tr + 1);
  return {
    prazna: false, posoka, W, H: Math.round(H), lidove, mashtab, koryta, iztochnici: izt, stapki, rakavi, krai, suho,
    silueta: koryta.map((k) => k.put).join("") + rakavi.map((r) => krag(r.ezero, 3)).join("") + (krai ? krag(krai, 3) : ""),
    prelivane: { ot: P(tr, 0), do: P(kraiOs, 0), stopove: stapki.map((_, i) => (i === 0 ? 0 : mezhdu((S[i] - tr) / (kraiOs - tr), 0, 1))) },
  };
}

/* ==================== течението ==================== */

/** Пътят на една точка: коритата едно след друго и мястото напречно в тях. */
export type Kapka = { put: { k: number; ot: number; do: number }[]; dalzhina: number; faza: number; skorost: number; klient: boolean };

/** По една точка на човек, до `tavan`. Същият вход дава същите точки (без истинска случайност). */
export function napraviKapki(g: RekaGeometriya, tavan = 250): Kapka[] {
  const M = Math.min(g.lidove, tavan);
  if (g.prazna || M <= 0) return [];
  let zarno = 7;
  const sluchai = () => (zarno = (zarno * 16807) % 2147483647) / 2147483647;
  const nomer = new Map(g.koryta.map((k, i) => [k.kluch, i]));
  const sboreni = g.iztochnici.map((z) => z.broi), vsichko = suma(sboreni) || 1;
  const razmesen = Array.from({ length: M }, (_, i) => i);
  for (let i = M - 1; i > 0; i--) {
    const j = Math.floor(sluchai() * (i + 1));
    [razmesen[i], razmesen[j]] = [razmesen[j], razmesen[i]];
  }
  const B = g.stapki.map((s) => s.broi);
  return razmesen.map((r, i) => {
    const chovek = ((i + 0.5) / M) * g.lidove; // колкото по-малък номер, толкова по-надалеч е стигнал
    let vIzt = ((r + 0.5) / M) * vsichko, zi = 0, predi = 0;
    while (zi < sboreni.length - 1 && vIzt >= sboreni[zi]) { vIzt -= sboreni[zi]; predi += sboreni[zi]; zi++; }
    const put: Kapka["put"] = [];
    const slozhi = (kl: string, ot: number, doo = ot) => { const k = nomer.get(kl); if (k !== undefined) put.push({ k, ot: mezhdu(ot, 0.03, 0.97), do: mezhdu(doo, 0.03, 0.97) }); };
    const z = g.iztochnici[zi];
    if (z) slozhi(`iz-${z.kluch}`, vIzt / z.broi);
    slozhi("stvol", (predi + vIzt) / vsichko, chovek / g.lidove);
    let st = 0;
    while (st < B.length - 1 && chovek < B[st + 1]) { slozhi(`gl-${st}`, chovek / B[st + 1]); st++; }
    const klient = st === B.length - 1;
    if (klient) slozhi("krai", chovek / Math.max(1, B[st]));
    else slozhi(`ra-${st}`, (chovek - B[st + 1]) / Math.max(1, B[st] - B[st + 1]));
    return { put, dalzhina: Math.max(1, suma(put.map((q) => g.koryta[q.k].dalzhina))), faza: sluchai(), skorost: 0.85 + sluchai() * 0.3, klient };
  });
}

/** Къде е точката след `sek` секунди: x, y и колко е плътна (ръкавите избледняват). */
export function kadeEKapkata(g: RekaGeometriya, q: Kapka, sek: number, pxNaSek = 26): [number, number, number] | null {
  let z = ((q.faza + (sek * pxNaSek * q.skorost) / q.dalzhina) % 1) * q.dalzhina;
  for (const p of q.put) {
    const k = g.koryta[p.k];
    if (z <= k.dalzhina) {
      const u = k.dalzhina > 0 ? z / k.dalzhina : 0, e = u * u * (3 - 2 * u);
      const [x, y] = vKorito(k, u, lerp(p.ot, p.do, e));
      return [x, y, k.vid === "rakav" ? 0.85 * (1 - u * 0.75) : 0.88];
    }
    z -= k.dalzhina;
  }
  return null;
}

/* ==================== думите ==================== */

/** Едно изречение за четец: стъпките и къде се запушва. */
export function izvodNaRekata(vhod: RekaVhod): string {
  const st = vhod.stapki.map((s) => `${cyalo(s.broi)} ${cyalo(s.broi) === 1 && s.ime1 ? s.ime1 : s.ime}`).join(", ");
  const t = vhod.tesnina ? vhod.rakavi.find((r) => r.sledStapka === vhod.tesnina?.sledStapka) : undefined;
  return `Пътят до клиент: ${st}.${t ? ` ${vhod.tesnina?.etiket}: ${cyalo(t.broi)} ${t.ime}.` : ""}`;
}

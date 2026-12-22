/* Подредбите на залите — чиста геометрия без three.js, за да се тества.
   Координати в метри: x = ширина (0…sh), z = дължина (0…d).
   Челната стена с екрана е при z = 0, вратата е по средата на задната стена (z = d).
   Стол с ъгъл 0 гледа към екрана (−z). */

import { ZALI, type PodredbaKey, type ZalaKey } from "./tipove";

export const VISOCHINA = 3.2;
/** отпечатък на стол (квадрат) */
export const STOL = 0.5;
/** свободно зад последния ред до задната стена (минаване + кафе масата) */
export const OTZAD = 1.3;

export interface Mesto {
  x: number;
  z: number;
  /** завъртане около y; 0 = гледа към екрана */
  ugal: number;
}

export interface Masa {
  x: number;
  z: number;
  /** размер по x */
  sh: number;
  /** размер по z */
  d: number;
  /** индексите на местата, които са на тази маса */
  mesta: number[];
  /** П-образната маса стои цялата, независимо от гостите */
  vinagi: boolean;
}

export interface Kutiya {
  ime: string;
  x0: number;
  z0: number;
  x1: number;
  z1: number;
}

export interface Raspolozhenie {
  mesta: Mesto[];
  masi: Masa[];
}

/** Оборудването, което стои на едно място (екран, трибуна, флипчарт, колони, кафе, врата). */
export function oborudvane(zala: ZalaKey) {
  const { d, sh } = ZALI[zala].razmer;
  const cx = sh / 2;
  const golyama = zala === "puldin";
  const ekran = golyama ? { sh: 3.5, h: 2.5, dolu: 0.55 } : { sh: 2.0, h: 1.55, dolu: 0.85 };
  const tribuna = { x: cx - ekran.sh / 2 - 0.75, z: 0.8, sh: 0.62, d: 0.5 };
  const flipchart = { x: cx + ekran.sh / 2 + 0.6, z: 0.55 };
  const koloni = [
    { x: 0.45, z: 0.5 },
    { x: sh - 0.45, z: 0.5 },
  ];
  const kafe = { x0: cx + 1.15, x1: cx + 2.75, z0: d - 0.72, z1: d - 0.08 };
  const vrata = { x0: cx - 0.8, x1: cx + 0.8, h: 2.3 };
  return { d, sh, cx, golyama, ekran, tribuna, flipchart, koloni, kafe, vrata };
}

/** Кутиите на оборудването — за проверката, че нищо не се застъпва. */
export function kutiiOborudvane(zala: ZalaKey): Kutiya[] {
  const o = oborudvane(zala);
  return [
    { ime: "трибуна", x0: o.tribuna.x - o.tribuna.sh / 2, x1: o.tribuna.x + o.tribuna.sh / 2, z0: o.tribuna.z - o.tribuna.d / 2, z1: o.tribuna.z + o.tribuna.d / 2 },
    { ime: "флипчарт", x0: o.flipchart.x - 0.4, x1: o.flipchart.x + 0.4, z0: o.flipchart.z - 0.35, z1: o.flipchart.z + 0.35 },
    ...o.koloni.map((k) => ({ ime: "колона", x0: k.x - 0.3, x1: k.x + 0.3, z0: k.z - 0.3, z1: k.z + 0.3 })),
    { ime: "кафе", ...o.kafe },
  ];
}

const sortCentar = (cx: number) => (a: Mesto, b: Mesto) => a.z - b.z || Math.abs(a.x - cx) - Math.abs(b.x - cx) || a.x - b.x;

function kino(zala: ZalaKey, kap: number): Raspolozhenie {
  const { d, sh, cx, golyama } = oborudvane(zala);
  const p = 0.56;
  const red = golyama ? 1.0 : 0.92;
  const kraj = 0.55;
  const pateka = golyama ? 1.3 : 1.0;
  const z0 = golyama ? 2.5 : 1.9;
  const n = Math.floor(((sh - 2 * kraj - pateka) / 2 + 0.06) / p);
  const mesta: Mesto[] = [];
  for (let r = 0; mesta.length < kap; r++) {
    const z = z0 + r * red;
    for (let k = 0; k < n && mesta.length < kap; k++) {
      const dx = pateka / 2 + p / 2 + k * p;
      mesta.push({ x: cx - dx, z, ugal: 0 });
      if (mesta.length < kap) mesta.push({ x: cx + dx, z, ugal: 0 });
    }
    if (z + STOL / 2 > d - OTZAD) throw new Error(`киносалон: ${kap} места не се събират в ${ZALI[zala].ime}`);
  }
  return { mesta, masi: [] };
}

function klas(zala: ZalaKey, kap: number): Raspolozhenie {
  const { d, sh, cx, golyama } = oborudvane(zala);
  const kraj = 0.5;
  const pateka = golyama ? 1.2 : 1.0;
  const masaD = 0.5;
  const red = 1.3;
  const z0 = golyama ? 2.6 : 1.9;
  const strana = (sh - 2 * kraj - pateka) / 2;
  let dalzh = 1.8;
  let naMasa = 3;
  let nMasi = Math.floor((strana + 0.1) / (dalzh + 0.1));
  if (nMasi === 0) {
    dalzh = 1.2;
    naMasa = 2;
    nMasi = Math.max(1, Math.floor((strana + 0.1) / (dalzh + 0.1)));
  }
  const mesta: Mesto[] = [];
  const masi: Masa[] = [];
  for (let r = 0; mesta.length < kap; r++) {
    const zm = z0 + r * red;
    const zs = zm + masaD / 2 + 0.3;
    if (zs + STOL / 2 > d - OTZAD) throw new Error(`класна стая: ${kap} места не се събират в ${ZALI[zala].ime}`);
    for (let k = 0; k < nMasi && mesta.length < kap; k++) {
      const dx = pateka / 2 + dalzh / 2 + k * (dalzh + 0.1);
      for (const strana of [-1, 1]) {
        if (mesta.length >= kap) break;
        const mx = cx + strana * dx;
        const masa: Masa = { x: mx, z: zm, sh: dalzh, d: masaD, mesta: [], vinagi: false };
        for (let s = 0; s < naMasa && mesta.length < kap; s++) {
          // от пътеката навън
          const ox = -strana * (dalzh / 2 - dalzh / naMasa / 2) + strana * s * (dalzh / naMasa);
          masa.mesta.push(mesta.length);
          mesta.push({ x: mx + ox, z: zs, ugal: 0 });
        }
        masi.push(masa);
      }
    }
  }
  return { mesta, masi };
}

function pObrazno(zala: ZalaKey, kap: number): Raspolozhenie {
  const { d, sh, cx, golyama } = oborudvane(zala);
  const p = 0.6;
  const md = 0.6;
  const zA = golyama ? 2.2 : 1.3;
  const pw = Math.min(sh - 1.9, 7.2);
  const xL = cx - pw / 2;
  const xR = cx + pw / 2;
  const nb = Math.floor(pw / p + 1e-6);
  const zbMax = d - OTZAD - md - 0.55;
  const naMax = Math.floor((zbMax - zA - 0.05) / p + 1e-6);
  const na = Math.min(naMax, Math.ceil((kap - nb) / 2));
  const zb = zA + na * p + 0.05;
  type S = Mesto & { vatre: boolean };
  const vsichki: S[] = [];
  for (let i = 0; i < na; i++) {
    const z = zA + 0.05 + (i + 0.5) * p;
    vsichki.push({ x: xL - 0.3, z, ugal: -Math.PI / 2, vatre: false });
    vsichki.push({ x: xR + 0.3, z, ugal: Math.PI / 2, vatre: false });
  }
  for (let i = 0; i < nb; i++) vsichki.push({ x: cx - pw / 2 + (i + 0.5) * (pw / nb), z: zb + md + 0.3, ugal: 0, vatre: false });
  // не стигат ли местата отвън — и от вътрешната страна на рамената
  if (vsichki.length < kap) {
    for (let i = 0; i < na; i++) {
      const z = zA + 0.05 + (i + 0.5) * p;
      vsichki.push({ x: xL + md + 0.3, z, ugal: Math.PI / 2, vatre: true });
      vsichki.push({ x: xR - md - 0.3, z, ugal: -Math.PI / 2, vatre: true });
    }
  }
  if (vsichki.length < kap) throw new Error(`П-образно: ${kap} места не се събират в ${ZALI[zala].ime}`);
  const sc = sortCentar(cx);
  vsichki.sort((a, b) => Number(a.vatre) - Number(b.vatre) || sc(a, b));
  const mesta: Mesto[] = vsichki.slice(0, kap).map(({ x, z, ugal }) => ({ x, z, ugal }));

  // масите: рамената и основата, нарязани на парчета ~1,4 m
  const masi: Masa[] = [];
  const nRamo = Math.max(1, Math.round((zb - zA) / 1.4));
  const lr = (zb - zA) / nRamo;
  for (let i = 0; i < nRamo; i++) {
    const z = zA + (i + 0.5) * lr;
    masi.push({ x: xL + md / 2, z, sh: md, d: lr - 0.02, mesta: [], vinagi: true });
    masi.push({ x: xR - md / 2, z, sh: md, d: lr - 0.02, mesta: [], vinagi: true });
  }
  const nOsn = Math.max(1, Math.round(pw / 1.6));
  const lo = pw / nOsn;
  for (let i = 0; i < nOsn; i++) masi.push({ x: xL + (i + 0.5) * lo, z: zb + md / 2, sh: lo - 0.02, d: md, mesta: [], vinagi: true });
  return { mesta, masi };
}

const KESH = new Map<string, Raspolozhenie>();

/** Пълната подредба за капацитета на залата; местата са отпред назад. */
export function podredi(zala: ZalaKey, podredba: PodredbaKey): Raspolozhenie {
  const kluch = `${zala}:${podredba}`;
  const k = KESH.get(kluch);
  if (k) return k;
  const kap = ZALI[zala].kapacitet[podredba];
  const r = podredba === "kino" ? kino(zala, kap) : podredba === "klas" ? klas(zala, kap) : pObrazno(zala, kap);
  KESH.set(kluch, r);
  return r;
}

/** Колко места се виждат при толкова гости (над капацитета — не повече). */
export function vidimiMesta(zala: ZalaKey, podredba: PodredbaKey, gosti: number): number {
  const kap = ZALI[zala].kapacitet[podredba];
  return Math.max(0, Math.min(kap, Math.floor(Number.isFinite(gosti) ? gosti : 0)));
}

/** Гърбът на най-задното заето място (z в метри): зад него застава камерата „От входа“. */
export function krainaRed(zala: ZalaKey, podredba: PodredbaKey, gosti: number): number {
  const zaeti = podredi(zala, podredba).mesta.slice(0, Math.max(1, vidimiMesta(zala, podredba, gosti)));
  return Math.max(...zaeti.map((m) => m.z)) + STOL / 2;
}

/** Кутията на стол или маса — за проверките. */
export function kutiyaMesto(m: Mesto): Kutiya {
  return { ime: "стол", x0: m.x - STOL / 2, x1: m.x + STOL / 2, z0: m.z - STOL / 2, z1: m.z + STOL / 2 };
}

export function kutiyaMasa(m: Masa): Kutiya {
  return { ime: "маса", x0: m.x - m.sh / 2, x1: m.x + m.sh / 2, z0: m.z - m.d / 2, z1: m.z + m.d / 2 };
}

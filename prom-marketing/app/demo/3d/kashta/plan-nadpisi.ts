// Надписите на плана: имената, площите, размерите и етикетите се нареждат така,
// че два текста да не се застъпват и никой да не излиза от рамката.
// Чиста функция: PlanSvg рисува каквото върне, тестът мери същите рамки.

import { KASHTA, NAVES, VERANDA, type Pravoagalnik, type StaiaId } from "./danni";
import { kvm } from "./format";
import type { Kota, Proekt } from "./tipove";

export const M = 100; // 1 см в SVG

export type NadpisVid = "staia" | "plosht" | "kota" | "kotaKashta" | "etiket" | "dvor";

export type Nadpis = {
  id: string;
  tekst: string;
  vid: NadpisVid;
  x: number; // центърът, в единиците на SVG
  y: number;
  fs: number;
  vertikalen: boolean; // завъртян на -90°
};

export type KotaLiniya = { id: string; a: [number, number]; b: [number, number]; banya: boolean; t: number };

export type Razpolozhenie = {
  vb: Pravoagalnik; // в единиците на SVG
  fs: number;
  nadpisi: Nadpis[];
  linii: KotaLiniya[];
  skriti: string[]; // надписите, за които нямаше място
};

export type Nastroiki = {
  izrez?: Pravoagalnik; // в метри
  razmeri: boolean;
  grupaKoti: "banya" | "vsichki";
  etiketi: boolean;
  nadpisi: boolean;
};

// Малките помещения: при включени размери площта им не се пише.
const MALKI = new Set<StaiaId>(["wc", "ppom", "banya", "koridor"]);
const ZNAK = 0.62; // ширина на знак спрямо размера на шрифта (удебелен, с кирилица)

export function ramka(n: Nadpis): Pravoagalnik {
  const dalzh = n.tekst.length * ZNAK * n.fs;
  const vis = n.fs * 1.1;
  const w = n.vertikalen ? vis : dalzh;
  const h = n.vertikalen ? dalzh : vis;
  return { x0: n.x - w / 2, y0: n.y - h / 2, x1: n.x + w / 2, y1: n.y + h / 2 };
}

const zastapva = (a: Pravoagalnik, b: Pravoagalnik) => Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > 0.5 && Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) > 0.5;
const vatre = (a: Pravoagalnik, v: Pravoagalnik) => a.x0 >= v.x0 && a.y0 >= v.y0 && a.x1 <= v.x1 && a.y1 <= v.y1;

function granici(p: Proekt): Pravoagalnik {
  const r = [...p.steni.map((s) => s.r), VERANDA.r, NAVES.r];
  return {
    x0: Math.min(...r.map((q) => q.x0)),
    y0: Math.min(...r.map((q) => q.y0)),
    x1: Math.max(...r.map((q) => q.x1)),
    y1: Math.max(...r.map((q) => q.y1)),
  };
}

export function razpolozhi(p: Proekt, o: Nastroiki): Razpolozhenie {
  const g = granici(p);
  const zapas = o.razmeri && !o.izrez ? 1.0 : 0.12;
  const r = o.izrez ?? { x0: g.x0 - zapas, y0: g.y0 - zapas, x1: g.x1 + zapas, y1: g.y1 + zapas };
  const vb0: Pravoagalnik = { x0: r.x0 * M, y0: r.y0 * M, x1: r.x1 * M, y1: r.y1 * M };
  const fs = Math.max(vb0.x1 - vb0.x0, (vb0.y1 - vb0.y0) * 1.2) * 0.033;
  // целият план расте, за да побере котите отвън; изрезът е твърд
  const vb: Pravoagalnik = o.izrez ? vb0 : { ...vb0 };
  const granica: Pravoagalnik = o.izrez ? vb0 : { x0: -Infinity, y0: -Infinity, x1: Infinity, y1: Infinity };

  const postaveni: Nadpis[] = [];
  const skriti: string[] = [];
  const linii: KotaLiniya[] = [];
  const svobodno = (n: Nadpis) => {
    const b = ramka(n);
    return vatre(b, granica) && !postaveni.some((x) => zastapva(ramka(x), b));
  };
  // първият кандидат, който се събира; после по-дребен шрифт; иначе се пропуска
  const slozhi = (id: string, kandidati: (k: number) => Nadpis[]) => {
    for (const k of [1, 0.85, 0.72]) {
      const n = kandidati(k).find(svobodno);
      if (n) {
        postaveni.push(n);
        return n;
      }
    }
    skriti.push(id);
    return null;
  };

  // 1. имената на помещенията, площта под тях
  const plosht: { id: string; n: Nadpis; tekst: string }[] = [];
  if (o.nadpisi) {
    for (const s of p.stai) {
      const sh = (s.r.x1 - s.r.x0) * M;
      const vis = (s.r.y1 - s.r.y0) * M;
      const cx = ((s.r.x0 + s.r.x1) / 2) * M;
      const cy = ((s.r.y0 + s.r.y1) / 2) * M;
      const f0 = Math.min(o.razmeri ? fs * 0.8 : fs, (sh * 0.86) / Math.max(4, s.ime.length * ZNAK));
      const n = slozhi(`n-${s.id}`, (k) =>
        [0, -0.12, 0.12, -0.22, 0.22, -0.32, 0.32].map((d) => ({ id: `n-${s.id}`, tekst: s.ime, vid: "staia" as const, x: cx, y: cy + d * vis - f0 * k * 0.5, fs: f0 * k, vertikalen: false })),
      );
      if (n && !(o.razmeri && MALKI.has(s.id))) plosht.push({ id: `p-${s.id}`, n, tekst: kvm(s.plosht) });
    }
    if (!o.izrez) {
      const v = VERANDA.r;
      const vx = ((v.x0 + v.x1) / 2) * M;
      const vy = ((v.y0 + v.y1) / 2) * M;
      const n = slozhi("n-veranda", (k) => [{ id: "n-veranda", tekst: VERANDA.ime, vid: "staia", x: vx, y: vy - fs * k * 0.5, fs: fs * k, vertikalen: false }]);
      if (n) plosht.push({ id: "p-veranda", n, tekst: kvm(VERANDA.plosht) });
      const nv = NAVES.r;
      slozhi("n-naves", (k) => [{ id: "n-naves", tekst: NAVES.ime, vid: "dvor", x: ((nv.x0 + nv.x1) / 2) * M, y: ((nv.y0 + nv.y1) / 2) * M, fs: fs * 0.7 * k, vertikalen: false }]);
    }
  }

  // 2. котите: първо на къщата (отвън), после на помещенията (отвътре)
  if (o.razmeri) {
    const koti = p.koti.filter((k) => (o.grupaKoti === "vsichki" ? o.izrez || k.id !== "mivka-krilo" : k.grupa === "banya"));
    koti.sort((a, b) => Number(b.grupa === "kashta") - Number(a.grupa === "kashta"));
    for (const k of koti) kota(k);
  }

  function kota(k: Kota) {
    const kashta = k.grupa === "kashta";
    const hor = Math.abs(k.a[1] - k.b[1]) < 1e-6;
    const [a0, a1] = hor ? [Math.min(k.a[0], k.b[0]), Math.max(k.a[0], k.b[0])] : [Math.min(k.a[1], k.b[1]), Math.max(k.a[1], k.b[1])];
    const fiks = hor ? k.a[1] : k.a[0];
    // навътре е страната, в която е помещението; за къщата е обратното
    const vStaia = (x: number, y: number) => p.stai.some((s) => s.chasti.some((c) => x > c.x0 && x < c.x1 && y > c.y0 && y < c.y1));
    const sred = (a0 + a1) / 2;
    const proba = (z: number) => (hor ? [sred, fiks + z * 0.2] : [fiks + z * 0.2, sred]) as [number, number];
    const kc = hor ? (KASHTA.y0 + KASHTA.y1) / 2 : (KASHTA.x0 + KASHTA.x1) / 2;
    const znak = kashta ? (fiks < kc ? -1 : 1) : vStaia(...proba(1)) ? 1 : -1;
    const otmestvane = kashta ? 0 : 0.12; // линията малко навътре от стената
    const liniyaM = fiks + znak * otmestvane;
    const fk0 = kashta ? fs * 0.75 : o.izrez ? fs * 0.82 : fs * 0.62;
    const n = slozhi(k.id, (m) => {
      const fk = fk0 * m;
      const razst = (liniyaM * M + znak * fk * 0.75) / M; // центърът на текста до линията
      return [0.5, 0.35, 0.65, 0.22, 0.78].map((t) => {
        const po = (a0 + t * (a1 - a0)) * M;
        return {
          id: k.id,
          tekst: k.tekst,
          vid: kashta ? ("kotaKashta" as const) : ("kota" as const),
          x: hor ? po : razst * M,
          y: hor ? razst * M : po,
          fs: fk,
          vertikalen: !hor,
        };
      });
    });
    if (n) {
      const a: [number, number] = hor ? [a0, liniyaM] : [liniyaM, a0];
      const b: [number, number] = hor ? [a1, liniyaM] : [liniyaM, a1];
      linii.push({ id: k.id, a: [a[0] * M, a[1] * M], b: [b[0] * M, b[1] * M], banya: k.grupa === "banya", t: n.fs * 0.32 });
    }
  }

  // 3. площите, ако има място под името
  for (const pl of plosht) {
    const f = pl.n.fs * 0.82;
    slozhi(pl.id, (k) => [
      { id: pl.id, tekst: pl.tekst, vid: "plosht", x: pl.n.x, y: pl.n.y + pl.n.fs * 0.55 + f * k * 0.65, fs: f * k, vertikalen: false },
      { id: pl.id, tekst: pl.tekst, vid: "plosht", x: pl.n.x, y: pl.n.y - pl.n.fs * 0.55 - f * k * 0.65, fs: f * k, vertikalen: false },
    ]);
  }

  // 4. етикетите в банята
  if (o.etiketi) {
    for (const e of p.etiketi.filter((x) => x.grupa === "banya")) {
      const x = e.poz[0] * M;
      const y = e.poz[1] * M;
      const f = fs * 0.62;
      slozhi(e.id, (k) => [0, -1.2, 1.2, -2.4, 2.4].map((d) => ({ id: e.id, tekst: e.tekst, vid: "etiket" as const, x, y: y + d * f * k, fs: f * k, vertikalen: false })));
    }
  }

  // рамката на целия план обхваща и котите отвън
  if (!o.izrez) {
    for (const n of postaveni) {
      const b = ramka(n);
      vb.x0 = Math.min(vb.x0, b.x0 - 6);
      vb.y0 = Math.min(vb.y0, b.y0 - 6);
      vb.x1 = Math.max(vb.x1, b.x1 + 6);
      vb.y1 = Math.max(vb.y1, b.y1 + 6);
    }
  }
  return { vb, fs, nadpisi: postaveni, linii, skriti };
}

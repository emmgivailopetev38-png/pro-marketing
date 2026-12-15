// Общите чисти функции на агента: правоъгълници, стаите, стените, вратите.
// Всичко е в метри, x надясно, y надолу (виж danni.ts).

import { OTVORI, STAI, STENI, type Otvor, type Pravoagalnik, type StaiaId } from "./danni";
import type { MatKlyuch, Mebel, MebelVid, Posoka, ProektStaia, Stena, StenaOtvor } from "./tipove";

export type R = Pravoagalnik;
const E = 1e-6;

export const r3 = (n: number) => Math.round(n * 1000) / 1000;
export const r2 = (n: number) => Math.round(n * 100) / 100;

export function pr(x0: number, y0: number, x1: number, y1: number): R {
  return { x0: r3(Math.min(x0, x1)), y0: r3(Math.min(y0, y1)), x1: r3(Math.max(x0, x1)), y1: r3(Math.max(y0, y1)) };
}

export const ploshtR = (r: R) => (r.x1 - r.x0) * (r.y1 - r.y0);

// Застъпват ли се (допирът не е застъпване).
export function presichat(a: R, b: R): boolean {
  return a.x0 < b.x1 - E && b.x0 < a.x1 - E && a.y0 < b.y1 - E && b.y0 < a.y1 - E;
}

export function vatre(a: R, b: R): boolean {
  return a.x0 >= b.x0 - E && a.x1 <= b.x1 + E && a.y0 >= b.y0 - E && a.y1 <= b.y1 + E;
}

export function staiaR(id: StaiaId): R {
  const s = STAI.find((x) => x.id === id);
  if (!s) throw new Error(`Няма стая ${id}`);
  return s.chasti[0];
}

// ───────── мебел от правоъгълник ─────────

export function mb(
  id: string,
  vid: MebelVid,
  staia: StaiaId,
  r: R,
  lice: Posoka,
  v: number,
  mat: MatKlyuch,
  o: { z?: number; podvid?: string; mat2?: MatKlyuch } = {},
): Mebel {
  const ns = lice === "N" || lice === "S";
  const m: Mebel = {
    id,
    vid,
    staia,
    x: r3((r.x0 + r.x1) / 2),
    y: r3((r.y0 + r.y1) / 2),
    sh: r3(ns ? r.x1 - r.x0 : r.y1 - r.y0),
    d: r3(ns ? r.y1 - r.y0 : r.x1 - r.x0),
    v: r3(v),
    z: r3(o.z ?? 0),
    lice,
    mat,
  };
  if (o.podvid) m.podvid = o.podvid;
  if (o.mat2) m.mat2 = o.mat2;
  return m;
}

export function mebelR(m: Mebel): R {
  const ns = m.lice === "N" || m.lice === "S";
  const w = ns ? m.sh : m.d;
  const h = ns ? m.d : m.sh;
  return pr(m.x - w / 2, m.y - h / 2, m.x + w / 2, m.y + h / 2);
}

// Зоната пред лицето на правоъгълник, дълбока t.
export function zonaPred(r: R, lice: Posoka, t: number): R {
  if (lice === "N") return pr(r.x0, r.y0 - t, r.x1, r.y0);
  if (lice === "S") return pr(r.x0, r.y1, r.x1, r.y1 + t);
  if (lice === "W") return pr(r.x0 - t, r.y0, r.x0, r.y1);
  return pr(r.x1, r.y0, r.x1 + t, r.y1);
}

// ───────── стаите и стените (по чертежа) ─────────

export function sglobiStai(): ProektStaia[] {
  return STAI.map((s) => ({ id: s.id, ime: s.ime, pod: s.pod, r: s.chasti[0], chasti: s.chasti, plosht: s.plosht }));
}

type StenaBez = Omit<Stena, "otvori">;

export function sglobiSteni(): Stena[] {
  return STENI.map((s) => {
    const b: StenaBez = { id: s.id, os: s.os, r: s.r, vid: s.vid, lice: { minus: s.minus, plus: s.plus } };
    return { ...b, otvori: otvoriNa(b) };
  });
}

// Отворът е в стената, ако свързва същите две стаи и се побира по дължината ѝ.
export function stenaNaOtvor(o: Otvor, s: StenaBez): boolean {
  const staiS = [s.lice.minus, s.lice.plus];
  if (s.os !== o.stena) return false;
  if (!staiS.includes(o.mezhdu[0]) || !staiS.includes(o.mezhdu[1])) return false;
  // оста на отвора минава през дебелината на стената
  const [c0, c1] = s.os === "h" ? [s.r.y0, s.r.y1] : [s.r.x0, s.r.x1];
  if (o.liniya < c0 - E || o.liniya > c1 + E) return false;
  const ot = o.c - o.sh / 2;
  const do_ = o.c + o.sh / 2;
  return s.os === "h" ? ot >= s.r.x0 - E && do_ <= s.r.x1 + E : ot >= s.r.y0 - E && do_ <= s.r.y1 + E;
}

function otvoriNa(s: StenaBez): StenaOtvor[] {
  return OTVORI.filter((o) => stenaNaOtvor(o, s)).map((o) => ({
    id: o.id,
    vid: o.vid,
    ot: r3(o.c - o.sh / 2),
    do: r3(o.c + o.sh / 2),
    sil: o.sil,
    v: o.v,
  }));
}

// Свободният под на стая (или на част от нея) до лицата на стените.
export function lica(r: R, steni: Stena[]): R {
  let { x0, y0, x1, y1 } = r;
  for (const s of steni) {
    const w = s.r;
    if (!presichat(w, r)) continue;
    if (s.os === "v") {
      if (w.x0 <= r.x0 + E) x0 = Math.max(x0, w.x1);
      if (w.x1 >= r.x1 - E) x1 = Math.min(x1, w.x0);
    } else {
      if (w.y0 <= r.y0 + E) y0 = Math.max(y0, w.y1);
      if (w.y1 >= r.y1 - E) y1 = Math.min(y1, w.y0);
    }
  }
  return pr(x0, y0, x1, y1);
}

// Общите чисти функции на агента: правоъгълници, стаите, стените, вратите.
// Всичко е в метри, x надясно, y надолу (виж danni.ts).

import {
  APARTAMENT,
  BANI,
  OTVORI,
  STAI,
  STENA_BANYA,
  STENA_VANSHNA,
  STENA_VATRESHNA,
  type Banya,
  type BanyaId,
  type Otvor,
  type Pravoagalnik,
  type StaiaId,
} from "./danni";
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

export function banyaPo(id: BanyaId): Banya {
  const b = BANI.find((x) => x.id === id);
  if (!b) throw new Error(`Няма баня ${id}`);
  return b;
}

export function staiaR(id: StaiaId): R {
  const s = STAI.find((x) => x.id === id);
  if (!s) throw new Error(`Няма стая ${id}`);
  return s.r;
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

// ───────── стаите ─────────

// Банята остава в ъгъла си и се смалява; мокрото помещение поема останалото.
export function sglobiStai(b: Banya): ProektStaia[] {
  const banyaR = staiaR("banya");
  const kilerR = staiaR("kiler");
  const zona = pr(banyaR.x0, banyaR.y0, Math.max(banyaR.x1, kilerR.x1), Math.max(banyaR.y1, kilerR.y1));
  const bR = pr(zona.x0, zona.y0, zona.x0 + b.sh, zona.y0 + b.d);
  const kilerChasti: R[] = [pr(zona.x0, bR.y1, zona.x1, zona.y1)];
  if (bR.x1 < zona.x1 - E) kilerChasti.push(pr(bR.x1, zona.y0, zona.x1, bR.y1));
  return STAI.map((s) => {
    const chasti = s.id === "banya" ? [bR] : s.id === "kiler" ? kilerChasti : [s.r];
    const plosht = r3(chasti.reduce((a, c) => a + ploshtR(c), 0));
    return { id: s.id, ime: s.ime, pod: s.pod, r: chasti[0], chasti, plosht };
  });
}

// ───────── стените ─────────

type StenaBez = Omit<Stena, "otvori">;

export function sglobiSteni(stai: ProektStaia[]): Stena[] {
  const A = APARTAMENT;
  const TO = STENA_VANSHNA;
  const t = STENA_VATRESHNA / 2;
  const TB = STENA_BANYA;
  const dn = staiaR("dnevna");
  const de = staiaR("detska");
  const ko = staiaR("koridor");
  const yM = dn.y1;
  const xD = dn.x1;
  const xL = de.x1;
  const bR = (stai.find((s) => s.id === "banya") as ProektStaia).r;
  const bx0 = ko.x1;
  const bx1 = bR.x1;
  const by1 = bR.y1;
  const palna = bx1 >= A.x1 - E;
  const S = (id: string, os: "h" | "v", r: R, vid: Stena["vid"], minus: StaiaId | null, plus: StaiaId | null): StenaBez => ({
    id,
    os,
    r,
    vid,
    lice: { minus, plus },
  });
  const l: StenaBez[] = [
    // външните: изцяло извън контура, ъглите са на хоризонталните
    S("vn-dnevna-g", "h", pr(A.x0 - TO, A.y0 - TO, xD, A.y0), "vanshna", null, "dnevna"),
    S("vn-spalnya-g", "h", pr(xD, A.y0 - TO, A.x1 + TO, A.y0), "vanshna", null, "spalnya"),
    S("vn-dnevna-l", "v", pr(A.x0 - TO, A.y0, A.x0, yM), "vanshna", null, "dnevna"),
    S("vn-detska-l", "v", pr(A.x0 - TO, yM, A.x0, A.y1), "vanshna", null, "detska"),
    S("vn-detska-d", "h", pr(A.x0 - TO, A.y1, xL, A.y1 + TO), "vanshna", "detska", null),
    S("vn-koridor-d", "h", pr(xL, A.y1, bx0, A.y1 + TO), "vanshna", "koridor", null),
    S("vn-kiler-d", "h", pr(bx0, A.y1, A.x1 + TO, A.y1 + TO), "vanshna", "kiler", null),
    S("vn-spalnya-d", "v", pr(A.x1, A.y0, A.x1 + TO, yM), "vanshna", "spalnya", null),
    // вътрешните: центрирани по линията
    S("s-dnevna-detska", "h", pr(A.x0, yM - t, xL, yM + t), "vatreshna", "dnevna", "detska"),
    S("s-dnevna-koridor", "h", pr(xL, yM - t, xD, yM + t), "vatreshna", "dnevna", "koridor"),
    S("s-spalnya-koridor", "h", pr(xD, yM - t, bx0, yM + t), "vatreshna", "spalnya", "koridor"),
    S("s-detska-koridor", "v", pr(xL - t, yM + t, xL + t, A.y1), "vatreshna", "detska", "koridor"),
    S("s-dnevna-spalnya", "v", pr(xD - t, A.y0, xD + t, yM - t), "vatreshna", "dnevna", "spalnya"),
    // около банята: от страната далеч от банята
    S("s-spalnya-banya", "h", pr(bx0, yM - TB, bx1, yM), "banya", "spalnya", "banya"),
    S("s-koridor-banya", "v", pr(bx0 - TB, yM + t, bx0, by1 + TB), "banya", "koridor", "banya"),
    S("s-banya-kiler", "h", pr(bx0, by1, palna ? A.x1 : bx1 + TB, by1 + TB), "banya", "banya", "kiler"),
    S("s-koridor-kiler", "v", pr(bx0 - t, by1 + TB, bx0 + t, A.y1), "vatreshna", "koridor", "kiler"),
  ];
  if (palna) {
    l.push(S("vn-banya-d", "v", pr(A.x1, yM, A.x1 + TO, by1), "vanshna", "banya", null));
    l.push(S("vn-kiler-dd", "v", pr(A.x1, by1, A.x1 + TO, A.y1), "vanshna", "kiler", null));
  } else {
    l.push(S("vn-kiler-dd", "v", pr(A.x1, yM, A.x1 + TO, A.y1), "vanshna", "kiler", null));
    l.push(S("s-spalnya-kiler", "h", pr(bx1, yM - t, A.x1, yM + t), "vatreshna", "spalnya", "kiler"));
    l.push(S("s-banya-kiler-v", "v", pr(bx1, yM + t, bx1 + TB, by1), "banya", "banya", "kiler"));
  }
  return l.map((s) => ({ ...s, otvori: otvoriNa(s) }));
}

// Отворът е в стената, ако свързва същите две стаи и се побира по дължината ѝ.
export function stenaNaOtvor(o: Otvor, s: StenaBez): boolean {
  const staiS = [s.lice.minus, s.lice.plus];
  if (s.os !== o.stena) return false;
  if (!staiS.includes(o.mezhdu[0]) || !staiS.includes(o.mezhdu[1])) return false;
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

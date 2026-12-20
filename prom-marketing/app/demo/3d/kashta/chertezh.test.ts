// Демото е по чертежа на примерната къща: площите от геометрията съвпадат с чертежа,
// помещенията не се застъпват, всяка врата и прозорец лежи на стена.

import { describe, expect, it } from "vitest";
import { KONTUR, OTVORI, STAI, STENI, VERANDA, ZP_CHERTEZH, type Pravoagalnik } from "./danni";
import { mebelR } from "./proekt-osnova";
import { sglobiProekt } from "./proekt";
import { NACHALEN_VHOD } from "./tipove";

const plosht = (r: Pravoagalnik) => (r.x1 - r.x0) * (r.y1 - r.y0);
const presichat = (a: Pravoagalnik, b: Pravoagalnik) =>
  Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > 1e-6 && Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) > 1e-6;

// Площите, написани на чертежа (кв. м).
const CHERTEZH: Record<string, number> = {
  dnevna: 29.9,
  koridor: 6.02,
  spalnya1: 10.18,
  spalnya2: 11.76,
  banya: 4.1,
  ppom: 1.58,
  wc: 1.38,
};

function konturPlosht(t: [number, number][]) {
  let a = 0;
  for (let i = 0; i < t.length; i++) {
    const [x0, y0] = t[i];
    const [x1, y1] = t[(i + 1) % t.length];
    a += x0 * y1 - x1 * y0;
  }
  return Math.abs(a) / 2;
}

describe("демо къща: по чертежа", () => {
  it("площта на всяко помещение от геометрията е ±3 % от чертежа", () => {
    expect(STAI.map((s) => s.id).sort()).toEqual(Object.keys(CHERTEZH).sort());
    for (const s of STAI) {
      const g = s.chasti.reduce((a, c) => a + plosht(c), 0);
      expect(Math.abs(g / CHERTEZH[s.id] - 1), `${s.ime}: ${g.toFixed(2)} срещу ${CHERTEZH[s.id]}`).toBeLessThanOrEqual(0.03);
      expect(s.plosht).toBe(CHERTEZH[s.id]);
    }
  });

  it("верандата 24,79 и застроената площ 75,39 са ±3 %", () => {
    expect(Math.abs(plosht(VERANDA.r) / 24.79 - 1)).toBeLessThanOrEqual(0.03);
    expect(VERANDA.plosht).toBe(24.79);
    expect(Math.abs(konturPlosht(KONTUR) / ZP_CHERTEZH - 1)).toBeLessThanOrEqual(0.03);
    expect(ZP_CHERTEZH).toBe(75.39);
  });

  it("помещенията не се застъпват помежду си, със стените и с верандата", () => {
    const chasti = STAI.flatMap((s) => s.chasti.map((c) => ({ id: s.id, c })));
    for (let i = 0; i < chasti.length; i++) {
      for (let j = i + 1; j < chasti.length; j++) expect(presichat(chasti[i].c, chasti[j].c), `${chasti[i].id} / ${chasti[j].id}`).toBe(false);
      for (const st of STENI) expect(presichat(chasti[i].c, st.r), `${chasti[i].id} / ${st.id}`).toBe(false);
      expect(presichat(chasti[i].c, VERANDA.r)).toBe(false);
    }
  });

  it("всяка врата и всеки прозорец лежи на стена от чертежа", () => {
    const p = sglobiProekt(NACHALEN_VHOD);
    const naStena = new Set(p.steni.flatMap((s) => s.otvori.map((o) => o.id)));
    for (const o of OTVORI) {
      expect(naStena.has(o.id), `${o.id} не е на стена`).toBe(true);
      const st = p.steni.find((s) => s.otvori.some((x) => x.id === o.id));
      if (!st) continue;
      const [a, b] = st.os === "h" ? [st.r.x0, st.r.x1] : [st.r.y0, st.r.y1];
      expect(o.c - o.sh / 2, o.id).toBeGreaterThanOrEqual(a - 1e-6);
      expect(o.c + o.sh / 2, o.id).toBeLessThanOrEqual(b + 1e-6);
    }
  });

  it("мебелите са вътре в помещението си и не стъпват в стена", () => {
    const p = sglobiProekt(NACHALEN_VHOD);
    for (const m of p.mebeli) {
      const s = p.stai.find((x) => x.id === m.staia);
      expect(s, m.id).toBeTruthy();
      if (!s) continue;
      const r = mebelR(m);
      const vatre = s.chasti.some((c) => presichat(c, r));
      expect(vatre, m.id).toBe(true);
      if (m.z < 1.2) for (const st of STENI) expect(presichat(st.r, { x0: r.x0 + 0.01, y0: r.y0 + 0.01, x1: r.x1 - 0.01, y1: r.y1 - 0.01 }), `${m.id} в ${st.id}`).toBe(false);
    }
  });
});

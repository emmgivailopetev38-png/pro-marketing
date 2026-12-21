// Надписите на плана: никои два текста не се застъпват и никой не излиза от рамката.
// Рамката на текста е приблизителна: брой знаци × ширина на знак × размер на шрифта.

import { describe, expect, it } from "vitest";
import { MIVKI } from "./danni";
import { ramka, razpolozhi, type Nastroiki } from "./plan-nadpisi";
import { sglobiProekt } from "./proekt";
import { NACHALEN_VHOD } from "./tipove";

const IZGLEDI: [string, Nastroiki][] = [
  ["Начало", { razmeri: false, grupaKoti: "vsichki", etiketi: false, nadpisi: true }],
  ["Мащаб, с размерите", { razmeri: true, grupaKoti: "vsichki", etiketi: false, nadpisi: true }],
  ["Резервният план", { razmeri: true, grupaKoti: "banya", etiketi: false, nadpisi: true }],
  ["Банята отблизо", { izrez: { x0: 5.55, y0: 3.28, x1: 8.93, y1: 6.95 }, razmeri: true, grupaKoti: "banya", etiketi: true, nadpisi: false }],
];

describe("демо Илиян: надписите на плана", () => {
  for (const mivka of MIVKI.map((m) => m.id)) {
    const p = sglobiProekt({ ...NACHALEN_VHOD, mivka });
    for (const [ime, o] of IZGLEDI) {
      it(`${ime} · мивка ${mivka}: без застъпване, всичко в рамката`, () => {
        const r = razpolozhi(p, o);
        const b = r.nadpisi.map((n) => ({ id: n.id, r: ramka(n) }));
        for (const x of b) {
          expect(x.r.x0 >= r.vb.x0 && x.r.y0 >= r.vb.y0 && x.r.x1 <= r.vb.x1 && x.r.y1 <= r.vb.y1, `${x.id} излиза от рамката`).toBe(true);
        }
        for (let i = 0; i < b.length; i++)
          for (let j = i + 1; j < b.length; j++) {
            const a = b[i].r;
            const c = b[j].r;
            const zast = Math.min(a.x1, c.x1) - Math.max(a.x0, c.x0) > 0.5 && Math.min(a.y1, c.y1) - Math.max(a.y0, c.y0) > 0.5;
            expect(zast, `${b[i].id} върху ${b[j].id}`).toBe(false);
          }
        if (o.nadpisi) for (const s of p.stai) expect(r.nadpisi.some((n) => n.id === `n-${s.id}`), `липсва името на ${s.ime}`).toBe(true);
        if (o.razmeri && o.grupaKoti === "vsichki") {
          for (const id of ["k-gore", "k-dyasno", "k-dolu"]) expect(r.nadpisi.some((n) => n.id === id), `липсва ${id}`).toBe(true);
          for (const id of ["p-wc", "p-ppom", "p-banya", "p-koridor"]) expect(r.nadpisi.some((n) => n.id === id)).toBe(false);
        }
      });
    }
  }
});

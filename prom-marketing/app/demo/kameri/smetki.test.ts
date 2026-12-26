import { describe, expect, it } from "vitest";
import { OBEKTI, PRAG_NACHALO, SABITIA, ZAPISI } from "./danni";
import { itog, itogVsichki, opashki, doMomenta, zaProverka } from "./smetki";

describe("демо камери: сметките", () => {
  it("всеки обект има 10 часа и логичен ред минали ≥ спрели ≥ бележки", () => {
    for (const o of OBEKTI) {
      expect(o.chasove).toHaveLength(10);
      for (const c of o.chasove) {
        expect(c.minali).toBeGreaterThanOrEqual(c.spreli);
        expect(c.spreli).toBeGreaterThanOrEqual(c.belejki);
        expect(c.oborot).toBeGreaterThanOrEqual(c.vBroi);
      }
    }
  });
  it("разликата е −12,40 € само в магазина", () => {
    expect(OBEKTI.map((o) => itog(o).razlika)).toEqual([0, -1240, 0]);
    expect(itogVsichki().razlika).toBe(-1240);
  });
  it("сборът към 20:00 е дневният итог", () => {
    for (const o of OBEKTI) expect(doMomenta(o, 20, "minali")).toBe(itog(o).minali);
  });
  it("при начален праг има точно 1 опашка и по-нисък праг дава повече", () => {
    expect(opashki(PRAG_NACHALO)).toHaveLength(1);
    expect(opashki(4).length).toBeGreaterThan(opashki(5).length);
  });
  it("маркираните записи са точно събитията за проверка", () => {
    expect(ZAPISI.filter(zaProverka).map((z) => z.sabitie).sort()).toEqual(SABITIA.filter((s) => s.vid === "proveri").map((s) => s.id).sort());
  });
});

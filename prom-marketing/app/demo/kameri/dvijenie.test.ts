import { describe, expect, it } from "vitest";
import { LINIA_MAX, LINIA_MIN, naOpashka, nepodvizhen, novStan, presicha, smeniLinia, stapka, uskorenie } from "./dvijenie";

const P = { tragvat: 243, spirat: 71, maxOpashka: 5 };

describe("демо камери: броенето", () => {
  it("всеки, който е минал през кадъра, е броен точно веднъж, където и да е линията", () => {
    for (const x of [LINIA_MIN, 96, LINIA_MAX]) {
      const s = novStan("prohod", "prohod", x);
      const vlezli = new Set<number>();
      const broeni = new Set<number>();
      let sbor = 0;
      for (let i = 0; i < 20 * 300; i++) {
        sbor += stapka(s, P, 0.05);
        for (const f of s.figuri) {
          vlezli.add(f.id);
          if (f.broen) broeni.add(f.id);
        }
      }
      const vKadara = s.figuri.filter((f) => !f.broen).length;
      expect(s.presichania).toBe(sbor);
      expect(sbor).toBe(broeni.size);
      expect(sbor).toBe(vlezli.size - vKadara);
    }
  });
  it("един час на екрана дава хората от масива (без тези, които още вървят)", () => {
    const s = novStan("prohod");
    const sekundi = 3600 / uskorenie("prohod", P);
    for (let t = 0; t < sekundi - 1e-6; t += 0.05) stapka(s, P, 0.05);
    expect(Math.abs(s.sledvasht - P.tragvat)).toBeLessThanOrEqual(1);
    expect(s.presichania + s.figuri.filter((f) => !f.broen).length).toBe(s.sledvasht);
  });
  it("опашката не минава максимума за часа, но го стига", () => {
    const s = novStan("prohod");
    let max = 0;
    for (let i = 0; i < 20 * 240; i++) {
      stapka(s, P, 0.05);
      max = Math.max(max, naOpashka(s).length);
    }
    expect(max).toBe(P.maxOpashka);
  });
  it("линията пред щанда брои само тези, които спират", () => {
    const s = novStan("prohod", "shtand");
    for (let i = 0; i < 20 * 300; i++) stapka(s, P, 0.05);
    expect(s.presichania).toBeGreaterThan(40);
    expect(s.presichania).toBeLessThan(P.spirat);
  });
  it("местенето на линията само по себе си не брои никого", () => {
    const s = novStan("prohod");
    for (let i = 0; i < 300; i++) stapka(s, P, 0.05);
    const predi = s.presichania;
    smeniLinia(s, "prohod", LINIA_MAX);
    smeniLinia(s, "prohod", 40);
    expect(s.presichania).toBe(predi);
  });
  it("касата: бележка има само след клиент в зоната", () => {
    const s = novStan("kasa");
    for (let i = 0; i < 20 * 120; i++) {
      const ima = s.figuri.some((f) => f.s === "obsluzhva");
      const predi = s.belejki;
      stapka(s, { tragvat: 39, spirat: 39, maxOpashka: 5 }, 0.05);
      if (s.belejki > predi) expect(ima).toBe(true);
    }
    expect(s.belejki).toBeGreaterThan(15);
  });
  it("кадърът към събитие има точно толкова души на опашка", () => {
    expect(naOpashka(nepodvizhen("prohod", 7, 1))).toHaveLength(7);
    expect(presicha({ px: 90, x: 100, py: 170, y: 170 }, { x1: 96, y1: 160, x2: 96, y2: 218 })).toBe(true);
  });
});

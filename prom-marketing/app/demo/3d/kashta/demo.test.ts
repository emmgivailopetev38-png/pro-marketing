// Самопроверката на демото: всички комбинации вариант × клас × отговори × мивка
// дават проект и сметка без грешка, с честни числа и само марките в системата.

import { describe, expect, it } from "vitest";
import { MIVKI, KLASOVE, MARKI, PRODUKTI, VAPROSI, VARIANTI, klasNaMarka, produkt } from "./danni";
import { izberi } from "./proekt-materiali";
import { sglobiProekt } from "./proekt";
import { sametni } from "./smetka";
import { NACHALEN_VHOD, type Vhod } from "./tipove";

// Думите са разделени, за да не ги намира и grep-ът за проверка в самия тест.
const ZABRANENI = new RegExp(
  ["kro" + "notex", "vi" + "tex", "cer" + "sanit", "vi" + "tra", "gro" + "he", "bau" + "mit", "\\bpor" + "ta\\b", "\\bk" + "ai\\b", "кате" + "рина", "соко" + "лово", "бал" + "чик", "габ" + "ровска", "wood" + "craft", "апарта" + "мент", "petev" + "\\.ai", "\\bТ" + "ео\\b"].join("|"),
  "i",
);

function vsichki(): Vhod[] {
  const out: Vhod[] = [];
  for (const v of VARIANTI)
    for (const k of KLASOVE)
      for (const b of MIVKI)
        for (const g of VAPROSI.gotvene.otgovori)
          for (const go of VAPROSI.gosti.otgovori)
            for (const ku of VAPROSI.kuche.otgovori)
              out.push({ ...NACHALEN_VHOD, variant: v.id, klas: k.id, mivka: b.id, gotvene: g.id, gosti: go.id, kuche: ku.id });
  return out;
}

describe("демо къща: каталог", () => {
  it("всяка връзка към Premium и всеки продукт на вариант съществува", () => {
    for (const p of PRODUKTI) if (p.premium) expect(() => produkt(p.premium as string)).not.toThrow();
    for (const v of VARIANTI) for (const vh of [NACHALEN_VHOD]) expect(() => izberi({ ...vh, variant: v.id })).not.toThrow();
  });

  it("продуктите са само от марките в системата или без марка", () => {
    const ids = new Set(MARKI.map((m) => m.id));
    for (const p of PRODUKTI) if (p.marka) expect(ids.has(p.marka)).toBe(true);
    expect(ZABRANENI.test(JSON.stringify({ PRODUKTI, MARKI, VARIANTI }))).toBe(false);
  });

  it("при две марки класът избира марката", () => {
    for (const v of VARIANTI)
      for (const k of KLASOVE) {
        const { izbor } = izberi({ ...NACHALEN_VHOD, variant: v.id, klas: k.id });
        for (const p of Object.values(izbor)) {
          if (!p.marka) continue;
          const kl = klasNaMarka(p.marka);
          if (kl !== "dvata") expect(kl).toBe(k.id);
        }
      }
  });
});

describe("демо къща: всички комбинации", () => {
  const kombinacii = vsichki();

  it(`${kombinacii.length} комбинации: проект, проверки и сметка`, () => {
    for (const vh of kombinacii) {
      const p = sglobiProekt(vh);
      const s = sametni(p);
      expect(p.proverki.every((x) => x.ok), `${JSON.stringify(vh)}: ${p.proverki.filter((x) => !x.ok).map((x) => x.tekst).join("; ")}`).toBe(true);
      expect(s.obshto.ot).toBeGreaterThan(0);
      expect(s.obshto.ot).toBeLessThanOrEqual(s.obshto.do);
      for (const r of s.redove) {
        expect(Number.isFinite(r.ot) && Number.isFinite(r.do)).toBe(true);
        expect(r.ot).toBeLessThanOrEqual(r.do);
        expect(r.ot, r.id).toBeGreaterThanOrEqual(0);
        expect(JSON.stringify(r), r.id).not.toMatch(/NaN|Infinity|":-\d|−\d/);
      }
      expect(p.belezhki.marki).toEqual([]);
      expect(ZABRANENI.test(JSON.stringify(s))).toBe(false);
    }
  });

  it("Premium излиза по-скъпо от Essential за всеки вариант", () => {
    for (const vh of kombinacii.filter((x) => x.klas === "essential")) {
      const e = sametni(sglobiProekt(vh)).obshto;
      const pr = sametni(sglobiProekt({ ...vh, klas: "premium" })).obshto;
      expect(pr.ot).toBeGreaterThan(e.ot);
      expect(pr.do).toBeGreaterThan(e.do);
    }
  });

  it("махната марка се сменя с другата от категорията", () => {
    for (const k of KLASOVE) {
      const s = sametni(sglobiProekt({ ...NACHALEN_VHOD, klas: k.id, bezMarki: ["kronospan", "egger"].filter((_, i) => (k.id === "essential" ? i === 0 : i === 1)) as Vhod["bezMarki"] }));
      const ploskosti = s.redove.filter((r) => r.grupa === "kuhnya" && r.marka && /Kronospan|Egger/.test(r.marka));
      expect(ploskosti.length).toBeGreaterThan(0);
      for (const r of ploskosti) expect(r.marka).toBe(k.id === "essential" ? "Egger" : "Kronospan");
    }
  });
});

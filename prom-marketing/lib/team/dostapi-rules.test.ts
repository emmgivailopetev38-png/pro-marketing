import { describe, expect, it } from "vitest";
import { proveriDostap, proveriDostapi } from "./dostapi-rules";

describe("кой какво вижда — разминаване между длъжност и профил", () => {
  it("Ридван на 10.12: маркетинг в „Консултант“ → не вижда „Маркетинг“ и проверката го хваща", () => {
    const r = proveriDostap({ full_name: "Ridvan Husevski", role: "manager", org: "konsultant", title: "Маркетинг · NR Scaled", permissions: {} });
    expect(r.vizhda).not.toContain("marketing");
    expect(r.preduprezhdenia.join(" ")).toMatch(/Маркетинг/);
    expect(r.preduprezhdenia.join(" ")).toMatch(/Консултант/);
  });

  it("Ридван от 11.12: в Sales екипа — вижда „Маркетинг“, офертите и проектите, без комисионните", () => {
    const r = proveriDostap({
      full_name: "Ridvan Husevski",
      role: "manager",
      org: "promarketing",
      title: "Маркетинг · NR Scaled",
      permissions: { modules: { oferti: true, proekti: true, komisioni: false } },
    });
    expect(r.vizhda).toEqual(expect.arrayContaining(["dashboard", "marketing", "liidove", "kalendar", "oferti", "proekti", "biznes"]));
    expect(r.vizhda).not.toContain("komisioni");
    expect(r.vizhda).not.toContain("zvanene");
    expect(r.preduprezhdenia).toEqual([]);
  });

  it("истинският консултант (Стефчо) не вдига тревога", () => {
    expect(proveriDostap({ full_name: "Стефчо", role: "manager", org: "konsultant", title: "Консултант", permissions: {} }).preduprezhdenia).toEqual([]);
  });

  it("клоузър с изключен календар се хваща", () => {
    const r = proveriDostap({ full_name: "Тео", role: "sales", org: "revstream", title: "Клоузър", permissions: { modules: { kalendar: false } } });
    expect(r.preduprezhdenia.join(" ")).toMatch(/kalendar/);
  });

  it("спрените не се проверяват", () => {
    expect(proveriDostapi([{ full_name: "Димитър", role: "setter", org: "promarketing", permissions: {}, active: false }])).toEqual([]);
  });
});

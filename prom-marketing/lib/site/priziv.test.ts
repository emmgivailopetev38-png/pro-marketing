import { describe, expect, it } from "vitest";
import { bookingAdres, branshOtZa, DEMO_BRANSHOVE, PRIZIV, PRIZIV_STAPKI } from "./priziv";

describe("призивът на сайта", () => {
  it("казва същото като видеата: консултация, демо, тестов период", () => {
    expect(PRIZIV.buton).toContain("безплатна консултация");
    expect(PRIZIV.obeshtanie).toContain("безплатно демо за фирмата ти");
    expect(PRIZIV.obeshtanie).toContain("тестов период");
    expect(PRIZIV_STAPKI.map((s) => s.kluch)).toEqual(["konsultacia", "demo", "test"]);
  });

  it("не обещава среща лично с Ивайло, гаранция, цена или брой дни", () => {
    const vsichko = [...Object.values(PRIZIV), ...PRIZIV_STAPKI.map((s) => s.ime)].join(" ");
    expect(vsichko).not.toMatch(/с Ивайло(?! Петев)/);
    expect(PRIZIV.koi).toContain("консултант от екипа на Ивайло Петев");
    expect(vsichko).not.toMatch(/гаранци|не плащаш|€|лв|\d+\s*(дни|ден|седмици)/i);
    expect(vsichko).not.toContain("—");
  });

  it("приема бранш само от затворения списък", () => {
    for (const k of Object.keys(DEMO_BRANSHOVE)) expect(branshOtZa(k)).toBe(k);
    expect(branshOtZa("нещо друго")).toBeNull();
    expect(branshOtZa("<script>")).toBeNull();
    expect(branshOtZa("toString")).toBeNull();
    expect(branshOtZa(null)).toBeNull();
    expect(bookingAdres("salon")).toBe("/booking?za=salon");
    expect(bookingAdres()).toBe("/booking");
  });
});

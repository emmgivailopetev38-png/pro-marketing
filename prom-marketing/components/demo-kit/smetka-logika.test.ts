import { describe, expect, it } from "vitest";
import { nachalniStoinosti, smetniChasove, tekstChasove, vGranici } from "./smetka-logika";
import type { KalkulatorDanni } from "./tipove";

const poleta: KalkulatorDanni["poleta"] = [
  { id: "broi", ime: "Обаждания", stoinost: 14, min: 1, max: 200 },
  { id: "minuti", ime: "Минути", stoinost: 4, min: 1, max: 30 },
  { id: "dni", ime: "Дни", stoinost: 5, min: 1, max: 7 },
];

describe("сметката", () => {
  it("произведението в минути става часове", () => {
    expect(tekstChasove(smetniChasove({ poleta }, nachalniStoinosti(poleta)))).toBe("4 ч 40 мин");
  });
  it("своя формула", () => {
    expect(smetniChasove({ poleta, chasove: (v) => v.broi / 2 }, nachalniStoinosti(poleta))).toBe(7);
    expect(smetniChasove({ poleta, chasove: () => NaN }, {})).toBe(0);
  });
  it("празно или грешно поле връща началната стойност, извън границите се реже", () => {
    expect(vGranici(poleta[0], NaN)).toBe(14);
    expect(vGranici(poleta[0], 9999)).toBe(200);
    expect(vGranici(poleta[0], -3)).toBe(1);
  });
  it("закръгля надолу до 5 минути", () => {
    expect(tekstChasove(0.4)).toBe("20 мин");
    expect(tekstChasove(2)).toBe("2 ч");
    expect(tekstChasove(1.99)).toBe("1 ч 55 мин");
  });
});

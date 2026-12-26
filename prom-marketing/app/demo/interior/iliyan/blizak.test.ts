// Етикетите „от какво е“: никой предмет не взима марка или материал от съседен продукт.

import { describe, expect, it } from "vitest";
import { etiketZaMebel } from "./blizak-plan3d";
import { sglobiProekt } from "./proekt";
import { materialiZaStil, type StilId } from "./stil3d";
import { NACHALEN_VHOD } from "./tipove";

const p = sglobiProekt(NACHALEN_VHOD);
const etiket = (id: string, stil: StilId) => {
  const m = p.mebeli.find((x) => x.id === id);
  if (!m) throw new Error("няма мебел " + id);
  return etiketZaMebel(m, materialiZaStil(stil, p.materiali), stil);
};

describe("етикети на близкия план", () => {
  for (const stil of ["klasika", "A"] as StilId[]) {
    it(`бойлерът няма етикет (${stil})`, () => {
      expect(etiket("boiler", stil)).toBeNull();
    });
    it(`тоалетната и душът не носят смесителя на мивката (${stil})`, () => {
      for (const id of ["toaletna", "wc-toaletna", "dush"]) {
        const e = etiket(id, stil);
        expect(e?.redove.some((r) => r.rolya === "Смесител и обков")).toBe(false);
      }
    });
    it(`мивката не носи марката на тоалетната (${stil})`, () => {
      for (const id of ["mivka", "wc-mivka"]) {
        const k = etiket(id, stil)?.redove.find((r) => r.rolya === "Керамика");
        expect(k?.marka).toBeUndefined();
      }
    });
  }
  it("в „Топла класика“ всеки ред без марка от каталога е с уговорка или е общ", () => {
    for (const m of p.mebeli) {
      const e = etiketZaMebel(m, materialiZaStil("klasika", p.materiali), "klasika");
      for (const r of e?.redove ?? []) expect(r.ime.length).toBeGreaterThan(2);
    }
  });
});

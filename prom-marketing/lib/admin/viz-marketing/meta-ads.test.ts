import { describe, expect, it } from "vitest";

import { metaGrupi, type MetaRed } from "./meta-ads";

const red = (report_date: string, spend: number, leads: number, extra: Partial<MetaRed> = {}): MetaRed => ({
  report_date,
  spend,
  leads,
  currency: "EUR",
  raw: { account_owner: "own", account: "IVO 1AD" },
  ...extra,
});
const bezNBSP = (s: string) => s.replace(/\u00a0/g, " ");

describe("metaGrupi", () => {
  it("събира кампаниите по ден и смята цената от общите суми", () => {
    const { grupi } = metaGrupi([red("2026-12-23", 10, 2), red("2026-12-23", 5, 1), red("2026-12-21", 9, 0)], "2026-12-24");
    expect(grupi).toHaveLength(1);
    const g = grupi[0];
    expect(g.dni.map((d) => [d.den, d.razhod, d.liidove, d.cena, d.imaSpravka])).toEqual([
      ["2026-12-21", 9, 0, null, true],
      ["2026-12-22", 0, 0, null, false],
      ["2026-12-23", 15, 3, 5, true],
    ]);
    expect(bezNBSP(g.zaglavie)).toBe("3 лийда по 8,00 € за 3 дни");
    expect(g.pod).toContain("без справка");
    expect(g.nezavarshen).toBe(false);
  });

  it("не смесва акаунти и валути и пропуска MIXED", () => {
    const { grupi, smeseni } = metaGrupi(
      [
        red("2026-12-23", 10, 2),
        red("2026-12-23", 7, 1, { currency: "USD", raw: { account_owner: "client", account: "Primer" } }),
        red("2026-12-23", 99, 9, { currency: "MIXED" }),
        red("2026-12-23", 4, 1, { raw: null }),
      ],
      "2026-12-23",
    );
    expect(grupi.map((g) => [g.valuta, g.razhod])).toEqual([["EUR", 10], ["USD", 7], ["EUR", 4]]);
    expect(smeseni).toBe(1);
    expect(grupi[1].ime).toContain("Primer");
    expect(grupi[0].nezavarshen).toBe(true);
  });

  it("празно, един ред, скъп лийд, нула лийдове, нечислови стойности", () => {
    expect(metaGrupi([], "2026-12-24")).toEqual({ grupi: [], smeseni: 0 });
    expect(bezNBSP(metaGrupi([red("2026-12-24", 25, 1)], "2026-12-24").grupi[0].zaglavie)).toBe("Лийдът излиза 25,00 €, над прага от 10 €");
    expect(bezNBSP(metaGrupi([red("2026-12-24", 25, 0)], "2026-12-24").grupi[0].zaglavie)).toBe("25 € разход и нито един лийд за 1 ден");
    const g = metaGrupi([{ report_date: "2026-12-24", spend: null, leads: "x", currency: null, raw: null }], "2026-12-24").grupi[0];
    expect([g.razhod, g.liidove, g.cena, g.valuta]).toEqual([0, 0, null, "EUR"]);
  });

  it("реже до 30 дни и отбелязва закъсняла справка", () => {
    const redove = Array.from({ length: 45 }, (_, i) => red(new Date(Date.UTC(2026, 9, 1 + i)).toISOString().slice(0, 10), 1, 1));
    const g = metaGrupi(redove, "2026-12-24").grupi[0];
    expect(g.dni).toHaveLength(30);
    expect(g.razhod).toBe(30);
    expect(g.pod).toContain("последна справка преди");
  });

  it("за друга валута няма праг", () => {
    expect(metaGrupi([red("2026-12-24", 25, 1, { currency: "BGN" })], "2026-12-24").grupi[0].prag).toBeNull();
  });
});

import { describe, expect, it } from "vitest";

import { lentiPoValuti, periodNa, reklamenPotok, type Kampaniya } from "./ads";

const k = (p: Partial<Kampaniya>): Kampaniya => ({
  campaign_name: "А",
  effective_status: "ACTIVE",
  amount_spent_cents: 1000,
  impressions: 1000,
  clicks: 20,
  leads: 2,
  cpl_usd: 5,
  currency: null,
  date_range_start: "2026-12-01",
  date_range_end: "2026-12-20",
  synced_at: "2026-12-21T06:00:00Z",
  ...p,
});
const bezNBSP = (s: string) => s.replace(/\u00a0/g, " ");

describe("lentiPoValuti", () => {
  it("подрежда по разход, бележи скъпите и не показва кампании без нищо", () => {
    const [g] = lentiPoValuti([
      k({ campaign_name: "евтина" }),
      k({ campaign_name: "скъпа", amount_spent_cents: 3000, leads: 1, cpl_usd: 30, effective_status: "PAUSED" }),
      k({ campaign_name: "празна", amount_spent_cents: 0, leads: 0, cpl_usd: null }),
      k({ campaign_name: "без лийд", amount_spent_cents: 1200, leads: 0, cpl_usd: null, effective_status: "ARCHIVED" }),
    ]);
    expect(g.lenti.map((l) => l.ime)).toEqual(["скъпа", "без лийд", "евтина"]);
    expect(g.lenti.map((l) => l.cvyat)).toEqual(["var(--viz-trevoga)", "var(--viz-trevoga)", "var(--viz-razhod)"]);
    expect(g.lenti.map((l) => l.href)).toEqual(["#pauzirani", undefined, "#aktivni"]);
    expect(bezNBSP(g.zaglavie)).toBe("2 от 3 кампании са над 10 $ на лийд или без лийд");
    expect(g.pod).toContain("без разход");
    expect(bezNBSP(g.lenti[1].vtora!)).toBe("без лийд");
  });

  it("различни валути са различни графики; празно и една кампания", () => {
    expect(lentiPoValuti([])).toEqual([]);
    expect(lentiPoValuti([k({}), k({ currency: "EUR" })]).map((g) => g.valuta).sort()).toEqual(["EUR", "USD"]);
    expect(bezNBSP(lentiPoValuti([k({})])[0].zaglavie)).toBe("Най-много лийдове носи „А“: 2 по 5,00 $");
    const s = (x: Partial<Parameters<typeof k>[0]>) => bezNBSP(lentiPoValuti([k({}), k(x)])[0].zaglavie);
    expect(s({ amount_spent_cents: 3000, leads: 1, cpl_usd: 30 })).toBe("1 от 2 кампании е над 10 $ на лийд");
    expect(s({ amount_spent_cents: 3000, leads: 0, cpl_usd: null })).toBe("1 от 2 кампании е над 10 $ без нито един лийд");
    expect(lentiPoValuti([k({ amount_spent_cents: 500, leads: 0, cpl_usd: null })])[0].zaglavie).toContain("Още няма лийд");
    expect(lentiPoValuti([k({ amount_spent_cents: 0, leads: 0, cpl_usd: null })])[0].lenti).toEqual([]);
  });
});

describe("reklamenPotok", () => {
  it("смята дяловете от сборовете", () => {
    const p = reklamenPotok([k({}), k({ impressions: 3000, clicks: 60, leads: 6 })])!;
    expect(p.etapi.map((e) => e.broi)).toEqual([4000, 80, 8]);
    expect(bezNBSP(p.zaglavie)).toBe("2 % от показванията стават клик, 10 % от кликовете стават лийд");
  });

  it("без показвания няма поток, без кликове не дели на нула", () => {
    expect(reklamenPotok([])).toBeNull();
    expect(reklamenPotok([k({ impressions: 0 })])).toBeNull();
    const p = reklamenPotok([k({ clicks: 0, leads: 0 })])!;
    expect(p.zaglavie).toContain("нито един клик");
    expect(JSON.stringify(p)).not.toContain("NaN");
  });
});

describe("periodNa", () => {
  it("казва, когато периодите са различни", () => {
    expect(bezNBSP(periodNa([k({})]))).toBe("Период 1 дек – 20 дек · синхронизирано 21 дек");
    expect(periodNa([k({}), k({ date_range_end: "2026-12-10" })])).toContain("различни");
    expect(periodNa([k({ date_range_start: null, synced_at: null })])).toBe("");
  });
});

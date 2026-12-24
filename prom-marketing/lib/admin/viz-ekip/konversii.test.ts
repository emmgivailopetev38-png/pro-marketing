import { describe, expect, it } from "vitest";
import type { FunnelCounts } from "@/lib/crm/konversii";
import { NBSP } from "@/lib/viz/format";
import { iztochnici, naySlabaStapka, potok } from "./konversii";

const f = (p: Partial<FunnelCounts>): FunnelCounts => ({ leads: 0, touched: 0, talked: 0, meetings: 0, held: 0, offers: 0, won: 0, lost: 0, ...p });

describe("поток на конверсиите", () => {
  it("намира най-слабата стъпка и я оцветява в корал", () => {
    const d = potok(f({ leads: 100, touched: 80, talked: 20, meetings: 10, held: 8, offers: 6, won: 3 }), 30);
    expect(naySlabaStapka(f({ leads: 100, touched: 80, talked: 20, meetings: 10, held: 8, offers: 6, won: 3 }))).toEqual({ i: 2, dyal: 25 });
    expect(d.etapi[2].cvyat).toBe("var(--viz-trevoga)");
    expect(d.etapi.filter((e) => e.cvyat)).toHaveLength(1);
    expect(d.zaglavie).toContain("Говорихме");
    expect(d.zaglavie).toContain(`25${NBSP}%`);
    expect(d.prazno).toBeNull();
    expect(d.tablica.redove).toHaveLength(7);
  });
  it("празен период: празно състояние, без NaN", () => {
    const d = potok(f({}), 7);
    expect(d.prazno).toContain("7 дни");
    expect(d.etapi.every((e) => !e.cvyat)).toBe(true);
    expect(JSON.stringify(d)).not.toContain("NaN");
  });
  it("един лийд: твърде малко за най-слаба стъпка", () => {
    const d = potok(f({ leads: 1 }), 30);
    expect(naySlabaStapka(f({ leads: 1 }))).toBeNull();
    expect(d.zaglavie).toContain(`1${NBSP}лийд за`);
  });
  it("стъпка, по-голяма от предната, не се брои", () => {
    expect(naySlabaStapka(f({ leads: 10, touched: 10, talked: 10, meetings: 10, held: 6, offers: 9, won: 8 }))).toEqual({ i: 4, dyal: 60 });
  });
});

describe("източници", () => {
  it("подрежда по брой и води към страница", () => {
    const d = iztochnici([
      { key: "website_form", funnel: f({ leads: 2 }) },
      { key: "meta_lead", funnel: f({ leads: 8, meetings: 3, won: 1 }) },
      { key: "непознат", funnel: f({ leads: 0 }) },
    ]);
    expect(d.lenti.map((l) => l.ime)).toEqual(["Meta реклама", "Формата на сайта"]);
    expect(d.lenti[0].href).toBe("/admin/leads");
    expect(d.zaglavie).toContain(`8 от 10${NBSP}лийда`);
  });
  it("системното име не излиза: известните са с думи, непознатите са заедно в „Друго“", () => {
    const d = iztochnici([
      { key: "ekip_ruchno", funnel: f({ leads: 5 }) },
      { key: "uebinar_dekemvri", funnel: f({ leads: 4, meetings: 1 }) },
      { key: "webinar", funnel: f({ leads: 2 }) },
      { key: "vsl", funnel: f({ leads: 2, meetings: 1 }) },
      { key: "gmail_script", funnel: f({ leads: 1 }) },
    ]);
    expect(d.lenti.map((l) => [l.ime, l.stoinost])).toEqual([["Уебинар", 6], ["Вписани от екипа", 5], ["Друго", 3]]);
    expect(d.zaglavie).toContain(`6 от 14${NBSP}лийда`);
    expect(JSON.stringify(d)).not.toMatch(/gmail|vsl|webinar/);
  });
  it("празно", () => {
    expect(iztochnici([]).prazno).not.toBeNull();
  });
});

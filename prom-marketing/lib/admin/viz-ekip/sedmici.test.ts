import { describe, expect, it } from "vitest";
import { ponedelnik, poSedmici, sedmici } from "./obshto";
import { kade, temp } from "./insights";
import { chakashti, temp as tempBelezhki } from "./belezhki";

const now = new Date("2026-12-24T12:00:00Z");

describe("седмици по София", () => {
  it("понеделникът се смята по местния ден", () => {
    expect(ponedelnik("2026-12-24")).toBe("2026-12-21");
    expect(ponedelnik("2026-12-21")).toBe("2026-12-21");
    expect(ponedelnik("2026-12-27")).toBe("2026-12-21");
    // неделя 22:30 UTC = понеделник 00:30 в София
    expect(ponedelnik("2026-12-20T22:30:00Z")).toBe("2026-12-21");
    expect(ponedelnik("боклук")).toBeNull();
  });
  it("8 седмици, текущата е последна; старите редове не влизат", () => {
    const s = sedmici(now);
    expect(s).toHaveLength(8);
    expect(s[7]).toBe("2026-12-21");
    const r = poSedmici([{ created_at: "2026-12-22", resolved_at: null }, { created_at: "2026-01-01", resolved_at: "2026-12-15T10:00:00Z" }], now);
    expect(r[7].novi).toBe(1);
    expect(r[6].priklyucheni).toBe(1);
    expect(r.reduce((a, x) => a + x.novi, 0)).toBe(1);
  });
});

const i = (category: string, severity: string, status = "new") => ({ category, severity, status, created_at: "2026-12-22", resolved_at: null }) as never;

describe("препоръки", () => {
  it("редовете с висок приоритет са отгоре; приключените не горят", () => {
    const d = kade([i("sales", "low"), i("sales", "low"), i("delivery", "high"), i("other", "high", "done")], { sales: "Продажби", delivery: "Доставка" });
    expect(d.redove).toEqual(["Доставка", "Продажби"]);
    expect(d.stoinosti).toEqual([
      [1, 0, 0],
      [0, 0, 2],
    ]);
    expect(d.zaglavie).toContain("Най-спешно е в „Доставка“");
    expect(kade([i("sales", "low"), i("sales", "medium"), i("other", "low")], { sales: "Продажби" }).zaglavie).toContain("Най-много чакат в „Продажби“: 2");
  });
  it("празно", () => {
    expect(kade([], {}).prazno).not.toBeNull();
    expect(temp([], now).prazno).not.toBeNull();
  });
});

describe("бележки", () => {
  const areas = [{ key: "crm", label: "CRM" }, { key: "bug", label: "Грешка" }];
  const n = (area: string, status: string) => ({ area, status, created_at: "2026-12-22", resolved_at: null }) as never;
  it("чакащи = нови и видени", () => {
    const d = chakashti([n("crm", "new"), n("crm", "seen"), n("bug", "done")], areas);
    expect(d.lenti).toHaveLength(1);
    expect(d.lenti[0].stoinost).toBe(2);
    expect(d.zaglavie).toContain("чакат решение, 1 още");
  });
  it("празно", () => {
    expect(chakashti([], areas).prazno).not.toBeNull();
    expect(tempBelezhki([n("crm", "new")], now).zaglavie).toContain("За 8 седмици");
  });
});

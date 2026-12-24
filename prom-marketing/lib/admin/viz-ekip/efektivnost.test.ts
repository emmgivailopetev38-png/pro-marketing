import { describe, expect, it } from "vitest";
import { poDni, tseli } from "./efektivnost";

const promises = { total: 10, done: 6, onTime: 3, late: 3, open: 4, overdue: 1, onTimePct: 50 };
const speed = { leads: 10, touched: 8, untouched: 2, within1h: 6, within24h: 7, medianMinutes: 30 };

describe("цели на ефективността", () => {
  it("под целта е в корал, изпълнената — не", () => {
    const d = tseli({ promises, speed });
    expect(d.lenti.map((l) => [l.stoinost, l.tsel, l.podTsel])).toEqual([
      [50, 80, true],
      [80, 100, true],
      [75, 50, false],
    ]);
    expect(d.zaglavie).toMatch(/2 от 3.*под чертата/);
  });
  it("„до 1 час“ е от чутите, казва го и се оцветява по показания процент", () => {
    /* 10 лийда, чути 4 след 10, 40, 90 и 300 минути: точно половината */
    const l = tseli({ promises, speed: { leads: 10, touched: 4, untouched: 6, within1h: 2, within24h: 4, medianMinutes: 65 } }).lenti[2];
    expect(l).toMatchObject({ ime: "От чутите: до 1 час", stoinost: 50, tsel: 50, podTsel: false });
    expect(l.pod.replaceAll("\u00a0", " ")).toBe("2 от 4, цел: половината");
    expect(tseli({ promises, speed: { leads: 10, touched: 4, untouched: 6, within1h: 1, within24h: 4, medianMinutes: 65 } }).lenti[2].podTsel).toBe(true);
  });
  it("всичко изпълнено", () => {
    const d = tseli({ promises: { ...promises, onTimePct: 100 }, speed: { ...speed, touched: 10, untouched: 0, within1h: 10 } });
    expect(d.zaglavie).toContain("Всичките 3");
    expect(d.lenti.every((l) => l.cvyat === "var(--viz-voda)")).toBe(true);
  });
  it("без данни → празно", () => {
    const d = tseli({
      promises: { ...promises, onTimePct: null },
      speed: { leads: 0, touched: 0, untouched: 0, within1h: 0, within24h: 0, medianMinutes: null },
    });
    expect(d.prazno).not.toBeNull();
    expect(d.lenti).toHaveLength(0);
  });
});

describe("чувания по дни", () => {
  const mine = { calls: 5, meetings: 1, sent: 0, diary: 0, people: 4 };
  it("брои работните дни с чуване; уикендът е отделна серия", () => {
    // 21–23.12.2026 са пон–сря, 26.12 е събота
    const perDay = [
      { day: "2026-12-21", n: 3 },
      { day: "2026-12-22", n: 0 },
      { day: "2026-12-23", n: 2 },
      { day: "2026-12-26", n: 1 },
    ];
    const d = poDni({ perDay, workdays: 3, mine }, "2026-12-26");
    expect(d.zaglavie).toContain("2 от 3");
    expect(d.stalbove[3].stoinosti).toEqual([0, 1]);
    expect(d.sredno).toBe(2);
    expect(d.nezavarshen).toBe(true);
  });
  it("празно", () => {
    const d = poDni({ perDay: [], workdays: 0, mine: { ...mine, calls: 0, meetings: 0 } }, "2026-12-24");
    expect(d.prazno).not.toBeNull();
    expect(d.sredno).toBe(0);
    expect(d.nezavarshen).toBe(false);
  });
});

import { describe, expect, it } from "vitest";
import { belezhkaZa, denIChas, googleKalendar, naiBlizakChas } from "./booking-pomosht";

describe("календарът на /booking", () => {
  it("денят и часът се четат на български", () => {
    expect(denIChas("2026-12-29T10:00")).toBe("вторник, 29 декември, 10:00");
  });

  it("най-близкият час прескача заетите и не разчита на реда", () => {
    const s = ["2026-12-30T12:00", "2026-12-29T10:00", "2026-12-29T14:00"];
    expect(naiBlizakChas(s, new Set())).toBe("2026-12-29T10:00");
    expect(naiBlizakChas(s, new Set(["2026-12-29T10:00"]))).toBe("2026-12-29T14:00");
    expect(naiBlizakChas([], new Set())).toBeNull();
  });

  it("Google Календар: 60 минути, софийско време, и през полунощ", () => {
    const u = new URL(googleKalendar("2026-12-29T10:00"));
    expect(u.searchParams.get("dates")).toBe("20261229T100000/20261229T110000");
    expect(u.searchParams.get("ctz")).toBe("Europe/Sofia");
    expect([...u.searchParams.keys()].sort()).toEqual(["action", "ctz", "dates", "details", "text"]);
    expect(new URL(googleKalendar("2026-12-31T23:00")).searchParams.get("dates")).toBe("20261231T230000/20270101T000000");
  });

  it("бележката носи бранша", () => {
    expect(belezhkaZa("salon")).toBe("Демо от началната: салон");
  });
});

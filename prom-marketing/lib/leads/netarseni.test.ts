// @vitest-environment node
import { describe, expect, it } from "vitest";
import { NETARSENI_DNI, broiNetarseniMeta, eNetarsenMeta, netarseniOt } from "./netarseni";

const NOW = new Date("2026-12-23T12:00:00.000Z");
const c = (created_at: string, source: string | null = "meta_lead", stage = "lead") => ({ created_at, source, stage });

describe("нетърсените Meta лийдове", () => {
  it("границата е точно 30 дни назад", () => {
    expect(NETARSENI_DNI).toBe(30);
    expect(netarseniOt(NOW)).toBe("2026-11-23T12:00:00.000Z");
  });

  it("на самата граница влиза, секунда преди нея не", () => {
    expect(eNetarsenMeta(c("2026-11-23T12:00:00.000Z"), NOW)).toBe(true);
    expect(eNetarsenMeta(c("2026-11-23T11:59:59.000Z"), NOW)).toBe(false);
  });

  it("чете и датата така, както я връща базата (микросекунди и +00:00)", () => {
    expect(eNetarsenMeta(c("2026-11-23T12:00:00.123456+00:00"), NOW)).toBe(true);
    expect(eNetarsenMeta(c("2026-11-23T13:59:59+02:00"), NOW)).toBe(false);
  });

  it("друг източник, друг етап или счупена дата не се броят", () => {
    expect(eNetarsenMeta(c("2026-12-20T09:00:00Z", "website_form"), NOW)).toBe(false);
    expect(eNetarsenMeta(c("2026-12-20T09:00:00Z", null), NOW)).toBe(false);
    expect(eNetarsenMeta(c("2026-12-20T09:00:00Z", "meta_lead", "contacted"), NOW)).toBe(false);
    expect(eNetarsenMeta(c("няма дата"), NOW)).toBe(false);
  });

  it("броячът: празно → 0, иначе само нетърсените", () => {
    expect(broiNetarseniMeta([], NOW)).toBe(0);
    expect(
      broiNetarseniMeta([c("2026-12-20T09:00:00Z"), c("2026-12-22T09:00:00Z"), c("2026-10-01T09:00:00Z"), c("2026-12-20T09:00:00Z", "meta_lead", "won")], NOW),
    ).toBe(2);
  });
});

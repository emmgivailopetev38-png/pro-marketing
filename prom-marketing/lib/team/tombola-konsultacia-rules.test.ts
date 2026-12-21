import { describe, expect, it } from "vitest";
import { TOMBOLA_MEET, tombolaKey, zaetoZaIvailo } from "./tombola-konsultacia-rules";

describe("zaetoZaIvailo", () => {
  it("понеделник: адвокатите и обажданията (15:00–16:45) и Тихомир (17:00–17:45) не се предлагат", () => {
    expect(zaetoZaIvailo("2026-12-07T14:30", 30)).toBe(false);
    expect(zaetoZaIvailo("2026-12-07T15:00", 30)).toBe(true);
    expect(zaetoZaIvailo("2026-12-07T16:00", 30)).toBe(true);
    expect(zaetoZaIvailo("2026-12-07T16:30", 30)).toBe(true);
    expect(zaetoZaIvailo("2026-12-07T17:00", 30)).toBe(true);
    expect(zaetoZaIvailo("2026-12-07T17:30", 30)).toBe(true);
  });

  it("вторник: Катя 14:00 и Веселин 16:00", () => {
    expect(zaetoZaIvailo("2026-12-08T13:30", 30)).toBe(false);
    expect(zaetoZaIvailo("2026-12-08T14:00", 30)).toBe(true);
    expect(zaetoZaIvailo("2026-12-08T14:30", 30)).toBe(false);
    expect(zaetoZaIvailo("2026-12-08T15:30", 30)).toBe(false);
    expect(zaetoZaIvailo("2026-12-08T16:00", 30)).toBe(true);
    expect(zaetoZaIvailo("2026-12-08T16:30", 30)).toBe(true);
    expect(zaetoZaIvailo("2026-12-08T17:00", 30)).toBe(false);
  });

  it("сряда е свободна; невалиден час е зает", () => {
    for (const h of ["13:00", "14:30", "15:00", "17:30"]) expect(zaetoZaIvailo(`2026-12-09T${h}`, 30)).toBe(false);
    expect(zaetoZaIvailo("утре", 30)).toBe(true);
  });
});

describe("tombolaKey", () => {
  it("не съвпада с ключа на общия календар за същия час и имейл", () => {
    const k = tombolaKey("2026-12-07T11:00:00.000Z", " S.Jankulova@abv.bg ");
    expect(k).toBe("tombola:2026-12-07T11:00:s.jankulova@abv.bg");
    expect(k.startsWith("manual:")).toBe(false);
  });

  it("линкът е Google Meet", () => {
    expect(TOMBOLA_MEET).toMatch(/^https:\/\/meet\.google\.com\/[a-z]{3}-[a-z]{4}-[a-z]{3}$/);
  });
});

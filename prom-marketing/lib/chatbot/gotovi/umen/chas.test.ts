import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { RABOTNO, segaVSofia, vRabotnoVreme } from "./chas";

describe("chas", () => {
  it("зимно време (UTC+2)", () => {
    expect(segaVSofia(new Date("2027-01-04T07:00:00Z"))).toEqual({ den: 1, minuti: 9 * 60 });
  });
  it("лятно време (UTC+3)", () => {
    expect(segaVSofia(new Date("2027-07-05T06:00:00Z"))).toEqual({ den: 1, minuti: 9 * 60 });
  });
  it("денят се сменя по София, не по UTC", () => {
    expect(segaVSofia(new Date("2027-01-03T22:30:00Z"))).toEqual({ den: 1, minuti: 30 });
    expect(segaVSofia(new Date("2027-01-02T12:00:00Z")).den).toBe(6);
  });
  it("границите на работното време", () => {
    expect(vRabotnoVreme({ den: 1, minuti: 9 * 60 - 1 })).toBe(false);
    expect(vRabotnoVreme({ den: 1, minuti: 9 * 60 })).toBe(true);
    expect(vRabotnoVreme({ den: 5, minuti: 19 * 60 - 1 })).toBe(true);
    expect(vRabotnoVreme({ den: 5, minuti: 19 * 60 })).toBe(false);
    expect(vRabotnoVreme({ den: 6, minuti: 12 * 60 })).toBe(false);
    expect(vRabotnoVreme({ den: 7, minuti: 12 * 60 })).toBe(false);
  });
  it("часовете са тези от футъра", () => {
    const futar = readFileSync(path.resolve(__dirname, "../../../../components/landing/v2/futar-nadpisi.ts"), "utf8");
    expect(futar).toContain("пон-пет от 9:00 до 19:00");
    expect(RABOTNO).toEqual({ dni: [1, 2, 3, 4, 5], ot: 540, do: 1140 });
  });
});

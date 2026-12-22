import { describe, expect, it } from "vitest";
import type { PulsSabitie } from "@/lib/puls/types";
import { poDni, pulsLinia, slei } from "./spisak";
import { dataDalga, denEtiket, pozdrav } from "./vreme";

const s = (id: string, created_at: string, x: Partial<PulsSabitie> = {}): PulsSabitie =>
  ({ id, created_at, tema: "pari", vazhnost: "normalno", zaglavie: id, tekst: null, url: null, izvor: "crm", procheteno_at: null, ...x });
const SEGA = "2026-12-22T12:00:00Z";

describe("лентата", () => {
  it("слива по id, новото печели и е най-отгоре", () => {
    const r = slei([s("a", "2026-12-22T10:00:00Z")], [s("b", "2026-12-22T11:00:00+00:00"), s("a", "2026-12-22T10:00:00Z", { procheteno_at: SEGA })]);
    expect(r.map((x) => x.id)).toEqual(["b", "a"]);
    expect(r[1].procheteno_at).toBe(SEGA);
  });
  it("групира по софийски ден, а не по UTC", () => {
    const d = poDni([s("a", "2026-12-21T22:30:00Z"), s("b", "2026-12-21T21:30:00Z"), s("c", "2026-12-20T09:00:00Z")], SEGA);
    expect(d.map((x) => x.etiket)).toEqual(["Днес", "Вчера", "20 декември"]);
  });
  it("дати и поздрав", () => {
    expect(denEtiket("2025-12-20T10:00:00Z", SEGA)).toBe("20 декември 2025");
    expect(dataDalga(SEGA)).toBe("вторник, 22 декември");
    expect(["2026-12-22T06:00:00Z", SEGA, "2026-12-22T18:00:00Z"].map(pozdrav)).toEqual(["Добро утро", "Добър ден", "Добър вечер"]);
  });
  it("линията брои само последните 12 часа и сочи важното", () => {
    const l = pulsLinia([s("a", SEGA, { vazhnost: "vazhno" }), s("b", "2026-12-22T06:00:00Z"), s("c", "2026-12-21T06:00:00Z")], SEGA, 480, 100);
    expect(l.broi).toBe(2);
    expect(l.udari).toHaveLength(2);
    expect(l.udari.filter((u) => u.vazhno)).toHaveLength(1);
    expect(l.pat).not.toContain("NaN");
  });
});

import { describe, expect, it } from "vitest";
import { NBSP } from "@/lib/viz/format";
import { edroOstanali, imePeriod, linkMesec, linkPeriod, ogledalo, opitay, plusMeseci, prozorec, tekusht } from "./obshto";

const IMENA = { vlezli: "Влезли", izlezli: "Излезли", ostatak: "Остатък" };
const bez = (s: string) => s.replaceAll(NBSP, " ");

describe("месеци", () => {
  it("минава през годината и в двете посоки", () => {
    expect(plusMeseci("2026-12", 1)).toBe("2027-01");
    expect(plusMeseci("2026-01", -1)).toBe("2025-12");
    expect(plusMeseci("2026-03", -14)).toBe("2025-01");
  });
  it("текущият месец е по София, не по UTC", () => {
    expect(tekusht(new Date("2026-12-31T22:30:00Z"))).toBe("2027-01");
    expect(tekusht(new Date("2026-06-30T21:30:00Z"))).toBe("2026-07");
  });
  it("от април е годината, до март са последните 12 месеца", () => {
    expect(prozorec("2026-12").meseci).toHaveLength(12);
    expect(prozorec("2026-12")).toMatchObject({ koga: "през 2026" });
    expect(prozorec("2026-04").meseci).toEqual(["2026-01", "2026-02", "2026-03", "2026-04"]);
    const y = prozorec("2027-01");
    expect(y.koga).toBe("за последните 12 месеца");
    expect([y.meseci[0], y.meseci[11]]).toEqual(["2026-02", "2027-01"]);
  });
  it("имена и връзки", () => {
    expect(imePeriod(["2026-01", "2026-12"])).toBe("януари – декември 2026");
    expect(imePeriod(["2026-02", "2027-01"])).toBe("февруари 2026 – януари 2027");
    expect(imePeriod(["2026-12"])).toBe("декември 2026");
    expect(imePeriod([])).toBe("");
    expect(linkMesec("2026-12")).toBe("/admin/accounting?from=2026-12-01&to=2027-01-01");
    expect(linkPeriod("2026-01", "2026-03")).toBe("/admin/accounting?from=2026-01-01&to=2026-04-01");
  });
});

describe("ogledalo", () => {
  it("смята остатъка и не взима текущия месец за най-силен", () => {
    const o = ogledalo([{ mesec: "2026-10", vlezli: 5000, izlezli: 2000 }, { mesec: "2026-11", vlezli: 4000, izlezli: 500.5 }, { mesec: "2026-12", vlezli: 9000, izlezli: 0 }], IMENA);
    expect(o.ostatak).toEqual([3000, 3499.5, 9000]);
    expect(o.ostanali).toBe(15499.5);
    expect(bez(o.zaglavie)).toMatch(/^Най-силен месец е ноември: останаха 3 (499|500) €$/);
    expect(o.tablica.redove).toHaveLength(4);
    expect(o.tablica.redove[2][0]).toBe("декември 2026, дотук");
  });
  it("един или няколко месеца на минус", () => {
    const red = (m: string, v: number, i: number) => ({ mesec: m, vlezli: v, izlezli: i });
    expect(bez(ogledalo([red("2026-10", 100, 400), red("2026-11", 900, 100), red("2026-12", 0, 0)], IMENA).zaglavie)).toBe("Октомври е на минус с 300 €");
    expect(bez(ogledalo([red("2026-10", 100, 400), red("2026-11", 100, 900), red("2026-12", 0, 0)], IMENA).zaglavie)).toBe("Ноември е на минус с 800 €, всичките 2 пълни месеца са на минус");
  });
  it("един ред, празно и повредени числа", () => {
    expect(bez(ogledalo([{ mesec: "2026-12", vlezli: 100, izlezli: 40 }], IMENA).zaglavie)).toBe("През декември дотук остават 60 €");
    expect(ogledalo([], IMENA)).toMatchObject({ prazno: true, ostanali: 0 });
    expect(ogledalo([{ mesec: "2026-12", vlezli: 0, izlezli: 0, prazen: true }], IMENA)).toMatchObject({ prazno: true, ostatak: [null] });
    expect(ogledalo([{ mesec: "2026-12", vlezli: NaN, izlezli: 5 }], IMENA).ostanali).toBe(-5);
  });
});

it("едрото число на минус е с думата и без знак", () => {
  expect(edroOstanali(-3900, "през 2026")).toEqual({ predi: "На минус с", suma: 3900, sled: "през 2026", losho: true });
  expect(edroOstanali(44700, "през 2026")).toEqual({ predi: "Останаха", suma: 44700, sled: "през 2026" });
});

it("opitay не събаря страницата", () => {
  const e = console.error;
  console.error = () => {};
  expect(opitay("t", () => { throw new Error("x"); })).toBeNull();
  console.error = e;
  expect(opitay("t", () => 5)).toBe(5);
});

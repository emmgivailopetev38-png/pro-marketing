import { describe, expect, it } from "vitest";

import { myastoPrag } from "./prag";

const osnova = { y: 100, nadpis: "праг 10 €", visochina: 200 };
const liniya = (...ys: number[]) => [ys.map((y, i) => ({ x: (100 * i) / (ys.length - 1), y }))];

describe("мястото на надписа на прага", () => {
  it("при далечна линия остава вляво над чертата", () => {
    expect(myastoPrag({ ...osnova, chasti: liniya(30, 40, 30) })).toEqual({ x: 0, pod: false });
  });
  it("линия, която минава над чертата вляво, праща надписа вдясно", () => {
    expect(myastoPrag({ ...osnova, chasti: liniya(90, 88, 30, 20) })).toEqual({ x: 100, pod: false });
  });
  it("заета ивица над цялата черта праща надписа отдолу", () => {
    expect(myastoPrag({ ...osnova, chasti: liniya(90, 90, 90) })).toEqual({ x: 0, pod: true });
  });
  it("стойността в края на линията също заема място", () => {
    const zaeto = [{ x: 98, ot: -50, do: 8, gore: 78, dolu: 94 }];
    expect(myastoPrag({ ...osnova, chasti: liniya(90, 90, 30, 30), zaeto })).toEqual({ x: 0, pod: true });
  });
  it("при скокове в двата края отива в свободното по средата", () => {
    const m = myastoPrag({ ...osnova, chasti: [[{ x: 0, y: 90 }, { x: 6, y: 20 }, { x: 12, y: 130 }], [{ x: 88, y: 130 }, { x: 94, y: 20 }, { x: 100, y: 130 }]] });
    expect(m?.pod).toBe(false);
    expect(m?.x).toBeGreaterThan(20);
    expect(m?.x).toBeLessThan(80);
  });
  it("скокове навсякъде: до чертата няма чисто място", () => {
    expect(myastoPrag({ ...osnova, chasti: liniya(...Array.from({ length: 30 }, (_, i) => (i % 2 ? 20 : 160))) })).toBeNull();
  });
  it("не излиза под полето, дори горе да е заето", () => {
    expect(myastoPrag({ ...osnova, y: 190, chasti: liniya(180, 180) })).toBeNull();
  });
  it("без данни и при една точка не гърми", () => {
    expect(myastoPrag({ ...osnova, chasti: [] })).toEqual({ x: 0, pod: false });
    expect(myastoPrag({ ...osnova, chasti: [[{ x: 50, y: 100 }]] })).toEqual({ x: 0, pod: false });
  });
});

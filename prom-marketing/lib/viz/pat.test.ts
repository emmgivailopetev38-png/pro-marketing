import { describe, expect, it } from "vitest";

import { chasti, patDaga, patLenta, patLiniya, patPlosht } from "./pat";

const chisla = (d: string) => (d.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);

describe("пътища", () => {
  it("една точка или нула точки дават празен път", () => {
    expect(patLiniya([])).toBe("");
    expect(patLiniya([[1, 2]])).toBe("");
    expect(patPlosht([[1, 2]], 10)).toBe("");
    expect(patLenta([[0, 0]], [[0, 1]])).toBe("");
  });
  it("правата линия минава през точките", () => {
    expect(patLiniya([[0, 10], [5, 0], [10, 10]], false)).toBe("M0 10L5 0L10 10");
  });
  it("гладката не прехвърля над върха и под дъното", () => {
    const d = patLiniya([[0, 100], [10, 100], [20, 0], [30, 0], [40, 60]]);
    const ys = chisla(d).filter((_, i) => i % 2 === 1);
    expect(Math.min(...ys)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...ys)).toBeLessThanOrEqual(100);
  });
  it("площта се затваря по основата, лентата обикаля двата ръба", () => {
    expect(patPlosht([[0, 5], [10, 5]], 20)).toMatch(/L10 20L0 20Z$/);
    expect(patLenta([[0, 0], [10, 2]], [[0, 10], [10, 8]])).toMatch(/^M0 0C.*L10 8C.*Z$/);
  });
  it("няма NaN при еднакъв x или невалидно число", () => {
    expect(patLiniya([[3, 1], [3, 9]])).not.toMatch(/NaN|Infinity/);
    expect(patLiniya([[0, NaN], [3, 9]])).not.toMatch(/NaN|Infinity/);
  });
  it("дъгата: нула е празна, пълният кръг е от две части", () => {
    expect(patDaga(10, 10, 5, 0, 0)).toBe("");
    expect(patDaga(10, 10, 5, 0, 90)).toBe("M10 5A5 5 0 0 1 15 10");
    expect(patDaga(10, 10, 5, 0, 270)).toContain("0 1 1");
    expect(patDaga(10, 10, 5, 0, 360).match(/A/g)).toHaveLength(2);
  });
  it("дупките режат редицата, номерата се пазят", () => {
    expect(chasti([1, null, 3, 4, undefined])).toEqual([[{ i: 0, v: 1 }], [{ i: 2, v: 3 }, { i: 3, v: 4 }]]);
    expect(chasti([null, NaN])).toEqual([]);
  });
});

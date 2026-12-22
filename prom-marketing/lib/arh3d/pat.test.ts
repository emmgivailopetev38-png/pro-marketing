import { describe, expect, it } from "vitest";
import { filmKadar } from "./film";
import { dalzhina, kamStaiata, patDo, poPatya } from "./pat";

// две стаи 4 × 4 м, стена на x = 4 с врата при y от 3 до 4
const vatre = (x: number, y: number) => x > 0.2 && x < 7.8 && y > 0.2 && y < 3.9;
const sVrata = (x: number, y: number) => vatre(x, y) && !(Math.abs(x - 4) < 0.25 && y < 3.1);
const bezVrata = (x: number, y: number) => vatre(x, y) && Math.abs(x - 4) >= 0.25;

describe("ходене с докосване на пода", () => {
  it("минава през вратата и никъде не пресича стена", () => {
    const p = patDo(sVrata, [1, 1], [7, 1]);
    expect(p).not.toBeNull();
    const L = dalzhina(p!);
    expect(L).toBeGreaterThan(6.5);
    for (let s = 0; s <= L; s += 0.05) {
      const [x, y] = poPatya(p!, s);
      expect(sVrata(x, y)).toBe(true);
    }
    const kr = p![p!.length - 1];
    expect(Math.hypot(kr[0] - 7, kr[1] - 1)).toBeLessThan(0.15);
  });
  it("без врата не води никъде", () => {
    expect(patDo(bezVrata, [1, 1], [7, 1])).toBeNull();
  });
});

describe("погледът при пристигане", () => {
  it("се обръща от стената към стаята, а в открито остава същият", () => {
    // yaw 0 гледа към намаляващо y
    expect(kamStaiata(bezVrata, 2, 3.5, 0)).toBe(0);
    const a = kamStaiata(bezVrata, 2, 0.4, 0);
    expect(Math.cos(a)).toBeLessThan(-0.3);
  });
});

describe("филмът стая по стая", () => {
  const planove = [
    { poz: [0, 0] as [number, number], gleda: [2, 0] as [number, number] },
    { poz: [5, 5] as [number, number], gleda: [5, 8] as [number, number] },
  ];
  it("стои до точката на стаята и прелива при рязането", () => {
    expect(filmKadar(planove, 0, 10).alfa).toBe(0);
    expect(filmKadar(planove, 5, 10).alfa).toBe(1);
    expect(filmKadar(planove, 10, 10).alfa).toBe(0);
    const k = filmKadar(planove, 7.5, 10);
    expect(Math.hypot(k.x - 5, k.y - 5)).toBeLessThan(0.25);
  });
});

import { describe, expect, it } from "vitest";

import {
  deleniya, golemina, lentova, lineyna, maksimum, naRedove, naredi, narediVsichki, obhvat, podredbaNadpisi, podredbaStoinosti, stapka, stepen,
} from "./skala";

describe("скали", () => {
  it("линейната минава през краищата, а при нулев обхват не дава NaN", () => {
    const y = lineyna(0, 100, 200, 0);
    expect([y(0), y(50), y(100)]).toEqual([200, 100, 0]);
    expect(lineyna(5, 5, 0, 10)(5)).toBe(0);
    expect(y(NaN)).toBe(200);
  });
  it("лентовата: един елемент е в средата, нула елемента не дели на нула", () => {
    expect(lentova(1, 100).centar(0)).toBe(50);
    expect(lentova(0, 100).slot).toBe(100);
    expect(lentova(4, 100, 0.5).nachalo(1)).toBe(31.25);
  });
  it("максимумът е безопасен при нули, празно и отрицателни", () => {
    expect(maksimum([])).toBe(1);
    expect(maksimum([0, 0, null])).toBe(1);
    expect(maksimum([-5, -1])).toBe(1);
    expect(maksimum([3, undefined, NaN, 9])).toBe(9);
  });
  it("минималната видима големина пази малкото, а нулата си остава нула", () => {
    expect(golemina(1, 10_000, 200)).toBe(3);
    expect(golemina(0, 10_000, 200)).toBe(0);
    expect(golemina(-5000, 10_000, 200)).toBe(100);
    expect(golemina(5, 0, 200)).toBe(0);
  });
});

describe("деления", () => {
  it("са кръгли", () => {
    expect(stapka(12_400, 3)).toBe(5000);
    expect(deleniya(0, 12_400, 3)).toEqual([0, 5000, 10_000]);
    expect(deleniya(0, 0.4, 4)).toEqual([0, 0.1, 0.2, 0.3, 0.4]);
  });
  it("за броеве са цели", () => {
    expect(deleniya(0, 1, 4, true)).toEqual([0, 1]);
    expect(obhvat([0, 1, 2]).deleniya).toEqual([0, 1, 2]);
    expect(obhvat([7, 6]).deleniya.every(Number.isInteger)).toBe(true);
  });
  it("при само нули има едно деление и ненулев обхват", () => {
    expect(obhvat([0, 0])).toEqual({ min: 0, max: 1, deleniya: [0] });
    expect(obhvat([])).toEqual({ min: 0, max: 1, deleniya: [0] });
  });
  it("отрицателните слизат под нулата и тя винаги е деление", () => {
    const o = obhvat([12_400, -5900], 4);
    expect(o.min).toBeLessThanOrEqual(-5900);
    expect(o.max).toBeGreaterThanOrEqual(12_400);
    expect(o.deleniya).toContain(0);
    expect(o.deleniya.some((d) => d < 0)).toBe(true);
  });
  it("близкото кръгло число над върха влиза в оста", () => {
    expect(obhvat([14_800]).max).toBe(15_000);
    expect(obhvat([11_000]).max).toBe(11_000);
  });
  it("обхватът покрива всяка стойност при много големини", () => {
    for (const m of [0.03, 0.7, 1, 3, 9, 11, 99, 101, 4321, 99_999, 1e7]) {
      const o = obhvat([m]);
      expect(o.max).toBeGreaterThanOrEqual(m);
      expect(o.deleniya.length).toBeGreaterThanOrEqual(2);
      expect(o.deleniya.length).toBeLessThanOrEqual(5);
    }
  });
});

describe("топлинна карта", () => {
  it("всичко над нулата е поне първа степен", () => {
    expect(stepen(0, 100)).toBe(0);
    expect(stepen(1, 1000)).toBe(1);
    expect(stepen(100, 100)).toBe(5);
    expect(stepen(5, 0)).toBe(0);
    expect(stepen(-3, 10)).toBe(0);
  });
});

describe("подредба на надписи", () => {
  it("последният надпис винаги се вижда, а на тясно се прескача", () => {
    const k = podredbaNadpisi(Array.from({ length: 30 }, (_, i) => `${i + 1} дек`));
    expect(k[29]).toBe("");
    expect(k[28]).toContain("viz-bez-t");
    const tesni = k.filter((c) => !c.includes("viz-bez-t")).length;
    const shiroki = k.filter((c) => !c.includes("viz-bez-sh")).length;
    expect(tesni).toBeGreaterThan(1);
    expect(shiroki).toBeGreaterThan(tesni);
  });
  it("при един или нула надписа не гърми", () => {
    expect(podredbaNadpisi(["декември"])).toEqual([""]);
    expect(podredbaNadpisi([])).toEqual([]);
  });
  it("върхът се вижда винаги, съседната последна стойност отстъпва", () => {
    const ns = Array.from({ length: 30 }, (_, i) => (i === 28 ? 50 : 1));
    const k = podredbaStoinosti(ns.map((n) => `${n} 000 €`), ns);
    expect(k[28]).toBe("");
    expect(k[29]).toContain("viz-bez-t");
  });
  it("застъпените срещи слизат на нов ред, долепените остават на същия", () => {
    expect(naRedove([{ ot: 0, do: 10 }, { ot: 10, do: 20 }, { ot: 12, do: 30 }])).toEqual([0, 0, 1]);
    expect(naRedove([{ ot: 0, do: 10 }, { ot: 5, do: 20 }], 1)).toEqual([0, null]);
  });
  it("надписите над оста не се застъпват, крайният се дърпа навътре", () => {
    const e = [{ x: 0, w: 100, vazhnost: 1 }, { x: 10, w: 100, vazhnost: 9 }, { x: 100, w: 100, vazhnost: 5 }];
    const m = naredi(e, 400, 2);
    expect(m[1]).toEqual({ red: 0, dx: 10 });
    expect(m[2]).toEqual({ red: 0, dx: -50 });
    expect(m[0]).toBeNull();
    expect(narediVsichki(e)[0].stil["--red-t"]).toBe(0);
    expect(naredi([], 400)).toEqual([]);
    expect(naredi([{ x: 100, w: 100, vazhnost: 1 }], 400, 1, 8, 20)[0]).toEqual({ red: 0, dx: -30 });
  });
});

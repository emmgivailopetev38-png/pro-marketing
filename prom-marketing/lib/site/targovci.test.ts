import { describe, expect, it } from "vitest";
import { MIN_CENA, PAKETI, PRIMER, START, USLUGI, evro, komisiona, procentZaSdelka, smetka } from "./targovci";

describe("комисионната на търговеца", () => {
  it("10 % от цената, до цента", () => {
    expect(komisiona(1500)).toBe(150);
    expect(komisiona(2500)).toBe(250);
    expect(komisiona(3900)).toBe(390);
    expect(komisiona(50)).toBe(5);
    expect(komisiona(19.9)).toBe(1.99);
  });

  it("сумата се пише по български", () => {
    expect(evro(790)).toBe("790 €");
    expect(evro(19.9)).toBe("19,90 €");
    expect(evro(7900)).toBe("7 900 €");
    expect(evro(1358)).toBe("1 358 €");
    expect(evro(12345.6)).toBe("12 345,60 €");
  });

  it("примерът: 2 стартови пакета на месец", () => {
    const r = smetka(PRIMER, 6);
    expect(r.ednokratno).toBe(300); // 2 × 150
    expect(r.mesechnoNaMesec).toBe(10); // 2 × 5 от поддръжката
    expect(r.prezMesec).toBe(360);
  });

  it("празно и отрицателно не носят пари", () => {
    expect(smetka({}).ednokratno).toBe(0);
    expect(smetka({ start: -3 }).ednokratno).toBe(0);
    expect(smetka({ nyama: 5 }).ednokratno).toBe(0);
  });

  it("от 5-ата платена сделка 12 %", () => {
    expect(procentZaSdelka(1)).toBe(0.1);
    expect(procentZaSdelka(4)).toBe(0.1);
    expect(procentZaSdelka(5)).toBe(0.12);
    expect(START.niva?.map((n) => komisiona(n.suma, procentZaSdelka(5)))).toEqual([180, 300, 468]);
  });

  it("⛔ законът на Ивайло: нищо под 1 500 € без ДДС", () => {
    expect(MIN_CENA).toBe(1500);
    for (const u of USLUGI) {
      expect(u.cena, u.id).toBeGreaterThanOrEqual(MIN_CENA);
      expect(u.minimum, u.id).toBeGreaterThanOrEqual(MIN_CENA);
      expect(u.minimum, u.id).toBeLessThanOrEqual(u.cena);
      for (const n of u.niva ?? []) expect(n.suma, u.id).toBeGreaterThanOrEqual(MIN_CENA);
    }
  });

  it("само стартовият пакет (2 варианта) и „след това“", () => {
    expect(USLUGI.map((u) => u.id)).toEqual(["start", "marketing", "oshte"]);
    expect(PAKETI.map((u) => u.id)).toEqual(["start", "marketing"]);
    expect(START.id).toBe("start");
    expect(START.niva?.map((n) => n.suma)).toEqual([1500, 2500, 3900]);
    expect(START.mesechno).toBe(50);
    expect(START.srok).toBe("2 месеца");
    expect(START.plashtane).toMatch(/50 % предварително/);
    expect(START.sledTova).toMatch(/20–100 €/);
  });

  it("текстовете са без дълго тире и без „Petev.ai“", () => {
    const t = USLUGI.flatMap((u) => [u.ime, u.kakvo, u.zaKogo, u.sledTova ?? "", u.obuchenie ?? "", ...(u.niva ?? []).map((n) => n.koga)]).join(" ");
    expect(t).not.toMatch(/—|Petev\.ai/);
  });
});

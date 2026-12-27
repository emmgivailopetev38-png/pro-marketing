import { describe, expect, it } from "vitest";
import { MESECI_PREDI_MESECHNOTO, MIN_CENA, PAKETI, POLUCHAVASH, PRIMER, STAPKI, START, TAKSA_MARKETING, USLUGI, VAPROSI, evro, komisiona, procentZaSdelka, smetka } from "./targovci";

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
    expect(r.ednokratno).toBe(500); // 2 × 250
    expect(r.mesechnoNaMesec).toBe(10); // 2 × 5 от поддръжката
    // месечното се брои от третия месец на клиента: 500 + 10 × (6 − 2)
    expect(r.prezMesec).toBe(540);
  });

  it("маркетингът носи 10 % и от инсталацията, и от месечната такса", () => {
    const r = smetka({ marketing: 1 });
    expect(r.ednokratno).toBe(250);
    expect(r.mesechnoNaMesec).toBe(180);
    // към 6-ия месец такса плащат клиентите от първите 4 месеца: 250 + 4 × 180
    expect(r.prezMesec).toBe(970);
    expect(MESECI_PREDI_MESECHNOTO).toBe(2);
    expect(smetka({ marketing: 1 }, 1).prezMesec).toBe(250);
  });

  it("празно и отрицателно не носят пари", () => {
    expect(smetka({}).ednokratno).toBe(0);
    expect(smetka({ start: -3 }).ednokratno).toBe(0);
    expect(smetka({ nyama: 5 }).ednokratno).toBe(0);
  });

  it("от 5-ата затворена сделка 12 %", () => {
    expect(procentZaSdelka(1)).toBe(0.1);
    expect(procentZaSdelka(4)).toBe(0.1);
    expect(procentZaSdelka(5)).toBe(0.12);
    expect(START.niva?.map((n) => komisiona(n.suma, procentZaSdelka(5)))).toEqual([300, 468]);
  });

  it("⛔ законът на Ивайло: нищо под 2 500 € без ДДС", () => {
    expect(MIN_CENA).toBe(2500);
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
    expect(START.niva?.map((n) => n.suma)).toEqual([2500, 3900]);
    expect(START.mesechno).toBe(50);
    expect(START.srok).toBe("2 месеца");
    expect(START.plashtane).toMatch(/50 % предварително/);
    expect(START.sledTova).toMatch(/20–100 €/);
  });

  it("маркетинг: 2 500 € инсталация и 1 800 € такса на месец (Ивайло, 24.12.2026)", () => {
    const m = USLUGI.find((u) => u.id === "marketing");
    expect(TAKSA_MARKETING).toBe(1800);
    expect(m?.cena).toBe(2500);
    expect(m?.mesechno).toBe(TAKSA_MARKETING);
    expect(m?.mesechnoKakvo).toBeTruthy();
    expect(m?.niva?.map((n) => n.suma)).toEqual([2500, 3900]);
    expect(START.mesechnoKakvo).toBeUndefined();
  });

  it("текстовете са без дълго тире и без „Petev.ai“", () => {
    const t = USLUGI.flatMap((u) => [u.ime, u.kakvo, u.zaKogo, u.sledTova ?? "", u.obuchenie ?? "", ...(u.niva ?? []).map((n) => n.koga)]).join(" ");
    expect(t).not.toMatch(/—|Petev\.ai/);
  });

  it("цената я дава екипът, а 12 % са от 5-ата затворена сделка (Ивайло, 27.12.2026)", () => {
    const t = [...STAPKI, ...POLUCHAVASH].map((x) => `${x.zaglavie} ${x.tekst}`).concat(VAPROSI.map((q) => `${q.v} ${q.o}`)).join("\n");
    expect(t).not.toMatch(/платена сделка|вдигаш|комисиона(та)?(?![а-я])/i);
    expect(t).toContain("5-ата ти затворена сделка");
    expect(VAPROSI.find((q) => q.v.includes("определям цената"))?.o).toMatch(/от 2 500 € без ДДС.*екипът в офертата/);
  });
});

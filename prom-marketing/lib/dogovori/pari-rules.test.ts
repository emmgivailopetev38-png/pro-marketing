import { describe, expect, it } from "vitest";
import { SHEMI, chisloDumi, otKraina, otNeto, pariCenta, pariDogovor, proporcionalno, razdeliSuma, sDumi, vCentove } from "./pari-rules";

const s = (x: string) => x.replace(/\u00a0/g, " ");

describe("суми", () => {
  it("чете от формата и от базата", () => {
    expect([vCentove(1500.5), vCentove("1 500,50"), vCentove("1500.50"), vCentove("3900"), vCentove(0.29)]).toEqual([150050, 150050, 150050, 390000, 29]);
    for (const x of [-1, NaN, Infinity, "", "-5", "1,5,0", "12.345", "abc", 1.005, null, undefined]) expect(vCentove(x)).toBeNull();
  });
  it("винаги с два знака", () => {
    expect(s(pariDogovor(1500))).toBe("1 500,00 €");
    expect(s(pariCenta(123456789))).toBe("1 234 567,89 €");
    expect(s(pariCenta(5))).toBe("0,05 €");
    expect(() => pariDogovor("x")).toThrow();
  });
});

describe("ДДС", () => {
  it("до цент", () => {
    expect(otNeto(250000, "bg", 20)).toEqual({ neto: 250000, dds: 50000, kraina: 300000 });
    expect(otNeto(33333, "bg", 20)).toEqual({ neto: 33333, dds: 6667, kraina: 40000 });
    expect(otNeto(250000, "obratno", 20).kraina).toBe(250000);
    expect(otNeto(250000, "izvan", 20).dds).toBe(0);
    expect(otKraina(390000, 20)).toEqual({ neto: 325000, dds: 65000, kraina: 390000 });
  });
  it("вноските се събират точно, всеки ред е без ДДС + ДДС = общо", () => {
    for (const neto of [150001, 390000, 333333, 100, 1])
      for (const { vnoski } of Object.values(SHEMI)) {
        const c = otNeto(neto, "bg", 20);
        const r = razdeliSuma(c, vnoski);
        expect(r).toHaveLength(vnoski);
        for (const k of ["neto", "dds", "kraina"] as const) expect(r.reduce((a, x) => a + x[k], 0)).toBe(c[k]);
        for (const x of r) expect(x.neto + x.dds).toBe(x.kraina);
      }
  });
});

it("пропорционално връщане: 3 900 € за 120 дни, отказ на 10-ия", () => {
  expect(proporcionalno(390000, 390000, 10, 120)).toEqual({ dalzhimo: 32500, vrashta: 357500 });
  expect(proporcionalno(100000, 390000, 60, 120)).toEqual({ dalzhimo: 195000, vrashta: 0 });
  expect(proporcionalno(390000, 390000, -3, 120).dalzhimo).toBe(0);
  expect(proporcionalno(390000, 390000, 500, 120)).toEqual({ dalzhimo: 390000, vrashta: 0 });
});

describe("словом", () => {
  it.each([
    [0, "нула евро"],
    [1, "едно евро"],
    [2, "две евро"],
    [12, "дванадесет евро"],
    [21, "двадесет и едно евро"],
    [100, "сто евро"],
    [115, "сто и петнадесет евро"],
    [999, "деветстотин деветдесет и девет евро"],
    [1000, "хиляда евро"],
    [1020, "хиляда и двадесет евро"],
    [1120, "хиляда сто и двадесет евро"],
    [1500, "хиляда и петстотин евро"],
    [2100, "две хиляди и сто евро"],
    [3900, "три хиляди и деветстотин евро"],
    [21000, "двадесет и една хиляди евро"],
    [1_200_000, "един милион и двеста хиляди евро"],
    [2_000_001, "два милиона и едно евро"],
    ["12345,67", "дванадесет хиляди триста четиридесет и пет евро и шестдесет и седем цента"],
    [1.01, "едно евро и един цент"],
    [0.02, "нула евро и два цента"],
  ])("%s", (n, t) => expect(sDumi(n)).toBe(t));
  it("извън обхвата гърми, не лъже", () => {
    expect(() => chisloDumi(1e9)).toThrow();
    expect(() => chisloDumi(1.5)).toThrow();
  });
});

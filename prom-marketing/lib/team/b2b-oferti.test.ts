import { describe, expect, it } from "vitest";
import {
  B2B_DOPALNITELNI,
  B2B_OBUCHENIE,
  B2B_PAKETI,
  B2B_PRAVILA_CENA,
  B2B_STATUS,
  b2bTablicaHtml,
  b2bZaAsistenta,
  chislo,
  sDds,
} from "./b2b-oferti";

/**
 * Таблицата от 09-предложени-B2B-цени-чернова.md (версия 2): без ДДС → с ДДС.
 * 24.12.2026: с новите минимуми (2 500 € еднократно, маркетинг 1 800 €/мес).
 */
const OT_IZTOCHNIKA: [number, number][] = [
  [2500, 3000], [1800, 2160], [290, 348], [3900, 4680], [150, 180], [390, 468], [5900, 7080], [2240, 2688],
  [190, 228], [490, 588], [4900, 5880], [7900, 9480], [30, 36],
  [2790, 3348], [3390, 4068], [6900, 8280], [8900, 10680], [10150, 12180],
];

describe("B2B оферти · версия 2", () => {
  it("с ДДС съвпада с таблицата цифра по цифра", () => {
    for (const [bez, s] of OT_IZTOCHNIKA) expect(sDds(bez)).toBe(s);
  });

  it("основните пакети са 2 500 / 2 500 / 3 900 / 5 900", () => {
    expect(B2B_PAKETI.map((p) => p.once)).toEqual([2500, 2500, 3900, 5900]);
    expect(B2B_PAKETI.map((p) => p.monthly)).toEqual([[1800], [290], [150, 390], [2240]]);
    expect(B2B_PAKETI.filter((p) => p.biggest).map((p) => p.kod)).toEqual(["B2B-V"]);
  });

  it("остава само пилотът като даунсел, другите бяха под минимума", () => {
    expect(B2B_PAKETI.map((p) => p.downsells.map((d) => d.kod))).toEqual([
      [],
      [],
      ["B2B-Sd1"],
      [],
    ]);
  });

  it("нищо еднократно не е под 2 500 € без ДДС", () => {
    const ednokratni = [
      ...B2B_PAKETI.map((p) => p.once),
      ...B2B_PAKETI.flatMap((p) => p.downsells.map((d) => d.once)),
      ...B2B_DOPALNITELNI.map((d) => d.once),
      ...B2B_OBUCHENIE.flatMap((r) => r.ceni),
    ].filter((n): n is number => n !== null);
    expect(Math.min(...ednokratni)).toBe(2500);
  });

  it("маркетингът е 2 500 € инсталация и 1 800 €/мес", () => {
    const k = B2B_PAKETI.find((p) => p.kod === "B2B-K")!;
    expect(k.once).toBe(2500);
    expect(k.monthly).toEqual([1800]);
  });

  it("„Всичко заедно“ се събира от трите пакета", () => {
    const [k, r, s, v] = B2B_PAKETI;
    expect(k.once + r.once + s.once).toBe(8900);
    expect(v.onceNote).toBe("вместо 8 900 € поотделно");
    expect(v.monthly).toEqual([k.monthly[0] + r.monthly[0] + s.monthly[0]]);
  });

  it("допълнителни и обучение", () => {
    expect(B2B_DOPALNITELNI).toHaveLength(6);
    expect(B2B_OBUCHENIE.map((r) => r.ceni)).toEqual([
      [2500, 2500, 2500, 2500],
      [2500, 2500, 2790, 3390],
      [4900, 6900, 8900, 10150],
    ]);
    expect(B2B_OBUCHENIE.map((r) => r.naChovek)).toEqual([80, 120, 250]);
    expect(B2B_PRAVILA_CENA).toHaveLength(5);
  });

  it("числата са с интервал на хилядите", () => {
    expect(chislo(1990)).toBe("1 990");
    expect(chislo(490)).toBe("490");
    expect(chislo(12180)).toBe("12 180");
  });

  it("нищо за вътрешните пари в текстовете за екипа", () => {
    const all = [B2B_STATUS, b2bTablicaHtml(), b2bZaAsistenta(), JSON.stringify(B2B_PAKETI), JSON.stringify(B2B_DOPALNITELNI)].join("\n");
    expect(all).not.toMatch(/%|комисион|вноска|RevStream|остава за нас/i);
  });
});

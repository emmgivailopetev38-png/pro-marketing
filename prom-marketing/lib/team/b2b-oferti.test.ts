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

/** Таблицата от 09-предложени-B2B-цени-чернова.md (версия 2): без ДДС → с ДДС. */
const OT_IZTOCHNIKA: [number, number][] = [
  [1990, 2388], [490, 588], [290, 348], [3900, 4680], [150, 180], [390, 468], [5900, 7080], [690, 828],
  [350, 420], [990, 1188], [190, 228], [1490, 1788], [890, 1068],
  [4900, 5880], [7900, 9480], [1500, 1800], [30, 36],
  [1290, 1548], [1590, 1908], [1690, 2028], [2290, 2748], [2790, 3348], [3390, 4068], [6900, 8280], [8900, 10680], [10150, 12180],
];

describe("B2B оферти · версия 2", () => {
  it("с ДДС съвпада с таблицата цифра по цифра", () => {
    for (const [bez, s] of OT_IZTOCHNIKA) expect(sDds(bez)).toBe(s);
  });

  it("основните пакети са 1 990 / 1 990 / 3 900 / 5 900", () => {
    expect(B2B_PAKETI.map((p) => p.once)).toEqual([1990, 1990, 3900, 5900]);
    expect(B2B_PAKETI.map((p) => p.monthly)).toEqual([[490], [290], [150, 390], [690]]);
    expect(B2B_PAKETI.filter((p) => p.biggest).map((p) => p.kod)).toEqual(["B2B-V"]);
  });

  it("даунселите са по 2 на първите три пакета", () => {
    expect(B2B_PAKETI.map((p) => p.downsells.map((d) => d.kod))).toEqual([
      ["B2B-Kd1", "B2B-Kd2"],
      ["B2B-Rd1", "B2B-Rd2"],
      ["B2B-Sd1", "B2B-Sd2"],
      [],
    ]);
  });

  it("допълнителни и обучение", () => {
    expect(B2B_DOPALNITELNI).toHaveLength(6);
    expect(B2B_OBUCHENIE.map((r) => r.ceni)).toEqual([
      [990, 1290, 1590, 1990],
      [1690, 2290, 2790, 3390],
      [4900, 6900, 8900, 10150],
    ]);
    expect(B2B_OBUCHENIE.map((r) => r.naChovek)).toEqual([80, 120, 250]);
    expect(B2B_PRAVILA_CENA).toHaveLength(4);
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

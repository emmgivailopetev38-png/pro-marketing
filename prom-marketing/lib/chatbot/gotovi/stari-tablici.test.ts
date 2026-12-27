// @vitest-environment node
import { describe, expect, it } from "vitest";
import { BAZA } from "./baza";
import { chat } from "./index";
import { stariTablici, zaetoOt } from "./stari-tablici";
import { KLUCH_NERAZBRAN } from "./tipove";

const T = stariTablici();

describe("старите таблици от baza.test.ts", () => {
  // Броят на 27.12.2026. Редове в baza.test.ts се добавят, но не се махат, затова е долна граница.
  it.each([
    ["ochakvano", 992],
    ["po", 498],
    ["neE", 80],
    ["vsePak", 17],
    ["izvan", 50],
  ] as const)("%s: поне %i", (ime, broi) => expect(T[ime].length).toBeGreaterThanOrEqual(broi));

  it("изреченията са без повторения и непразни", () => {
    expect(new Set(T.ochakvano.map(([t]) => t)).size).toBe(T.ochakvano.length);
    expect(T.ochakvano.filter(([t, k]) => !t || k.length === 0)).toEqual([]);
  });

  it("всеки очакван ключ е от базата или „не разбрах“", () => {
    const kl = new Set([KLUCH_NERAZBRAN, ...BAZA.namereniya.map((n) => n.kluch)]);
    const chuzhdi = [...T.ochakvano.flatMap(([, k]) => k), ...[...T.po, ...T.neE, ...T.vsePak].map(([, k]) => k)].filter((k) => !kl.has(k));
    expect(chuzhdi).toEqual([]);
  });

  it("прочетеното отговаря на двигателя, все едно е пуснат baza.test.ts", () => {
    expect(T.ochakvano.filter(([tekst, k]) => !k.includes(chat.otgovori({ tekst }).namerenie))).toEqual([]);
  }, 30_000);
});

describe("zaetoOt", () => {
  it("казва кой печели днес и в коя таблица е изречението", () => {
    expect(zaetoOt(["работно време", "нямам време", "разкажи виц"], chat.podgotveni)).toMatchObject([
      { tekst: "работно време", pobeditel: "kontakt", vTablica: "PO_NAMERENIE" },
      { tekst: "нямам време", pobeditel: "polza", vTablica: "PROBA" },
      { tekst: "разкажи виц", pobeditel: null, tochki: 0, vTablica: "IZVAN" },
    ]);
  });

  it("познава изречението и на шльокавица, а свободното е без таблица", () => {
    expect(zaetoOt(["Rabotno vreme?"], chat.podgotveni)[0].vTablica).toBe("PO_NAMERENIE");
    expect(zaetoOt(["фактурата с ддс ли е при вас"], chat.podgotveni)[0].vTablica).toBeNull();
  });
});

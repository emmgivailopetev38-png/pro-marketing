import { describe, expect, it } from "vitest";
import { broiArtikuli, data, dobavi, evro, naiGolyama, noshtuvki, proveriZala, redove, staiZa, suma } from "./smetki";
import { MASAZHI, MENU, NOVA_GODINA } from "./sait-danni";

describe("количката на „Лаута“", () => {
  it("таратор + мусака + хляб = 9,30 €", () => {
    let k = {};
    k = dobavi(k, "tarator", 1);
    k = dobavi(k, "musaka", 1);
    k = dobavi(k, "hlyab", 1);
    expect(suma(k)).toBe(930);
    expect(evro(suma(k))).toBe("9,30 €");
  });

  it("брои еднаквите ястия и маха при 0", () => {
    let k = dobavi({}, "pastarva", 2);
    k = dobavi(k, "tikvichki", 1);
    expect(suma(k)).toBe(750 * 2 + 299);
    expect(evro(suma(k))).toBe("17,99 €");
    expect(broiArtikuli(k)).toBe(3);
    k = dobavi(k, "tikvichki", -1);
    expect(redove(k).map((r) => r.yastie.id)).toEqual(["pastarva"]);
    expect(dobavi({}, "musaka", -1)).toEqual({});
  });

  it("цените са точно от обедното меню", () => {
    const c = Object.fromEntries(MENU.map((y) => [y.id, y.centa]));
    expect(c).toMatchObject({ tarator: 230, "tarator-halba": 280, gracka: 390, "rozov-domat": 490, hlyab: 150, musaka: 550, kambala: 690, pastarva: 750, tikvichki: 299 });
    expect(MENU).toHaveLength(17);
  });
});

describe("залите", () => {
  it("90 гости на киносалон в Пълдин не се събират и няма друга зала", () => {
    const p = proveriZala("puldin", "kino", 90);
    expect(p.ok).toBe(false);
    expect(p.kapacitet).toBe(80);
    if (!p.ok) expect(p.alternativi).toEqual([]);
    expect(naiGolyama()).toMatchObject({ zala: "puldin", podredba: "kino", kapacitet: 80 });
  });

  it("45 на киносалон в Пълдин се събират", () => {
    expect(proveriZala("puldin", "kino", 45)).toEqual({ ok: true, kapacitet: 80 });
  });

  it("40 в П-образно предлага киносалон", () => {
    const p = proveriZala("puldin", "p", 40);
    expect(p.ok).toBe(false);
    if (!p.ok) expect(p.alternativi[0]).toMatchObject({ zala: "ulpia", podredba: "kino", kapacitet: 40 });
  });
});

describe("стаите и масажите", () => {
  it("нощувки и стаи по брой гости", () => {
    expect(noshtuvki("2027-02-20", "2027-02-22")).toBe(2);
    expect(staiZa(4).map((s) => s.id)).toEqual(["junior"]);
    expect(staiZa(2)).toHaveLength(3);
    expect(data("2026-12-18")).toBe("18.12.2026");
  });

  it("новогодишните и масажните цени", () => {
    expect(NOVA_GODINA.ceni.map((c) => evro(c.centa))).toEqual(["696,00 €", "717,00 €"]);
    expect(MASAZHI.find((m) => m.id === "butikov")?.centa).toBe(5800);
    expect(evro(252000)).toBe("2 520,00 €");
  });
});

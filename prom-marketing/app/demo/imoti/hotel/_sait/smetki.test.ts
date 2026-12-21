import { describe, expect, it } from "vitest";
import { broiArtikuli, data, dobavi, evro, naiGolyama, noshtuvki, proveriZala, redove, staiZa, suma } from "./smetki";
import { MASAZHI, MENU, NOVA_GODINA } from "./sait-danni";

describe("количката на ресторанта", () => {
  it("таратор + мусака + хляб = 10,00 €", () => {
    let k = {};
    k = dobavi(k, "tarator", 1);
    k = dobavi(k, "musaka", 1);
    k = dobavi(k, "hlyab", 1);
    expect(suma(k)).toBe(1000);
    expect(evro(suma(k))).toBe("10,00 €");
  });

  it("брои еднаквите ястия и маха при 0", () => {
    let k = dobavi({}, "kambala", 2);
    k = dobavi(k, "tikvichki", 1);
    expect(suma(k)).toBe(720 * 2 + 320);
    expect(evro(suma(k))).toBe("17,60 €");
    expect(broiArtikuli(k)).toBe(3);
    k = dobavi(k, "tikvichki", -1);
    expect(redove(k).map((r) => r.yastie.id)).toEqual(["kambala"]);
    expect(dobavi({}, "musaka", -1)).toEqual({});
  });

  it("цените са точно от примерното меню", () => {
    const c = Object.fromEntries(MENU.map((y) => [y.id, y.centa]));
    expect(c).toMatchObject({ tarator: 250, gracka: 420, "rozov-domat": 450, hlyab: 160, musaka: 590, kambala: 720, tikvichki: 320 });
    expect(MENU).toHaveLength(14);
  });
});

describe("залите", () => {
  it("110 гости на киносалон в Европа не се събират и няма друга зала", () => {
    const p = proveriZala("evropa", "kino", 110);
    expect(p.ok).toBe(false);
    expect(p.kapacitet).toBe(96);
    if (!p.ok) expect(p.alternativi).toEqual([]);
    expect(naiGolyama()).toMatchObject({ zala: "evropa", podredba: "kino", kapacitet: 96 });
  });

  it("45 на киносалон в Европа се събират", () => {
    expect(proveriZala("evropa", "kino", 45)).toEqual({ ok: true, kapacitet: 96 });
  });

  it("45 в П-образно предлага и киносалона в Балкан", () => {
    const p = proveriZala("evropa", "p", 45);
    expect(p.ok).toBe(false);
    if (!p.ok) expect(p.alternativi).toContainEqual(expect.objectContaining({ zala: "balkan", podredba: "kino", kapacitet: 48 }));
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
    expect(NOVA_GODINA.ceni.map((c) => evro(c.centa))).toEqual(["640,00 €", "690,00 €"]);
    expect(MASAZHI.find((m) => m.id === "kamani")?.centa).toBe(5500);
    expect(evro(252000)).toBe("2 520,00 €");
  });
});

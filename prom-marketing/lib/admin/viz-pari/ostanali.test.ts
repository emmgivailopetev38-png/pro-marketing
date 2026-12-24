import { describe, expect, it } from "vitest";
import { NBSP } from "@/lib/viz/format";
import { srokove } from "./finansirane";
import { afiliatiKlasaciya, gpsPark, komisionniPoHora } from "./ostanali";

const bez = (s: string) => s.replaceAll(NBSP, " ");

describe("srokove", () => {
  type P = Parameters<typeof srokove>[0][number];
  const p = (key: string, deadline: string | null, x: Partial<P> = {}) => ({ id: key, key, name: `Програма ${key}`, category: "eu", status: "open", open_date: "2026-11-01", deadline, for_us: false, priority: 1, matches: { total: 0 }, ...x }) as unknown as P;
  const DNES = "2026-12-24";
  it("брои тези до 30 дни; миналите и затворените не влизат", () => {
    const d = srokove([p("a", "2027-01-10"), p("b", "2027-01-23"), p("c", "2027-01-24"), p("d", "2026-12-23"), p("e", "2027-02-01", { status: "closed" }), p("f", null)], DNES);
    expect(bez(d.zaglavie)).toBe("2 програми затварят до 30 дни");
    expect(d.lenti.map((l) => l.href)).toEqual(["#a", "#b", "#c"]);
    expect(bez(d.pod)).toContain("Още 1 програма е без краен срок");
    expect(d.ot).toBe("2026-11-24");
  });
  it("най-много 10 ленти и казва колко са всички", () => {
    const d = srokove(Array.from({ length: 14 }, (_, i) => p(`x${i}`, `2027-06-${String(i + 1).padStart(2, "0")}`)), DNES);
    expect(d.lenti).toHaveLength(10);
    expect(d.pod).toContain("първите 10 от 14");
    expect(d.tablica.redove).toHaveLength(14);
    expect(bez(d.zaglavie)).toMatch(/^Най-близкият срок е /);
  });
  it("далечен срок не разпъва оста над 10 месеца; празно", () => {
    expect(srokove([p("a", "2030-01-01")], DNES).do).toBe("2027-10-20");
    expect(srokove([], DNES)).toMatchObject({ lenti: [], zaglavie: "Няма програма с бъдещ срок" });
  });
});

describe("gpsPark", () => {
  const u = (contact_id: string | null, status: string, monthly_fee: number | null) => ({ contact_id, status, monthly_fee, contact_name: contact_id ? `К${contact_id}` : null }) as Parameters<typeof gpsPark>[0][number];
  it("само активните; таксата е числото на страницата", () => {
    const d = gpsPark([u("a", "active", 10), u("a", "active", null), u("b", "active", 12.5), u(null, "active", 5), u("a", "removed", 99)], 40);
    expect(d).toMatchObject({ aktivni: 4, taksa: 27.5 });
    expect(bez(d.zaglavie)).toBe("4 активни устройства при 2 клиента, 27,50 € на месец");
    expect(d.lenti.reduce((s, l) => s + l.stoinost, 0)).toBe(4);
    expect(bez(d.pod)).toContain("GPS абонаментите за 40 € са отделно");
    expect(bez(d.pod)).toContain("1 активно устройство е без записана такса");
  });
  it("празно", () => expect(gpsPark([], 0)).toMatchObject({ aktivni: 0, lenti: [] }));
});

describe("komisionniPoHora", () => {
  const h = (id: string, due: number, approved: number, paid: number) => ({ id, name: `Ч${id}`, totals: { due, approved, paid } });
  it("дължимото извън активния екип не се губи", () => {
    const d = komisionniPoHora([h("1", 200, 100, 50), h("2", 0, 0, 0), h("3", 0, 0, 400)], { due: 350, approved: 100, paid: 450 });
    expect(d.chaka).toBe(450);
    expect(d.lenti.map((l) => [l.ime, l.stoinost])).toEqual([["Ч1", 300], ["Извън активния екип", 150], ["Ч3", 0]]);
    expect(bez(d.zaglavie)).toBe("450 € комисионни чакат плащане на 2 души");
  });
  it("всичко платено; празно", () => {
    expect(komisionniPoHora([h("1", 0, 0, 10)], { due: 0, approved: 0, paid: 10 }).zaglavie).toBe("Всички комисионни са платени");
    expect(komisionniPoHora([], { due: 0, approved: 0, paid: 0 })).toMatchObject({ lenti: [], chaka: 0 });
  });
});

describe("afiliatiKlasaciya", () => {
  it("реди по препоръчани", () => {
    const d = afiliatiKlasaciya([{ id: "1", ime: "А", zapisani: 1, zatvoreni: 1, zaIzplashtane: 90 }, { id: "2", ime: "Б", zapisani: 4, zatvoreni: 0, zaIzplashtane: 0 }]);
    expect(bez(d.zaglavie)).toBe("5 препоръчани клиента от 2 афилиейта, 1 затворен");
    expect(d.lenti.map((l) => l.href)).toEqual(["#afiliat-2", "#afiliat-1"]);
    expect(bez(d.pod)).toContain("За изплащане общо: 90 €");
  });
  it("без препоръки и празно", () => {
    expect(bez(afiliatiKlasaciya([{ id: "1", ime: "А", zapisani: 0, zatvoreni: 0, zaIzplashtane: 0 }]).zaglavie)).toBe("1 афилиейт, още без препоръчан клиент");
    expect(afiliatiKlasaciya([]).lenti).toEqual([]);
  });
});

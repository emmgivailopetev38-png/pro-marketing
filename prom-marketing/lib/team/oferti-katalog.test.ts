import { describe, expect, it } from "vitest";
import { DOWNSELL, LADDER_FLOW } from "@/components/admin/skript/pricing-data";
import { round2, tbiMonthly, tbiSchemeFor } from "@/lib/tbi";
import {
  DONE_FOR_YOU,
  OBUCHENIE,
  PODDRAZHKA,
  PODDRAZHKA_PRAVILA,
  PRODAZHBA_PRAVILA,
  poddrazhkaCena,
  poddrazhkaZaAsistenta,
} from "./oferti-katalog";

/** Първото число в цената: „от 2 500 € внедряване“ → 2500. */
const parvoChislo = (price: string): number | null => {
  const m = price.match(/\d[\d\s]*/);
  return m ? Number(m[0].replace(/\s/g, "")) : null;
};

describe("Минималните цени · 24.12.2026", () => {
  const obuchenie = (id: string) => OBUCHENIE.find((o) => o.id === id)!;
  const usluga = (id: string) => DONE_FOR_YOU.find((o) => o.id === id)!;

  it("Ниво 0 е 2 500 € навсякъде, „Пари с AI“ остава 3 900 €", () => {
    expect(obuchenie("nivo-0").price).toBe("2 500 €");
    expect(DOWNSELL.price).toBe("2 500 €");
    expect(LADDER_FLOW.find((s) => s.label === "Ниво 0")?.sub).toBe("2 500 €");
    expect(obuchenie("pari-s-ai").price).toBe("3 900 €");
  });

  it("вноската на Ниво 0 е по формулата на TBI: 12 × 229 €, общо 2 749 €", () => {
    const vnoska = round2(tbiMonthly(2500, 12, tbiSchemeFor(2500, 12).apr));
    expect(Math.round(vnoska)).toBe(229);
    expect(Math.round(vnoska * 12)).toBe(2749);
    expect(obuchenie("nivo-0").tbi).toBe("12 × 229 €/мес");
    expect(DOWNSELL.priceNote).toContain("12 × 229 € (общо 2 749 €)");
  });

  it("нищо еднократно за фирми не е под 2 500 €", () => {
    const ednokratni = DONE_FOR_YOU.filter((o) => !o.price.includes("/мес"));
    expect(ednokratni.length).toBeGreaterThan(0);
    for (const o of ednokratni) expect(parvoChislo(o.price), o.id).toBeGreaterThanOrEqual(2500);
  });

  it("маркетингът е 1 800 €/мес и 2 500 € инсталация, без ДДС", () => {
    const m = usluga("marketing");
    expect(m.price).toBe("1 800 €/мес");
    expect(m.after).toContain("2 500 € инсталация");
    expect(m.vat).toBe("без ДДС");
    expect(usluga("marketing-instalacia").price).toBe("2 500 €");
  });

  it("правилото за минимума е при правилата на продажбата", () => {
    const p = PRODAZHBA_PRAVILA.find((r) => r.startsWith("Минимумът"));
    expect(p).toContain("2 500 € без ДДС");
    expect(p).toContain("1 800 € на месец");
    expect(p).toContain("3 900 €");
  });
});

describe("Поддръжка след изработката · 23.12.2026", () => {
  it("двете нива са 200 и 300 € на месец без ДДС", () => {
    expect(PODDRAZHKA.map((n) => n.monthly)).toEqual([200, 300]);
    expect(PODDRAZHKA.map(poddrazhkaCena)).toEqual(["200 € (240 с ДДС)", "300 € (360 с ДДС)"]);
  });

  it("по-високото носи пакета киберсигурност и с него се води", () => {
    const [osnovna, visoka] = PODDRAZHKA;
    expect(osnovna.what.join(" ")).toMatch(/моделите/);
    expect(osnovna.what.join(" ")).toMatch(/процесите/);
    expect(visoka.what.join(" ")).toMatch(/киберсигурност/);
    expect(PODDRAZHKA.filter((n) => n.star).map((n) => n.id)).toEqual(["kibersigurnost"]);
  });

  it("асистентът знае същите числа и правилата", () => {
    const t = poddrazhkaZaAsistenta();
    expect(t).toContain("200 € (240 с ДДС)");
    expect(t).toContain("300 € (360 с ДДС)");
    for (const r of PODDRAZHKA_PRAVILA) expect(t).toContain(r);
  });

  it("нищо за вътрешните пари", () => {
    expect([poddrazhkaZaAsistenta(), JSON.stringify(PODDRAZHKA)].join("\n")).not.toMatch(/%|комисион|RevStream|остава за нас/i);
  });
});

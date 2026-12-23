import { describe, expect, it } from "vitest";
import { PODDRAZHKA, PODDRAZHKA_PRAVILA, poddrazhkaCena, poddrazhkaZaAsistenta } from "./oferti-katalog";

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

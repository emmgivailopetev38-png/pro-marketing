import { describe, expect, it } from "vitest";
import { istoriaNadpis, istoriaZaEkrana } from "./liidove-istoria-rules";

describe("историята на реда в „Всички лийдове“ (зарежда се при отваряне)", () => {
  it("датата се форматира, празният разказ става null", () => {
    const r = istoriaZaEkrana(
      [
        { at: "2026-12-15T10:00:00Z", title: "📞 Не вдигна", by: "Сезер" },
        { at: "2026-12-14T09:00:00Z", title: "📞 Говорихме", by: null, story: "  " },
        { at: "2026-12-13T09:00:00Z", title: "📅 Среща", by: "Рей", story: "Иска оферта" },
      ],
      (iso) => `Д:${iso.slice(0, 10)}`
    );
    expect(r).toEqual([
      { koga: "Д:2026-12-15", by: "Сезер", title: "📞 Не вдигна", story: null },
      { koga: "Д:2026-12-14", by: null, title: "📞 Говорихме", story: null },
      { koga: "Д:2026-12-13", by: "Рей", title: "📅 Среща", story: "Иска оферта" },
    ]);
  });

  it("надписът казва броя и колко са с разказ", () => {
    expect(istoriaNadpis(5, 2)).toBe("история · 5 · 📝 2 с разказ");
    expect(istoriaNadpis(3, 0)).toBe("история · 3");
  });
});

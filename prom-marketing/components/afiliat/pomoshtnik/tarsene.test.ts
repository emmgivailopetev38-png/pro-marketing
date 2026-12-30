import { describe, expect, it } from "vitest";
import { pomoshtnik } from "@/lib/afiliat/pomoshtnik";
import { TEMI } from "@/lib/afiliat/pomoshtnik/temi";
import { tarsi } from "./tarsene";

const imena = (t: string) => tarsi(t, pomoshtnik).map((x) => x.kluch);

describe("„Всички теми“ върху истинската база", () => {
  it("в списъка е всяка тема освен любезностите и двете помощни", () => {
    const vSpisaka = new Set(pomoshtnik.vsichkiTemi.flatMap((g) => g.temi.map((t) => t.kluch)));
    expect(TEMI.filter((t) => !vSpisaka.has(t.kluch)).map((t) => t.kluch).sort()).toEqual(["blagodarya", "da", "dovizhdane", "drugo", "kak-si", "ne", "reshava-ivailo", "zdravei"]);
  });

  it("всяка тема се намира по името си", () => {
    for (const g of pomoshtnik.vsichkiTemi) for (const t of g.temi) expect(imena(t.etiket), t.etiket).toContain(t.kluch);
  }, 20_000); // стотици търсения: сам е около 3 s, а с всички тестове наведнъж минава 5-те по подразбиране

  it("намира по част от дума, на шльокавица и по смисъл", () => {
    expect(imena("хотел")).toContain("bransh-hoteli");
    expect(imena("plashtane")).toContain("plashtane-klient");
    expect(imena("")).toEqual([]);
    expect(imena("космонавт")).toEqual([]);
  });
});

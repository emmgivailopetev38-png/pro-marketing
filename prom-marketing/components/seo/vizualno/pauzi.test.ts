import { describe, expect, it } from "vitest";
import { GUIDES } from "@/lib/seo/guides";
import { mestaZaKarti, visokaTablica } from "./pauzi";
import { viziiZa } from "./vizii";

const p = (n: number) => ({ type: "p" as const, text: "а".repeat(n) });

describe("картите в дългия текст", () => {
  it("кратък раздел не получава карта, дълъг получава", () => {
    const krat = { sections: [{ id: "a", h2: "A", blocks: [p(300)] }] };
    expect(mestaZaKarti(krat, { a: "chat" }, 3)).toEqual({});
    const dalag = { sections: [{ id: "a", h2: "A", blocks: [p(250), p(250), p(250), p(250), p(250), p(250)] }] };
    expect(mestaZaKarti(dalag, { a: "chat" }, 3)).toEqual({ a: [3] });
  });

  it("не дели подзаглавие от текста му и изречение с двоеточие от списъка", () => {
    for (const g of GUIDES) {
      const m = mestaZaKarti(g, viziiZa(g), 9);
      for (const s of g.sections)
        for (const i of m[s.id] ?? []) {
          const pred = s.blocks[i - 1];
          expect(pred.type, `${g.slug}#${s.id}`).not.toBe("h3");
          if (pred.type === "p") expect(pred.text.trim().endsWith(":"), `${g.slug}#${s.id}`).toBe(false);
        }
    }
  });

  it("само висока таблица без графика получава карта след себе си", () => {
    const red = (n: number) => ["а".repeat(20), "б".repeat(n), "в".repeat(n)];
    const tab = (rows: string[][]) => ({ type: "table" as const, head: ["А", "Б", "В"], rows });
    expect(visokaTablica(tab([red(40), red(40)]))).toBe(false);
    expect(visokaTablica(tab(Array.from({ length: 7 }, () => red(100))))).toBe(true);
    expect(visokaTablica(p(5000))).toBe(false);
  });

  it("спазва тавана за брой карти", () => {
    for (const g of GUIDES) {
      const n = Object.values(mestaZaKarti(g, viziiZa(g), 3)).flat().length;
      expect(n, g.slug).toBeLessThanOrEqual(3);
    }
  });
});

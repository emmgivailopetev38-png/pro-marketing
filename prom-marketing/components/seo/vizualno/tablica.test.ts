import { describe, expect, it } from "vitest";
import { GUIDES } from "@/lib/seo/guides";
import { chislovaKolona, razchetiKletka } from "./tablica";

describe("графика над таблица", () => {
  it("чете число, диапазон и единица", () => {
    expect(razchetiKletka("87,70 %")).toEqual({ stoinost: 87.7, edinica: "%" });
    expect(razchetiKletka("35 – 45 %")).toEqual({ ot: 35, stoinost: 45, edinica: "%" });
    expect(razchetiKletka("1 до 2 седмици")).toEqual({ ot: 1, stoinost: 2, edinica: "седмици" });
    expect(razchetiKletka("1 560 € / година")).toEqual({ stoinost: 1560, edinica: "€ / година" });
  });

  it("клетка с уговорка или отворен край не е число за чертане", () => {
    expect(razchetiKletka("600 – 1 200 € (при 20 % от тях реални клиенти)")).toBeNull();
    expect(razchetiKletka("150 +")).toBeNull();
    expect(razchetiKletka("5–10 минути на обекта")).toBeNull();
    expect(razchetiKletka("2 август 2026")).toBeNull();
    expect(razchetiKletka("Веднага")).toBeNull();
  });

  it("иска точно една числова колона с една и съща единица", () => {
    const ok = chislovaKolona(["Вид", "Дял"], [["а", "10 %"], ["б", "20 – 30 %"]]);
    expect(ok).toEqual({
      kolona: 1,
      edinica: "%",
      redove: [
        { etiket: "а", stoinost: 10 },
        { etiket: "б", ot: 20, stoinost: 30 },
      ],
    });
    // различни единици
    expect(chislovaKolona(["Вид", "Срок"], [["а", "7 – 10 дни"], ["б", "3 – 5 седмици"]])).toBeNull();
    // две числови колони
    expect(chislovaKolona(["Вид", "Веднъж", "Месечно"], [["а", "10 €", "2 €"], ["б", "20 €", "3 €"]])).toBeNull();
    // ред без число
    expect(chislovaKolona(["Вид", "Дял"], [["а", "10 %"], ["б", "няма"]])).toBeNull();
  });

  it("днес в ръководствата графика получават само очакваните таблици", () => {
    const s = GUIDES.flatMap((g) =>
      g.sections.flatMap((x) =>
        x.blocks.flatMap((b) => (b.type === "table" && chislovaKolona(b.head, b.rows) ? [`${g.slug}#${x.id}`] : [])),
      ),
    );
    expect(s).toEqual(expect.arrayContaining(["ai-za-advokatska-kantora#kakvo-polzvat-advokatite"]));
    expect(s).not.toContain("ai-za-avtoservice#smetkata");
  });
});

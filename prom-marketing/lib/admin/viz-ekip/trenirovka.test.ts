import { describe, expect, it } from "vitest";
import { ovladyano, sesii } from "./trenirovka";
import { klasatsia } from "./igra";

describe("тренировка", () => {
  it("общият дял е по брой карти, не по теми", () => {
    const d = ovladyano([
      { total: 30, mastery: 100 },
      { total: 10, mastery: 0 },
      { total: 0, mastery: 0 },
    ]);
    expect([d.tochni, d.obshto, d.dyal, d.celiTemi, d.temi]).toEqual([30, 40, 75, 1, 2]);
    expect(d.prazno).toBeNull();
    expect(ovladyano([])).toMatchObject({ dyal: 0, zaglavie: "Още няма карти за учене" });
    expect(ovladyano([{ total: 0, mastery: 0 }]).prazno).not.toBeNull();
  });
  it("сесиите са от най-старата към новата, без празните", () => {
    const h = (created_at: string, answers: number, correct: number) => ({ created_at, answers, correct, percent: answers ? Math.round((correct * 100) / answers) : 0 });
    const d = sesii([h("2026-12-23", 4, 4), h("2026-12-22", 0, 0), h("2026-12-20", 6, 3)]);
    expect(d.stalbove.map((s) => s.stoinosti[0])).toEqual([50, 100]);
    expect(d.zaglavie).toContain("Последните 2 тренировки");
    expect(d.zaglavie).toContain("70");
    expect(sesii([]).prazno).not.toBeNull();
  });
});

describe("кандидати", () => {
  const k = (id: string, avg: number | null, m = 1) => ({ id, display_name: id, progress: { avg_score: avg, best_score: avg, missions_completed: m } });
  it("топ 5 по среден резултат; без резултат не влизат", () => {
    const d = klasatsia([k("a", 10), k("b", 90), k("c", null), k("d", 50), k("e", 60), k("f", 70), k("g", 80)]);
    expect(d.lenti.map((l) => l.ime)).toEqual(["b", "g", "f", "e", "d"]);
    expect(d.bezRezultat).toBe(1);
    expect(d.tablica.redove).toHaveLength(6);
  });
  it("празно", () => {
    expect(klasatsia([]).prazno).not.toBeNull();
    expect(klasatsia([{ id: "x", display_name: null, progress: null }]).prazno).not.toBeNull();
  });
});

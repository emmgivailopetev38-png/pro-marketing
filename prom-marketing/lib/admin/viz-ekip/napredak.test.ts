import { describe, expect, it } from "vitest";
import type { PersonNapredak } from "@/lib/team/napredak-rules";
import { obazhdaniaPoDni, sravnenie, zaSravnenie } from "./napredak";

function chovek(key: string, name: string, calls: number, booked = 0, role = "setter", daily: { day: string; calls: number }[] = []): PersonNapredak {
  return {
    person: { key, name, role, kind: "team", memberId: key },
    cur: { volume: { calls, talked: Math.floor(calls / 2) }, meetings: { booked } },
    deltas: { calls: calls ? 10 : null, talked: 0, meetings: -5 },
    daily,
  } as unknown as PersonNapredak;
}

describe("сравнение на хората", () => {
  const people = [chovek("a", "Ани Примерова", 5, 1), chovek("b", "Боби", 20, 4), chovek("d", "Явор", 0, 0, "delivery")];

  it("подрежда по обаждания, маха доставката без числа и води към детайла", () => {
    expect(zaSravnenie(people).map((p) => p.person.key)).toEqual(["b", "a"]);
    const d = sravnenie({ people, days: 30 }, "a");
    expect(d.obazhdania[0]).toMatchObject({ ime: "Боби", stoinost: 20, href: "/admin/napredak?d=30&who=b#detail" });
    expect(d.obazhdania[1].ime).toContain("показан");
    expect(d.sreshti[0].vtora).toContain("▼");
    expect(d.zaglavie).toContain("Боби води по обаждания: 20 от 25 за 30 дни");
  });
  it("без нищо → празно", () => {
    const d = sravnenie({ people: [chovek("a", "Ани", 0)], days: 1 }, null);
    expect(d.prazno).toContain("днес");
  });
  it("по дни: най-новият отгоре се обръща; излишните са „Другите“", () => {
    const daily = (n: number) => [
      { day: "2026-12-24", calls: n },
      { day: "2026-12-23", calls: 1 },
    ];
    const mnogo = [1, 2, 3, 4, 5].map((i) => chovek(`p${i}`, `Човек${i} X`, i, 0, "setter", daily(i)));
    const d = obazhdaniaPoDni({ people: mnogo }, "2026-12-24");
    expect(d.serii.map((s) => s.ime)).toEqual(["Човек5", "Човек4", "Човек3", "Другите"]);
    expect(d.stalbove.map((s) => s.stoinosti)).toEqual([
      [1, 1, 1, 2],
      [5, 4, 3, 3],
    ]);
    expect(d.nezavarshen).toBe(true);
    expect(d.zaglavie).toMatch(/20\sобаждания/);
  });
  it("по дни: никой не е звънял", () => {
    expect(obazhdaniaPoDni({ people: [] }, "2026-12-24").prazno).not.toBeNull();
  });
});

import { describe, expect, it } from "vitest";
import { natovarvane, noviLiidove } from "./ekip";

const m = (id: string, full_name: string, active = true) => ({ id, full_name, active });

describe("кръгът за новите лийдове", () => {
  it("дели поравно между поемащите; останалите са с 0", () => {
    const pool = [m("1", "Орлин М"), m("2", "Ясен Т"), m("3", "Светломир С")];
    const d = noviLiidove(pool, [pool[1], pool[2]]);
    expect(d.lenti.map((l) => l.stoinost)).toEqual([50, 50, 0]);
    expect(d.zaglavie).toMatch(/2\sдуши/);
    expect(d.lenti[0].href).toBe("/ekip?as=2");
  });
  it("един поема всичко; празен кръг", () => {
    expect(noviLiidove([m("1", "Ясен Т")], [m("1", "Ясен Т")]).zaglavie).toBe("Всички нови лийдове отиват при Ясен");
    expect(noviLiidove([], []).prazno).not.toBeNull();
  });
});

describe("натоварване", () => {
  it("разделя в срок и просрочени и води към задачите", () => {
    const d = natovarvane(
      [m("a", "Ани А"), m("x", "Бивш", false)],
      new Map([
        ["a", { open: 5, overdue: 2 }],
        ["owner", { open: 3, overdue: 0 }],
        ["x", { open: 9, overdue: 9 }],
      ])
    );
    expect(d.lenti.map((s) => s.ime)).toEqual(["Ани А", "Ивайло"]);
    expect(d.lenti[0]).toMatchObject({ otvoreni: 5, prosrocheni: 2, vSrokProtsent: 60, prosrocheniProtsent: 40 });
    expect(d.lenti[0].href).toBe("/admin/zadachi?who=a");
    expect(d.zaglavie).toContain("просрочени от 8 отворени");
  });
  it("няма задачи", () => {
    expect(natovarvane([], new Map()).prazno).not.toBeNull();
  });
});

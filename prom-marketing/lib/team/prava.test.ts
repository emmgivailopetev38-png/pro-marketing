import { describe, expect, it } from "vitest";
import { pravoNa, type EkipDeistvie } from "./prava";
import type { TeamRole } from "./types";

const chlen = (role: TeamRole, org: string | null = null, modules?: Record<string, boolean>) =>
  ({ kind: "member", member: { role, org, permissions: modules ? { modules } : null } }) as const;
const VSICHKI: EkipDeistvie[] = ["zvanene", "izhod_sreshta", "premesti", "sreshta", "analiz", "napomnyane"];
const mozhe = (k: Parameters<typeof pravoNa>[0]) => VSICHKI.filter((d) => pravoNa(k, d) === null);

describe("pravoNa — какво сървърът приема", () => {
  it("Ивайло — всичко", () => {
    expect(mozhe({ kind: "owner" })).toEqual(VSICHKI);
  });

  it("консултантът (Стефчо, мениджър + org konsultant) — нищо пишещо", () => {
    expect(mozhe(chlen("manager", "konsultant"))).toEqual([]);
    expect(pravoNa(chlen("manager", "konsultant"), "premesti")).toMatch(/само за преглед/);
  });

  it("напомняне (Росенка) — само изходите на напомнянията", () => {
    expect(mozhe(chlen("napomnyane"))).toEqual(["napomnyane"]);
    expect(pravoNa(chlen("napomnyane"), "zvanene")).toMatch(/само за напомнянията/);
    // отметка в правата не ѝ дава друго
    expect(mozhe(chlen("napomnyane", null, { zvanene: true }))).toEqual(["napomnyane"]);
  });

  it("сетър, клоузър, мениджър — по бутоните", () => {
    expect(mozhe(chlen("setter"))).toEqual(VSICHKI);
    expect(mozhe(chlen("sales"))).toEqual(VSICHKI);
    expect(mozhe(chlen("manager", "revstream"))).toEqual(VSICHKI);
  });

  it("изпълнение / маркетинг — не звънят и не пипат срещи", () => {
    expect(mozhe(chlen("delivery"))).toEqual([]);
    expect(mozhe(chlen("marketing"))).toEqual([]);
    // с отметка „Звънене“ — звъни и пише срещи, но не мести и не отбелязва изход
    expect(mozhe(chlen("marketing", null, { zvanene: true }))).toEqual(["zvanene", "sreshta"]);
  });
});

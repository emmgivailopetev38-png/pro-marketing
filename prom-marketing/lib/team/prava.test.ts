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

  it("„➕ Нов лийд“ — Ивайло, сетърът, клоузърът и мениджърът; не консултантът, не „напомняне“, не изпълнение/маркетинг", () => {
    expect(pravoNa({ kind: "owner" }, "nov_liid")).toBeNull();
    expect(pravoNa(chlen("setter"), "nov_liid")).toBeNull();
    expect(pravoNa(chlen("sales"), "nov_liid")).toBeNull();
    expect(pravoNa(chlen("manager", "revstream"), "nov_liid")).toBeNull();
    expect(pravoNa(chlen("manager", "konsultant"), "nov_liid")).toMatch(/само за преглед/);
    expect(pravoNa(chlen("napomnyane"), "nov_liid")).toMatch(/само за напомнянията/);
    expect(pravoNa(chlen("delivery"), "nov_liid")).not.toBeNull();
    // отметка „Звънене“ на маркетинга не му дава нов лийд
    expect(pravoNa(chlen("marketing", null, { zvanene: true }), "nov_liid")).not.toBeNull();
  });

  it("изпълнение / маркетинг — не звънят и не пипат срещи", () => {
    expect(mozhe(chlen("delivery"))).toEqual([]);
    expect(mozhe(chlen("marketing"))).toEqual([]);
    // с отметка „Звънене“ — звъни и пише срещи, но не мести и не отбелязва изход
    expect(mozhe(chlen("marketing", null, { zvanene: true }))).toEqual(["zvanene", "sreshta"]);
  });
});

describe("pravoNa — 🔥 затоплящите материали (07.12.2026)", () => {
  const dobavya = (k: Parameters<typeof pravoNa>[0]) => pravoNa(k, "zatoplyane") === null;
  const skriva = (k: Parameters<typeof pravoNa>[0]) => pravoNa(k, "zatoplyane_skrii") === null;

  it("добавя линк: сетър, клоузър, мениджър, Ивайло", () => {
    expect(dobavya({ kind: "owner" })).toBe(true);
    expect(dobavya(chlen("setter"))).toBe(true);
    expect(dobavya(chlen("sales"))).toBe(true);
    expect(dobavya(chlen("manager", "revstream"))).toBe(true);
  });

  it("скрива линк: само мениджърът и Ивайло", () => {
    expect(skriva({ kind: "owner" })).toBe(true);
    expect(skriva(chlen("manager", "revstream"))).toBe(true);
    expect(skriva(chlen("setter"))).toBe(false);
    expect(skriva(chlen("sales"))).toBe(false);
    // отметка в правата не дава скриване
    expect(skriva(chlen("sales", null, { ekipat: true, liidove: true }))).toBe(false);
  });

  it("консултантът и „Напомняния“ — нито едното", () => {
    for (const k of [chlen("manager", "konsultant"), chlen("napomnyane"), chlen("napomnyane", null, { zvanene: true })]) {
      expect(dobavya(k)).toBe(false);
      expect(skriva(k)).toBe(false);
    }
    expect(pravoNa(chlen("manager", "konsultant"), "zatoplyane_skrii")).toMatch(/само за преглед/);
  });

  it("изпълнение и маркетинг добавят само с включена опашка / лийдове / продажби", () => {
    expect(dobavya(chlen("delivery"))).toBe(false);
    expect(dobavya(chlen("marketing"))).toBe(false);
    expect(dobavya(chlen("marketing", null, { liidove: true }))).toBe(true);
    expect(skriva(chlen("marketing", null, { liidove: true }))).toBe(false);
  });
});

describe("pravoNa — „Оперативки“ (11.12.2026)", () => {
  it("пишат само Ивайло и мениджърът", () => {
    expect(pravoNa({ kind: "owner" }, "operativki")).toBe(null);
    expect(pravoNa(chlen("manager", "revstream"), "operativki")).toBe(null);
  });
  it("сетърът и клоузърът само гледат", () => {
    expect(pravoNa(chlen("setter"), "operativki")).toMatch(/Нямаш права/);
    expect(pravoNa(chlen("sales"), "operativki")).toMatch(/Нямаш права/);
  });
  it("консултантът, напомнянията и изпълнението с отметка — не", () => {
    expect(pravoNa(chlen("manager", "konsultant"), "operativki")).toMatch(/само за преглед/);
    expect(pravoNa(chlen("napomnyane"), "operativki")).toMatch(/само за напомнянията/);
    expect(pravoNa(chlen("delivery", null, { operativki: true }), "operativki")).not.toBe(null);
  });
  it("мениджър с изключен модул — не", () => {
    expect(pravoNa(chlen("manager", null, { operativki: false }), "operativki")).toMatch(/Нямаш достъп/);
  });
});

describe("pravoNa — „Отчет EOD“ (11.12.2026)", () => {
  it("пишат сетърът, клоузърът, мениджърът и Ивайло (кой чий отчет — в otchet-rules)", () => {
    expect(pravoNa({ kind: "owner" }, "otchet")).toBe(null);
    for (const role of ["setter", "sales", "manager"] as const) expect(pravoNa(chlen(role), "otchet")).toBe(null);
  });
  it("консултантът, напомнянията и изключеният модул — не", () => {
    expect(pravoNa(chlen("manager", "konsultant"), "otchet")).toMatch(/само за преглед/);
    expect(pravoNa(chlen("napomnyane"), "otchet")).toMatch(/само за напомнянията/);
    expect(pravoNa(chlen("setter", null, { otchet: false }), "otchet")).toMatch(/Нямаш достъп/);
  });
});

describe("pravoNa — „Договори“ (24.12.2026)", () => {
  it("Ивайло, клоузърът и мениджърът; останалите само с отметка", () => {
    expect(pravoNa({ kind: "owner" }, "dogovori")).toBe(null);
    for (const role of ["sales", "manager"] as const) expect(pravoNa(chlen(role), "dogovori")).toBe(null);
    for (const role of ["setter", "delivery", "marketing"] as const) {
      expect(pravoNa(chlen(role), "dogovori")).toMatch(/Нямаш достъп/);
      expect(pravoNa(chlen(role, null, { dogovori: true }), "dogovori")).toBe(null);
    }
    expect(pravoNa(chlen("sales", null, { dogovori: false }), "dogovori")).toMatch(/Нямаш достъп/);
  });
  it("консултантът и „Напомняния“ — никога, дори с отметка", () => {
    expect(pravoNa(chlen("manager", "konsultant", { dogovori: true }), "dogovori")).toMatch(/само за преглед/);
    expect(pravoNa(chlen("napomnyane", null, { dogovori: true }), "dogovori")).toMatch(/само за напомнянията/);
  });
});

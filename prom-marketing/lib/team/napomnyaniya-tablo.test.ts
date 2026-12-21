import { describe, expect, it } from "vitest";
import {
  denNaIzdanie,
  ePopravka,
  parvoIme,
  sastaviSpisaka,
  skriptNapomnyane,
  tabloNapomnyaniya,
  vizhdaIzpusnali,
  type KontaktRow,
  type NapomnyaneCall,
} from "./napomnyaniya-rules";
import { eSamoNapomnyane, pravoNa } from "./prava";
import { canSee } from "./roles";
import { TEAM_MODULES } from "./types";

const NOV = "dopalnitelen-dohod-dekemvri";
const STAR = "pokazhi-ne-prodavai";
const k = (id: string): KontaktRow => ({ id, full_name: `Човек ${id}`, phone: "0888123456", stage: "lead", followup_status: null });

describe("списъкът по роля", () => {
  it("„napomnyane“ не вижда „Изпуснаха миналия“; останалите — да", () => {
    expect(vizhdaIzpusnali("napomnyane")).toBe(false);
    for (const r of ["setter", "sales", "manager", "owner"]) expect(vizhdaIzpusnali(r)).toBe(true);
  });
  it("без миналото издание (starSlug null) втората група е празна, дори с данни за нея", () => {
    const s = sastaviSpisaka({
      novSlug: NOV,
      starSlug: null,
      regs: [
        { contact_id: "a", occurred_at: "2026-12-01T10:00:00Z", uebinar: NOV },
        { contact_id: "b", occurred_at: "2026-11-25T10:00:00Z", uebinar: STAR },
        { contact_id: "c", occurred_at: "2026-11-25T10:00:00Z", uebinar: null },
      ],
      kontakti: [k("a"), k("b"), k("c")],
      prisastvie: [],
      otpisani: [],
      obazhdaniya: [],
    });
    expect(s.novi.map((r) => r.id)).toEqual(["a"]);
    expect(s.izpusnali).toEqual([]);
    expect(s.broyach.ostavat).toBe(1);
  });
  it("празно → нищо не се чупи", () => {
    const s = sastaviSpisaka({ novSlug: NOV, starSlug: null, regs: [], kontakti: [], prisastvie: [], otpisani: [], obazhdaniya: [] });
    expect(s.novi).toEqual([]);
    expect(s.broyach).toEqual({ zvanni: 0, potvardili: 0, nevdignali: 0, otkazali: 0, ostavat: 0 });
  });
});

describe("достъпът на „napomnyane“", () => {
  const ros = { role: "napomnyane" as const, permissions: { modules: { liidove: true, ceni: true, tablo: true } }, org: "promarketing" };
  it("вижда само напомнянията, дори с отметки", () => {
    for (const m of TEAM_MODULES) expect(canSee(ros, m)).toBe(m === "napomnyaniya");
  });
  it("сървърът приема само изходите на напомнянията", () => {
    for (const d of ["zvanene", "izhod_sreshta", "premesti", "sreshta", "analiz"] as const) expect(pravoNa({ kind: "member", member: ros }, d)).not.toBeNull();
    expect(pravoNa({ kind: "member", member: ros }, "napomnyane")).toBeNull();
    expect(eSamoNapomnyane({ kind: "member", member: ros })).toBe(true);
    expect(eSamoNapomnyane({ kind: "member", member: { role: "setter" } })).toBe(false);
    expect(eSamoNapomnyane({ kind: "owner" })).toBe(false);
  });
});

describe("поправка на сбъркан бутон", () => {
  const now = new Date("2026-12-01T12:10:00Z");
  const last = { id: "x", occurred_at: "2026-12-01T12:00:00Z", created_by: "Росенка Симеонова", team_member_id: "m1" };
  it("същата, до 15 мин → поправка", () => {
    expect(ePopravka(last, { memberId: "m1", name: "Росенка Симеонова" }, now)).toBe(true);
  });
  it("след 15 мин → ново обаждане", () => {
    expect(ePopravka(last, { memberId: "m1", name: "Росенка Симеонова" }, new Date("2026-12-01T12:16:00Z"))).toBe(false);
  });
  it("друг човек → ново обаждане", () => {
    expect(ePopravka(last, { memberId: "m2", name: "Сезер" }, now)).toBe(false);
    expect(ePopravka(last, { memberId: null, name: "Ивайло" }, now)).toBe(false);
  });
  it("собственикът поправя своето по име", () => {
    expect(ePopravka({ ...last, created_by: "Ивайло", team_member_id: null }, { memberId: null, name: "Ивайло" }, now)).toBe(true);
  });
  it("няма предишно → ново", () => {
    expect(ePopravka(null, { memberId: "m1", name: "Р" }, now)).toBe(false);
  });
});

describe("таблото: колко е прозвъняла реално", () => {
  const regs = ["a", "b", "c", "d", "e"].map((id) => ({ contact_id: id, occurred_at: "2026-12-01T08:00:00Z", uebinar: NOV }));
  const c = (contact_id: string, at: string, outcome: string, by = "Росенка Симеонова"): NapomnyaneCall => ({ contact_id, occurred_at: at, created_by: by, outcome });
  const obazhdaniya = [
    c("a", "2026-11-30T15:00:00Z", "no_answer"),
    c("a", "2026-12-01T09:00:00Z", "confirmed_webinar"), // днес
    c("b", "2026-12-01T09:30:00Z", "no_answer"),
    c("b", "2026-12-01T10:30:00Z", "no_answer"), // същият човек втори път — пак 1 уникален
    c("c", "2026-11-30T16:00:00Z", "declined_webinar"),
    c("d", "2026-12-01T11:00:00Z", "confirmed_webinar", "Сезер"),
    c("zzz", "2026-12-01T11:00:00Z", "confirmed_webinar"), // не е в списъка (напр. отписан) — не се брои
  ];
  const s = sastaviSpisaka({ novSlug: NOV, starSlug: null, regs, kontakti: regs.map((r) => k(r.contact_id)), prisastvie: [], otpisani: [], obazhdaniya });
  const t = tabloNapomnyaniya(s.novi, obazhdaniya, new Date("2026-12-01T12:00:00Z"));

  it("общите числа: уникални хора, последният изход", () => {
    expect(t).toMatchObject({ zapisani: 5, zvanni: 4, shteDoydat: 2, neVdignaha: 1, nyamaDaDoydat: 1, ostavat: 1 });
  });
  it("по човек: днес / общо, уникални; най-скоро звъннал горе", () => {
    expect(t.hora).toEqual([
      { ime: "Сезер", zvanniDnes: 1, potvardiliDnes: 1, zvanniObshto: 1, potvardiliObshto: 1, posledno: "2026-12-01T11:00:00Z" },
      { ime: "Росенка Симеонова", zvanniDnes: 2, potvardiliDnes: 1, zvanniObshto: 3, potvardiliObshto: 1, posledno: "2026-12-01T10:30:00Z" },
    ]);
  });
  it("„днес“ е по софийско време (23:30 UTC на 30.11 = 01:30 на 01.12)", () => {
    const t2 = tabloNapomnyaniya(s.novi, [c("e", "2026-11-30T23:30:00Z", "no_answer")], new Date("2026-12-01T12:00:00Z"));
    expect(t2.hora[0].zvanniDnes).toBe(1);
  });
});

describe("картата „Какво казваш“", () => {
  it("точният текст с името, обучението и деня", () => {
    const s = skriptNapomnyane({ ime: parvoIme("Росенка Симеонова"), obuchenie: "Допълнителен доход с AI", denGovorimo: "в четвъртък от 7 вечерта" });
    expect(s.otvaryane.join(" ")).toBe(
      "Здравейте! Росенка съм, от екипа на Ивайло Петев. Записахте се за безплатното обучение „Допълнителен доход с AI“. Обаждам се само да Ви напомня: в четвъртък от 7 вечерта е, онлайн. Ще успеете ли да влезете?"
    );
    expect(s.da).toBe("Чудесно! Един час преди началото ще получите SMS с линка. Влезте 5 минути по-рано. Хубав ден!");
    expect(s.ne).toBe("Няма проблем. Благодаря Ви и хубав ден!");
    expect(s.pita).toBe("Обучението е безплатно. Ивайло показва всичко на живо и отговаря на въпросите. Аз само напомням.");
  });
  it("денят на миналото издание се извежда от ключа", () => {
    expect(denNaIzdanie("2026-11-29")).toBe("в неделя, 29.11");
  });
});

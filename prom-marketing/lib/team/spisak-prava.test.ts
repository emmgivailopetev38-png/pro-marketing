import { describe, expect, it } from "vitest";
import { LICHEN_KONTAKT, bezLichniSreshti, skritZaChlen, spisakDostap, spisakFiltriZa } from "./spisak-prava";
import { parseSpisakFiltri } from "./spisak-metriki";
import { KONSULTANT_ORG, type TeamRole } from "./types";

const chlen = (role: TeamRole, slug = "az", org: string | null = null) => ({ kind: "member" as const, slug, member: { role, permissions: {}, org } });
const POZNATI = new Set(["ivailo", "az", "sezer", "georgi"]);

describe("spisakDostap · кой отваря /ekip/spisak", () => {
  it("роля → достъп (таблицата от отчета)", () => {
    expect(spisakDostap({ kind: "owner" })).toEqual({ vid: "pulen" });
    expect(spisakDostap(chlen("manager"))).toEqual({ vid: "pulen" });
    expect(spisakDostap(chlen("sales"))).toEqual({ vid: "pulen" });
    expect(spisakDostap(chlen("setter"))).toEqual({ vid: "pulen" });
    expect(spisakDostap(chlen("delivery"))).toEqual({ vid: "svoi", slug: "az" });
    expect(spisakDostap(chlen("marketing"))).toEqual({ vid: "svoi", slug: "az" });
    expect(spisakDostap(chlen("manager", "az", KONSULTANT_ORG))).toEqual({ vid: "nyama" });
    expect(spisakDostap(chlen("napomnyane"))).toEqual({ vid: "nyama" });
  });

  it("отметките в правата: без „Напредък“ → няма; с „Отчет EOD“ → пълен", () => {
    const bezNapredak = { kind: "member" as const, slug: "az", member: { role: "marketing" as const, permissions: { modules: { napredak: false } }, org: null } };
    expect(spisakDostap(bezNapredak)).toEqual({ vid: "nyama" });
    const sOtchet = { kind: "member" as const, slug: "az", member: { role: "delivery" as const, permissions: { modules: { otchet: true } }, org: null } };
    expect(spisakDostap(sOtchet)).toEqual({ vid: "pulen" });
  });
});

describe("spisakFiltriZa · какво получава зрителят", () => {
  const f = (q: Record<string, string>) => parseSpisakFiltri(q);

  it("само „Напредък“: kto се заковава на своя slug, каквото и да пише в адреса", () => {
    const d = spisakDostap(chlen("delivery"));
    expect(spisakFiltriZa(d, f({ m: "nabirania", kto: "sezer" }), POZNATI)).toEqual({ m: "nabirania", kto: "az", zapisal: null, vodi: null, proizhod: null, produkt: null });
    expect(spisakFiltriZa(d, f({ m: "razgovori", zapisal: "sezer", vodi: "georgi" }), POZNATI)?.kto).toBe("az");
  });

  it("само „Напредък“: лийдове, срещи, сделки, оферти → отказ", () => {
    const d = spisakDostap(chlen("marketing"));
    for (const m of ["liidove", "zapisani", "pografik", "provedeni", "showup", "sdelki", "oferti"]) expect(spisakFiltriZa(d, f({ m, p: "vsichko" }), POZNATI)).toBeNull();
    // без ?m= подразбирането е „liidove“ → също отказ
    expect(spisakFiltriZa(d, f({}), POZNATI)).toBeNull();
  });

  it("само „Напредък“, а своят slug го няма в таблото → отказ, не „всички“", () => {
    expect(spisakFiltriZa({ vid: "svoi", slug: "nyakoy" }, f({ m: "nabirania" }), POZNATI)).toBeNull();
  });

  it("пълен: както „Табло“; непознат ?kto= → отказ, не „всички“", () => {
    const d = spisakDostap(chlen("setter"));
    expect(spisakFiltriZa(d, f({ m: "nabirania", kto: "sezer" }), POZNATI)?.kto).toBe("sezer");
    expect(spisakFiltriZa(d, f({ m: "liidove" }), POZNATI)?.kto).toBeNull();
    expect(spisakFiltriZa(d, f({ m: "nabirania", kto: "chuzhd" }), POZNATI)).toBeNull();
  });

  it("няма достъп → винаги отказ", () => {
    expect(spisakFiltriZa({ vid: "nyama" }, f({ m: "nabirania", kto: "az" }), POZNATI)).toBeNull();
  });
});

describe("bezLichniSreshti", () => {
  it("само член и само при срещи", () => {
    expect(bezLichniSreshti("member", "provedeni")).toBe(true);
    expect(bezLichniSreshti("member", "nabirania")).toBe(false);
    expect(bezLichniSreshti("member", "liidove")).toBe(false);
    expect(bezLichniSreshti("owner", "provedeni")).toBe(false);
  });
});

describe("личните контакти на Ивайло в списъка", () => {
  it("член не вижда името на картон с източник hermes или manual", () => {
    expect(skritZaChlen("member", "hermes")).toBe(true);
    expect(skritZaChlen("member", " manual ")).toBe(true);
  });
  it("собственикът ги вижда, а обикновените лийдове ги виждат всички", () => {
    expect(skritZaChlen("owner", "hermes")).toBe(false);
    expect(skritZaChlen("member", "meta_lead")).toBe(false);
    expect(skritZaChlen("member", "booking_site")).toBe(false);
  });
  it("извън източниците на екипа (сайтът без запис, Ели, без източник) — също скрит за член", () => {
    expect(skritZaChlen("member", "website_form")).toBe(true);
    expect(skritZaChlen("member", "voice_web")).toBe(true);
    expect(skritZaChlen("member", null)).toBe(true);
  });
  it("надписът не носи име", () => {
    expect(LICHEN_KONTAKT).toBe("Личен контакт на Ивайло");
  });
});

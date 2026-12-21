import { describe, expect, it } from "vitest";
import { chasSofia, statusNaTablicata, tekstNaStatusa, zaOtbelyazvane } from "./otchet-tablica-status";

const DNES = "2026-12-16";
const baza = { den: "2026-12-16", dnes: DNES, imaZapis: true };

describe("statusNaTablicata", () => {
  it("пренесено след последната промяна → вътре, часът е по София", () => {
    const s = statusNaTablicata({ ...baza, updatedAt: "2026-12-16T16:19:00Z", syncedAt: "2026-12-16T16:29:00Z" });
    expect(s).toEqual({ vid: "vlezlo", chas: "18:29" });
    expect(tekstNaStatusa(s!)).toBe("📄 В таблицата ✓ 18:29");
  });
  it("пренесено в същия миг като промяната (внесено от таблицата) → вътре", () => {
    expect(statusNaTablicata({ ...baza, updatedAt: "2026-12-16T10:00:00Z", syncedAt: "2026-12-16T10:00:00Z" })?.vid).toBe("vlezlo");
  });
  it("промяна след последното пренасяне → чака", () => {
    const s = statusNaTablicata({ ...baza, updatedAt: "2026-12-16T16:35:00Z", syncedAt: "2026-12-16T16:29:00Z" });
    expect(s).toEqual({ vid: "chaka" });
    expect(tekstNaStatusa(s!)).toBe("⏳ Влиза в таблицата до 5 мин");
  });
  it("никога пренасяно → чака", () => {
    expect(statusNaTablicata({ ...baza, updatedAt: "2026-12-16T16:35:00Z", syncedAt: null })).toEqual({ vid: "chaka" });
  });
  it("няма отчет → нищо", () => {
    expect(statusNaTablicata({ ...baza, imaZapis: false, updatedAt: null, syncedAt: null })).toBeNull();
  });
  it("ден преди старта на синхрона или извън 35-те дни → нищо", () => {
    expect(statusNaTablicata({ ...baza, den: "2026-12-10", updatedAt: null, syncedAt: null })).toBeNull();
    expect(statusNaTablicata({ ...baza, den: "2026-12-11", dnes: "2027-02-01", updatedAt: null, syncedAt: null })).toBeNull();
  });
  it("лятно и зимно време по София", () => {
    expect(chasSofia("2026-07-01T10:00:00Z")).toBe("13:00");
    expect(chasSofia("2026-12-01T10:00:00Z")).toBe("12:00");
  });
});

describe("zaOtbelyazvane", () => {
  const z = (k: string, updatedAt: string | null, syncedAt: string | null) => ({ k, updatedAt, syncedAt });
  const vsichki = new Set(["a", "b", "c", "d"]);
  const prazno = new Set<string>();
  it("в таблицата е, няма какво да се пише, не е отбелязано → отбелязва се", () => {
    expect(zaOtbelyazvane({ mozhePishe: true, zapisi: [z("a", "2026-12-16T10:00:00Z", null)], vTablicata: vsichki, sPlanZaPisane: prazno, provaleni: prazno })).toEqual(["a"]);
  });
  it("планът още пише в реда → чака следващото четене", () => {
    expect(zaOtbelyazvane({ mozhePishe: true, zapisi: [z("a", null, null)], vTablicata: vsichki, sPlanZaPisane: new Set(["a"]), provaleni: prazno })).toEqual([]);
  });
  it("редът още не е в таблицата → не се отбелязва", () => {
    expect(zaOtbelyazvane({ mozhePishe: true, zapisi: [z("x", null, null)], vTablicata: vsichki, sPlanZaPisane: prazno, provaleni: prazno })).toEqual([]);
  });
  it("вече отбелязан след последната промяна → не се пипа пак", () => {
    expect(zaOtbelyazvane({ mozhePishe: true, zapisi: [z("a", "2026-12-16T10:00:00Z", "2026-12-16T10:05:00Z")], vTablicata: vsichki, sPlanZaPisane: prazno, provaleni: prazno })).toEqual([]);
  });
  it("променен след отбелязването → отбелязва се наново", () => {
    expect(zaOtbelyazvane({ mozhePishe: true, zapisi: [z("a", "2026-12-16T10:10:00Z", "2026-12-16T10:05:00Z")], vTablicata: vsichki, sPlanZaPisane: prazno, provaleni: prazno })).toEqual(["a"]);
  });
  it("без право за писане от Рей → нищо", () => {
    expect(zaOtbelyazvane({ mozhePishe: false, zapisi: [z("a", null, null)], vTablicata: vsichki, sPlanZaPisane: prazno, provaleni: prazno })).toEqual([]);
  });
  it("провалено внасяне → не се отбелязва", () => {
    expect(zaOtbelyazvane({ mozhePishe: true, zapisi: [z("a", null, null)], vTablicata: vsichki, sPlanZaPisane: prazno, provaleni: new Set(["a"]) })).toEqual([]);
  });
});

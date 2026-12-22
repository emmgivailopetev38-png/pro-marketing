import { describe, expect, it } from "vitest";
import {
  bazaZaKomisiona, govoriliNa, kodOtBaitove, komisioni, kratkoIme, reshiLink, smetkaNa, statusNa, statusTekst,
  validenKod, vidimiDanni, zakrilaDo, type SdelkaVhod,
} from "./rules";

const s = (id: string, x: Partial<SdelkaVhod> = {}): SdelkaVhod => ({
  id, sastoyanie: "priet", stage: "won", spechelen_na: `2026-12-${id.padStart(2, "0")}T10:00:00Z`,
  baza_eur: 1500, procent: null, deal_value_eur: null, ...x,
});

describe("комисионна", () => {
  it("10 % до 4-тата, 12 % от 5-ата, по дата на спечелване", () => {
    const k = komisioni([s("6"), s("1"), s("5"), s("2"), s("4"), s("3")]);
    expect(["1", "2", "3", "4"].map((i) => k.get(i)?.suma)).toEqual([150, 150, 150, 150]);
    expect(k.get("5")?.suma).toBe(180);
    expect(k.get("6")).toMatchObject({ nomer: 6, procent: 0.12, suma: 180 });
  });
  it("дубликатът и незатворената сделка не се броят и не местят номера", () => {
    const k = komisioni([s("1", { sastoyanie: "dublikat" }), s("2", { stage: "offer_sent" }), s("3")]);
    expect(k.size).toBe(1);
    expect(k.get("3")?.nomer).toBe(1);
  });
  it("сумата в картона е с ДДС и се смята без него", () => {
    expect(bazaZaKomisiona({ baza_eur: null, deal_value_eur: 1800 })).toBe(1500);
    expect(komisioni([s("1", { baza_eur: null, deal_value_eur: 1800 })]).get("1")?.suma).toBe(150);
  });
  it("ръчната база и ръчният процент печелят", () => {
    const k = komisioni([s("1", { baza_eur: 2500, deal_value_eur: 9999, procent: 0.15 })]);
    expect(k.get("1")).toMatchObject({ baza: 2500, procent: 0.15, suma: 375 });
    expect(komisioni([s("1", { procent: 0 })]).get("1")?.suma).toBe(0);
  });
  it("без база сумата се уточнява", () => {
    expect(komisioni([s("1", { baza_eur: null })]).get("1")?.suma).toBeNull();
    expect(bazaZaKomisiona({ baza_eur: null, deal_value_eur: 0 })).toBeNull();
  });
});

describe("за изплащане", () => {
  it("начислено минус изплатено", () => {
    const k = komisioni([s("1"), s("2", { baza_eur: null })]);
    expect(smetkaNa(k.values(), [{ vid: "nachislenie", suma_eur: 5 }, { vid: "izplashtane", suma_eur: 100 }])).toEqual({
      nachisleno: 155, izplateno: 100, zaIzplashtane: 55, utochnyavat: 1,
    });
  });
  it("никога под нула", () => {
    expect(smetkaNa([], [{ vid: "izplashtane", suma_eur: 20 }]).zaIzplashtane).toBe(0);
  });
});

describe("статус", () => {
  const b = { sastoyanie: "priet" as const, stage: "lead", followup_status: null, predstoyashta: null, minala: false };
  it("върви по пътя на сделката", () => {
    expect(statusNa(b)).toBe("chaka");
    expect(statusNa({ ...b, stage: "contacted" })).toBe("govorihme");
    expect(statusNa({ ...b, followup_status: "needs_call" })).toBe("chaka");
    expect(statusNa({ ...b, minala: true })).toBe("mina_sreshta");
    expect(statusNa({ ...b, minala: true, predstoyashta: "2026-12-28T12:00:00Z" })).toBe("sreshta");
    expect(statusNa({ ...b, stage: "offer_sent", minala: true })).toBe("oferta");
    expect(statusNa({ ...b, stage: "won", followup_status: "not_interested" })).toBe("zatvoren");
    expect(statusNa({ ...b, stage: "lost" })).toBe("otkaz");
    expect(statusNa({ ...b, followup_status: "not_interested" })).toBe("otkaz");
    expect(statusNa({ ...b, stage: "won", sastoyanie: "dublikat" })).toBe("dublikat");
  });
  it("датата на срещата е по София", () => {
    expect(statusTekst("sreshta", "2026-12-28T23:30:00Z")).toBe("📅 Записана среща 29.12");
  });
});

describe("линкът", () => {
  it("кодът е 6 до 10 малки букви и цифри", () => {
    expect(validenKod(kodOtBaitove(new Uint8Array([0, 255, 31, 32, 7, 9, 200])))).toBe(true);
    for (const x of ["ABCDEF", "abc", "abcdefghijk", "abc-def", "", null, "../../x"]) expect(validenKod(x)).toBe(false);
  });
  const v = { afiliatVklyuchen: true, afiliatPhoneKey: "888111222", kontaktPhoneKey: "888333444", novKarton: true, imaZapis: false };
  it("нов картон се приема, завареният е дубликат", () => {
    expect(reshiLink(v)).toBe("priet");
    expect(reshiLink({ ...v, novKarton: false })).toBe("dublikat");
  });
  it("самопрепоръка, спрян профил и вече записан: нищо", () => {
    expect(reshiLink({ ...v, kontaktPhoneKey: "888111222" })).toBe("nishto");
    expect(reshiLink({ ...v, afiliatVklyuchen: false })).toBe("nishto");
    expect(reshiLink({ ...v, imaZapis: true })).toBe("nishto");
    expect(reshiLink({ ...v, novKarton: false, imaZapis: true })).toBe("nishto");
  });
});

describe("лични данни", () => {
  const k = { person: "Иван Петров", company: "Фирма ООД", phone: "+359888123456", city: "Русе", industry: "строител", belezhka: "тайна" };
  it("през линк се вижда само „Иван П.“", () => {
    const d = vidimiDanni({ ...k, kak: "link" });
    expect(d).toEqual({ ime: "Иван П.", firma: null, telefon: null, grad: null, deynost: null, belezhka: null });
    expect(JSON.stringify(d)).not.toMatch(/Петров|888|Фирма|тайна/);
  });
  it("записаният от него е както го е въвел", () => {
    expect(vidimiDanni({ ...k, kak: "forma" }).telefon).toBe("+359888123456");
  });
  it("имейл или телефон вместо име не изтича", () => {
    expect(kratkoIme("ivan@abv.bg")).toBe("Клиент");
    expect(kratkoIme("0888123456")).toBe("Клиент");
    expect(kratkoIme(null)).toBe("Клиент");
  });
});

describe("датите", () => {
  const now = new Date("2026-12-22T23:00:00Z"); // 23.12 в София
  it("закрила 90 дни", () => expect(zakrilaDo(now)).toBe("2027-03-23"));
  it("разговорът не е в бъдещето", () => {
    expect(govoriliNa("2026-12-20", now)).toBe("2026-12-20");
    expect(govoriliNa("2027-01-20", now)).toBe("2026-12-23");
    expect(govoriliNa("глупост", now)).toBe("2026-12-23");
  });
});

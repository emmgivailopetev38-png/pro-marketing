import { describe, expect, it } from "vitest";
import { broikiNa, eNagore, greshkaNadreden, izberiNadreden, otChovek, otEkipa, procentTekst, reshiChovek, type SdelkaNaEkipa } from "./ekip-rules";
import { KOMISIONA_IZRECHENIE, PROCENT_NEYASEN, ekipPari, pokanaTekst } from "./ekip-tekstove";
import { CELI } from "./celi";
import { komisioni, type SdelkaVhod } from "./rules";

const nad = (id: string, o = {}) => ({ id, enabled: true, test: false, ...o });
/** v е под b, b е под a */
const VERIGA = new Map<string, string | null>([["a", null], ["b", "a"], ["v", "b"], ["g", null]]);

describe("веригата", () => {
  it("никой не е под себе си", () => expect(greshkaNadreden("a", nad("a"), VERIGA)).toMatch(/под себе си/));
  it("А под Б, когато Б е под А: кръг", () => expect(greshkaNadreden("a", nad("b"), VERIGA)).toMatch(/кръг/));
  it("и по-дълъг кръг", () => expect(greshkaNadreden("a", nad("v"), VERIGA)).toMatch(/кръг/));
  it("надреденият е включен и не е пробен", () => {
    expect(greshkaNadreden("g", nad("a", { enabled: false }), VERIGA)).toMatch(/спрян/);
    expect(greshkaNadreden("g", nad("a", { test: true }), VERIGA)).toMatch(/пробен/);
  });
  it("без кръг може, и по-надълбоко", () => {
    expect(greshkaNadreden("g", nad("v"), VERIGA)).toBeNull();
    expect(greshkaNadreden("v", nad("a"), VERIGA)).toBeNull();
  });
  it("заварен кръг в базата не върти безкрайно", () => {
    const krag = new Map([["x", "y"], ["y", "x"]]);
    expect(eNagore("x", "z", krag)).toBe(false);
  });
});

describe("„Добави човек“", () => {
  const az = { id: "b", phoneKey: "888000001" };
  const r = (profil: { id: string; nadreden_id: string | null } | null, phoneKey = "888000009") => reshiChovek({ az, phoneKey, profil, vrazki: VERIGA });
  it("собственият телефон: отказ", () => expect(r(null, "888000001")).toBe("sam"));
  it("без профил: чака регистрация", () => expect(r(null)).toBe("chaka"));
  it("вече в моя екип", () => expect(r({ id: "v", nadreden_id: "b" })).toBe("v_ekipa"));
  it("в чужд екип: партньорът не го взима", () => expect(r({ id: "x", nadreden_id: "g" })).toBe("drug_ekip"));
  it("има профил без надреден: решава Ивайло", () => expect(r({ id: "g", nadreden_id: null })).toBe("ima_profil"));
  it("този над мен не може под мен", () => expect(r({ id: "a", nadreden_id: null })).toBe("nad_men"));
});

describe("кой взима новия профил", () => {
  const p = (id: string, o = {}) => ({ ...nad(id), phone_key: `8880000${id}`, ...o });
  it("линкът е преди поканите", () => expect(izberiNadreden("1", p("01"), [p("02")])?.id).toBe("01"));
  it("без линк: най-старата покана", () => expect(izberiNadreden("1", null, [p("02"), p("03")])?.id).toBe("02"));
  it("спрян, пробен и същият телефон се прескачат", () =>
    expect(izberiNadreden("888000002", p("01", { enabled: false }), [p("02"), p("03", { test: true }), p("04")])?.id).toBe("04"));
  it("никой", () => expect(izberiNadreden("1", null, [])).toBeNull());
});

describe("парите от екипа", () => {
  const OT = "2026-12-10T10:00:00Z";
  const s = (created_at: string, o: Partial<SdelkaVhod> = {}): SdelkaNaEkipa => {
    const v: SdelkaVhod = { id: "1", sastoyanie: "priet", stage: "won", spechelen_na: created_at, baza_eur: 2500, procent: null, deal_value_eur: null, ...o };
    return { created_at, komisiona: komisioni([v]).get("1") ?? null };
  };
  const SLED = "2026-12-11T10:00:00Z";
  it("5 % от базата без ДДС", () => {
    expect(otChovek(0.05, OT, [s(SLED), s(SLED, { baza_eur: null, deal_value_eur: 1800 })])).toBe(200);
  });
  it("без зададен процент или с 0: нищо", () => {
    expect(otChovek(null, OT, [s(SLED)])).toBe(0);
    expect(otChovek(0, OT, [s(SLED)])).toBe(0);
  });
  it("клиент, записан преди влизането в екипа, не се брои", () => {
    expect(otChovek(0.05, OT, [s("2026-12-09T10:00:00Z")])).toBe(0);
    expect(otChovek(0.05, null, [s(SLED)])).toBe(0);
  });
  it("неспечелена, чакаща преглед и без сума: не се броят", () => {
    expect(otChovek(0.05, OT, [s(SLED, { stage: "offer_sent" }), s(SLED, { sastoyanie: "dublikat" }), s(SLED, { baza_eur: null }), s(SLED, { baza_eur: null, deal_value_eur: 1800, zakrila_do: "2026-12-01" })])).toBe(0);
  });
  it("само директно подчинените: две нива надолу не се броят", () => {
    const profili = [
      { id: "a", nadreden_id: null, nadreden_ot: null, test: false },
      { id: "b", nadreden_id: "a", nadreden_ot: OT, test: false },
      { id: "v", nadreden_id: "b", nadreden_ot: OT, test: false },
      { id: "proba", nadreden_id: "a", nadreden_ot: OT, test: true },
    ];
    const sdelki = new Map([["a", [s(SLED)]], ["v", [s(SLED)]], ["proba", [s(SLED)]]]);
    expect(otEkipa("a", 0.05, profili, sdelki)).toBe(0);
    expect(otEkipa("b", 0.05, profili, sdelki)).toBe(125);
    expect(otEkipa("a", 0.05, profili, new Map([...sdelki, ["b", [s(SLED)]]]))).toBe(125);
  });
});

describe("бройките", () => {
  it("само приетите клиенти и само числа", () => {
    const k = { sastoyanie: "priet", status: "chaka", imaSreshta: false };
    expect(broikiNa("b", [k, { ...k, status: "zatvoren", imaSreshta: true }, { ...k, sastoyanie: "dublikat", status: "dublikat", imaSreshta: true }])).toEqual({ id: "b", klienti: 2, sreshti: 1, sdelki: 1 });
  });
});

describe("текстовете", () => {
  it("линкът е на отделен ред и подписът е наш", () => {
    const t = pokanaTekst("abc2345", "Мария Иванова");
    expect(t.startsWith("Здравей, Мария! ")).toBe(true);
    expect(t.split("\n")).toContain("https://promarketing.pw/r/abc2345");
    expect(t.endsWith("\n🌐 petevai.com · promarketing.pw")).toBe(true);
    expect(pokanaTekst("abc2345").startsWith("Здравей! ")).toBe(true);
    expect(t).not.toMatch(/[—–{}]/);
  });
  it("комисионната е изречението от условията", () => expect(KOMISIONA_IZRECHENIE).toBe("Комисионната е 10 % от сумата без ДДС (12 % от 5-ата ти затворена сделка) и се изплаща, след като клиентът плати."));
  it("⛔ без зададен процент няма число", () => {
    expect(ekipPari(null)).toBe(PROCENT_NEYASEN);
    expect(ekipPari(0)).toBe(PROCENT_NEYASEN);
    expect(PROCENT_NEYASEN).not.toMatch(/\d/);
    expect(ekipPari(0.075)).toContain("7,5 %");
    expect(procentTekst(0.05)).toBe("5");
  });
  it("поканата не се прави от „Моите линкове“", () => expect(CELI.some((c) => c.path.startsWith("/afiliat"))).toBe(false));
});

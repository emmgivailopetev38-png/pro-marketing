import { describe, expect, it } from "vitest";
import { OBRAZCI } from "./obrazci";
import { primerDanni } from "./obrazci/primer";
import { chuzhdZnak, formaSchema, imaEgn, otkazPotrebitelSchema, pochisti, podpisSchema, validenDdsNomer, validenEik } from "./schema";
import type { Danni } from "./tipove";

const o = OBRAZCI.sistema;
const g = (promeni: Danni) => pochisti(o, primerDanni(o, "targovec", promeni)).greshki;

describe("номерата", () => {
  it("ЕИК с контролна цифра", () => {
    // нашият е публичен; останалите са измислени с вярна контролна
    for (const x of ["207223552", "123456786"]) expect(validenEik(x), x).toBe(true);
    for (const x of ["207223553", "12345678", "1234567860", "000000000", "abcdefghi", "2072235520000"]) expect(validenEik(x), x).toBe(false);
    const klonove = Array.from({ length: 10 }, (_, i) => `207223552001${i}`).filter(validenEik);
    expect(klonove).toHaveLength(1);
  });
  it("ДДС номер", () => {
    expect(validenDdsNomer("BG207223552")).toBe(true);
    expect(validenDdsNomer("DE123456789")).toBe(true);
    for (const x of ["BG207223553", "BG1234567890", "123456789", "DEABC"]) expect(validenDdsNomer(x), x).toBe(false);
  });
  it("фирма от ЕС: само номер по VIES, а проверката не е в бъдещето", () => {
    const es = (klient_dds_nomer: string, oshte: Danni = {}) => pochisti(o, primerDanni(o, "firma_es", { klient_dds_nomer, ...oshte })).greshki;
    for (const x of ["DE123456789", "EL123456789", "NL123456789B01"]) expect(es(x), x).toEqual({});
    for (const x of ["GB123456789", "US123456789", "CH123456789"]) expect(es(x).klient_dds_nomer, x).toContain("не е от държава в ЕС");
    expect(es("GR123456789").klient_dds_nomer).toContain("EL");
    expect(es("BG207223552").klient_dds_nomer).toContain("като българска");
    expect(es("DE123456789", { vies_data: "2999-01-01" }).vies_data).toContain("бъдещето");
  });
  it("ЕГН се познава, телефонът не е ЕГН", () => {
    expect(imaEgn("ЕГН 7523169263 на лицето")).toBe(true);
    expect(imaEgn("тел. 0888123456, 0877000000")).toBe(false);
    expect(g({ klient_eik: "7523169263" }).klient_eik).toContain("ЕГН");
    expect(g({ dop_ugovorki: "Лице с 7523169263" }).dop_ugovorki).toContain("ЕГН");
  });
});

describe("формата", () => {
  it("примерът минава, непознатото поле се отказва", () => {
    expect(g({})).toEqual({});
    expect(pochisti(o, { poleta: { ...primerDanni(o, "targovec").poleta, haker: 1 } , spisaci: primerDanni(o, "targovec").spisaci }).greshki).toEqual({ haker: "Непознато поле" });
  });
  it("изчиства и връща числа", () => {
    const d = pochisti(o, primerDanni(o, "targovec", { cena_neto: "2 500,50", klient_imeil: " Klient@Example.COM ", klient_ime: "  „Х“\n ООД ", srok_meseci: "3" })).danni.poleta;
    expect(d).toMatchObject({ cena_neto: 2500.5, klient_imeil: "klient@example.com", klient_ime: "„Х“ ООД", srok_meseci: 3 });
  });
  it("скритото поле отпада дори да е грешно, видимото задължително се иска", () => {
    const r = pochisti(o, { ...primerDanni(o, "targovec"), poleta: { ...primerDanni(o, "targovec").poleta, sreden_etap: "x", klient_profesia: "😀" } });
    expect(r.greshki).toEqual({});
    expect(r.danni.poleta).not.toHaveProperty("sreden_etap");
    const bez = primerDanni(o, "targovec", { shema_plashtane: "tri_vnoski" });
    delete bez.poleta.sreden_etap;
    expect(pochisti(o, bez).greshki).toEqual({ sreden_etap: "Попълни полето" });
    expect(pochisti(o, bez, { chernova: true }).greshki).toEqual({});
  });
  it("вид клиент извън образеца и ДДС номер на друга фирма", () => {
    expect(g({ klient_vid: "fizichesko_lice" }).klient_vid).toBeDefined();
    expect(g({ klient_dds_nomer: "BG207223552" }).klient_dds_nomer).toContain("не съвпада");
    expect(g({ klient_dds_nomer: "BG123456786" })).toEqual({});
  });
  it("списъците: поне един ред, без емоджи", () => {
    const d = primerDanni(o, "targovec");
    expect(pochisti(o, { poleta: d.poleta, spisaci: { ...d.spisaci, obhvat: [] } }).greshki.obhvat).toContain("поне един");
    expect(pochisti(o, { poleta: d.poleta, spisaci: { ...d.spisaci, obhvat: [{ kakvo: "CRM 🚀", opisanie: "" }] } }).greshki.obhvat).toContain("🚀");
  });
  it("Академия: гаранцията е само за „Пари с AI“ и се избира изрично", () => {
    const a = OBRAZCI.akademia_fl;
    const x = (p: Danni) => pochisti(a, primerDanni(a, "fizichesko_lice", p)).greshki;
    expect(x({ garancia: "parvi_klient" })).toEqual({});
    expect(x({ garancia: "parvi_klient", programa: "nivo_1" }).garancia).toBeDefined();
    expect(x({ garancia: "" }).garancia).toBe("Попълни полето");
    expect(x({ depozit: 5000 }).depozit).toBeDefined();
    expect(x({ nachin_plashtane: "vnoski", broi_vnoski: 6 }).broi_vnoski).toContain("Най-много 4");
  });
  it("като zod схема", () => {
    expect(formaSchema(o).safeParse(primerDanni(o, "targovec")).success).toBe(true);
    const r = formaSchema(o).safeParse(primerDanni(o, "targovec", { klient_imeil: "x" }));
    expect(r.error?.issues[0]).toMatchObject({ path: ["klient_imeil"], message: "Невалиден имейл" });
    expect(formaSchema(o).safeParse({ ...primerDanni(o, "targovec"), status: "podpisan" }).success).toBe(false);
  });
});

it("знаците извън шрифта", () => {
  expect(chuzhdZnak("„Ёлка“ № 1 – 5 € § • Müller’s Straße")).toBeNull();
  for (const x of ["☑", "→", "😀", "✓", "漢"]) expect(chuzhdZnak(`а ${x}`)).not.toBeNull();
});

describe("подписът", () => {
  const p = { token: "a".repeat(28), tekst_sha256: "0".repeat(64), ime: " Иван  Примеров ", saglasia: { prochetoh: true }, kod: "012 345" };
  it("изчиства името и кода", () => expect(podpisSchema.parse(p)).toMatchObject({ ime: "Иван Примеров", kod: "012345", dlazhnost: "" }));
  it("отказва лошото", () => {
    for (const x of [{ ime: "Иван" }, { ime: "<b>Иван Иванов</b>" }, { kod: "12345" }, { token: "x" }, { drugo: 1 }]) expect(podpisSchema.safeParse({ ...p, ...x }).success, JSON.stringify(x)).toBe(false);
  });
  it("отказът на потребителя не иска причина", () => {
    expect(otkazPotrebitelSchema.safeParse({ token: p.token, ime: "Мария Примерова", imeil: "M@example.com" }).success).toBe(true);
  });
});

describe("сумата, платена преди подписването", () => {
  it("не е повече от цялата цена с ДДС", () => {
    // 2 500 € без ДДС = 3 000 € с ДДС
    expect(g({ cena_neto: 2500, plateno_predi: 3000 }).plateno_predi).toBeUndefined();
    expect(g({ cena_neto: 2500, plateno_predi: 3000.01 }).plateno_predi).toMatch(/3.000,00/);
    const m = (p: number) => pochisti(OBRAZCI.mesechni, primerDanni(OBRAZCI.mesechni, "targovec", { minimalen_srok: "1", plateno_predi: p })).greshki.plateno_predi;
    expect(m(100)).toBeUndefined();
    expect(m(50_000)).toBeTruthy();
  });
  it("е вече получена: датата не е в бъдещето", () => {
    expect(g({ plateno_predi: 200 }).plateno_predi_data).toBeUndefined();
    expect(g({ plateno_predi: 200, plateno_predi_data: "2999-01-01" }).plateno_predi_data).toContain("бъдещето");
  });
});

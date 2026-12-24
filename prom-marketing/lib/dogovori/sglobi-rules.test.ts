import { describe, expect, it } from "vitest";
import { DogovorGreshka, PRAZNO, kanonichenTekst, lipsvashtiSaglasia, sglobi, vyarno } from "./sglobi-rules";
import type { Blok, Danni, Obrazec } from "./tipove";

const obr = (blokove: Blok[]): Obrazec => ({ vid: "sistema", versia: "t", ime: "Проба", za_kogo: "", klienti: ["targovec"], poleta: [], spisaci: [], blokove, saglasia: [] });
const al = (tekst: string, oshte: object = {}) => ({ vid: "alineya" as const, tekst, ...oshte });
const chl = (id: string, ...blokove: ReturnType<typeof al>[]) => ({ vid: "chlen" as const, id, zaglavie: id, blokove });
const t = (b: Blok[], tekstove: Record<string, string> = {}, danni: Danni = {}, blanka = false) => kanonichenTekst(sglobi(obr(b), { tekstove, danni, blanka })).split("\n").slice(2);

describe("условия", () => {
  it("всички видове", () => {
    const d: Danni = { a: 1, b: "", c: false };
    expect(vyarno(undefined, d)).toBe(true);
    expect(vyarno({ pole: "a", e: 1 }, d)).toBe(true);
    expect(vyarno({ pole: "a", ne: 1 }, d)).toBe(false);
    expect(vyarno({ pole: "a", edno_ot: [1, 2] }, d)).toBe(true);
    expect(vyarno({ pole: "b", popalneno: false }, d)).toBe(true);
    expect(vyarno({ pole: "c", popalneno: true }, d)).toBe(true);
    expect(vyarno({ pole: "nyama", e: null }, d)).toBe(true);
    expect(vyarno({ i: [{ pole: "a", e: 1 }, { pole: "c", e: true }] }, d)).toBe(false);
    expect(vyarno({ ili: [{ pole: "a", e: 2 }, { pole: "c", e: false }] }, d)).toBe(true);
  });
});

describe("номерация", () => {
  it("отпаднал член не оставя дупка и препратките го следват", () => {
    const b: Blok[] = [chl("a", al("виж {{chl:c}}")), { ...chl("b", al("x")), ako: { pole: "ima", e: true } }, chl("c", al("y"))];
    expect(t(b)).toEqual(["Чл. 1. a", "виж чл. 2", "Чл. 2. c", "y"]);
    expect(t(b, {}, { ima: true })[1]).toBe("виж чл. 3");
  });
  it("алинеите: единствената е без номер, отпадналата не се брои, препратка към алинея", () => {
    const b: Blok[] = [chl("a", al("x", { ako: { pole: "ima", e: true } }), al("y"), al("z", { id: "z" })), chl("b", al("по {{al:a:z}}"))];
    expect(t(b)).toEqual(["Чл. 1. a", "(1) y", "(2) z", "Чл. 2. b", "по чл. 1, ал. 2"]);
    expect(t([chl("a", al("z", { id: "z" })), chl("b", al("{{al:a:z}}"))])[3]).toBe("чл. 1");
  });
  it("точки, булети и приложения", () => {
    const b: Blok[] = [
      chl("a", al("виж {{pril:dve}}", { tochki: [{ tekst: "p", ako: { pole: "n", e: 1 } }, { tekst: "q" }] })),
      { vid: "spisak", redove: [{ tekst: "r" }] },
      { vid: "prilozhenie", id: "edno", zaglavie: "Едно", ako: { pole: "n", e: 1 } },
      { vid: "prilozhenie", id: "dve", zaglavie: "Две" },
    ];
    expect(t(b)).toEqual(["Чл. 1. a", "виж Приложение № 1", "1. q", "• r", "Приложение № 1. Две"]);
  });
  it("липсваща препратка, повторен id и празен член спират", () => {
    expect(() => t([chl("a", al("{{chl:nyama}}"))])).toThrow(DogovorGreshka);
    expect(() => t([chl("a", al("x")), chl("a", al("y"))])).toThrow("Два члена");
    expect(() => t([chl("a", al("x", { ako: { pole: "n", e: 1 } }))])).toThrow("без текст");
  });
});

describe("полета", () => {
  it("стойност с {{…}} си остава обикновен текст", () => {
    expect(t([{ vid: "abzac", tekst: "{{ime}}!" }], { ime: "{{tayna}}" })).toEqual(["{{tayna}}!"]);
  });
  it("липсващите се изреждат всички наведнъж; в бланката са точки", () => {
    const b: Blok[] = [{ vid: "abzac", tekst: "{{a}} {{b}} {{c}}" }];
    try {
      t(b, { b: "x" });
      expect.unreachable();
    } catch (e) {
      expect((e as DogovorGreshka).poleta).toEqual(["a", "c"]);
    }
    expect(t(b, { b: "x" }, {}, true)).toEqual([`${PRAZNO} x ${PRAZNO}`]);
    expect(() => t([{ vid: "abzac", tekst: "{{toString}}" }])).toThrow(DogovorGreshka);
  });
  it("счупено поле спира", () => {
    for (const x of ["{{Cena}}", "{{cena}", "цена}}"]) expect(() => t([{ vid: "abzac", tekst: x }], { cena: "1" })).toThrow("Счупено");
  });
});

describe("таблици", () => {
  const b: Blok[] = [{ vid: "tablica", koloni: [{ tekst: "К", dyal: 1 }, { tekst: "Л", dyal: 1 }], ot_spisak: "obhvat" }];
  it("от данните, празна само в бланка, с верен брой колони", () => {
    expect(kanonichenTekst(sglobi(obr(b), { tekstove: {}, danni: {}, spisaci: { obhvat: [["1", "{{x}}"]] } }))).toContain("К | Л\n1 | {{x}}");
    expect(() => t(b)).toThrow("Празна таблица");
    expect(t(b, {}, {}, true)).toHaveLength(5);
    expect(() => sglobi(obr(b), { tekstove: {}, danni: {}, spisaci: { obhvat: [["1"]] } })).toThrow("колони");
  });
});

it("каноничният текст е същият след jsonb и различен при промяна", () => {
  const g = sglobi(obr([chl("a", al("Сума 1\u00a0500,00\u00a0€  точно"))]), { tekstove: {}, danni: {} });
  const obarnat = JSON.parse(JSON.stringify(g), (_, v) => (v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).reverse()) : v));
  expect(kanonichenTekst(obarnat)).toBe(kanonichenTekst(g));
  expect(kanonichenTekst(g)).toContain("Сума 1 500,00 € точно");
});

it("липсващите отметки: само true се брои", () => {
  const s = [{ klyuch: "a", tekst: "", zadalzhitelno: true }, { klyuch: "b", tekst: "", zadalzhitelno: false }];
  expect(lipsvashtiSaglasia(s, {}).map((x) => x.klyuch)).toEqual(["a"]);
  expect(lipsvashtiSaglasia(s, { a: true })).toEqual([]);
});
